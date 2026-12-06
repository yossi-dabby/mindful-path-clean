import { describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { queueProviderErasure } from '../../base44/functions/deleteMyAccount/providerErasureQueue.js';
import { handleProviderErasure } from '../../base44/functions/providerErasure/handler.js';
import { providerErasureCopy } from '../../src/components/i18n/providerErasureCopy.js';

const stamp = '2026-12-06T12:00:00.000Z';
function setup() {
  const rows = [];
  const api = {
    filter: vi.fn(async ({subject_user_id}) => rows.filter(row => row.subject_user_id === subject_user_id)),
    create: vi.fn(async data => { const row={id:'request-a',...data}; rows.push(row); return {...row}; }),
    list: vi.fn(async () => rows.map(row => ({...row}))),
    get: vi.fn(async id => rows.find(row => row.id === id)),
    update: vi.fn(async (id, patch) => Object.assign(rows.find(row => row.id === id), patch)),
  };
  const accounts = { get: vi.fn(async () => { throw Object.assign(new Error('missing'),{status:404}); }) };
  const admin = {id:'admin-a',role:'admin'};
  const client = { auth:{me:vi.fn(async()=>admin)}, functions:{invoke:vi.fn(async()=>({data:{schema_version:1,user_id:admin.id,policy_version:'2026-11-11',eligible:true,adult_status:'confirmed'}}))},asServiceRole:{entities:{ProviderErasureRequest:api,User:accounts}} };
  const enqueue = () => queueProviderErasure(client,{id:'subject-a',role:'user',email:'never-store@example.test'},()=>stamp);
  const call = (action, extra={}) => handleProviderErasure(new Request('https://test.invalid/function',{method:'POST',body:JSON.stringify({action,...(action==='list'?{}:{request_id:'request-a'}),...extra})}),{createClientFromRequest:()=>client,now:()=>stamp});
  return {rows,api,accounts,admin,client,enqueue,call};
}
const ticket='ticket-123';
const evidence = {ticket_reference:ticket,provider_confirmed_date:'2026-12-06',conversation_count:3,agents_covered:['ai_coach','cbt_therapist'],all_agents_confirmed:true};
const reviews = {conversation_files:'deleted_confirmed',agent_memories:'none_verified',review_evidence_confirmed:true};
describe('support-assisted provider erasure',()=>{
  it('uses authenticated app user identity only and reuses a persisted request',async()=>{
    const f=setup(); const first=await f.enqueue(); const second=await f.enqueue();
    expect(first.id).toBe(second.id);expect(f.api.create).toHaveBeenCalledOnce();expect(first.subject_user_id).toBe('subject-a');
    expect(JSON.stringify(first)).not.toContain('never-store@example.test');
    await expect(queueProviderErasure(f.client,f.admin)).rejects.toThrow();
  });
  it('rejects duplicate or foreign rows before further work',async()=>{
    const f=setup();await f.enqueue();f.rows.push({...f.rows[0],id:'duplicate'});
    await expect(f.enqueue()).rejects.toThrow();expect((await f.call('prepare')).status).toBe(409);
    f.api.filter.mockResolvedValue([{id:'foreign',subject_user_id:'subject-b',status:'requested'}]);
    await expect(f.enqueue()).rejects.toThrow();
  });
  it('requires a persisted queue rather than a create acknowledgement alone',async()=>{
    const f=setup();f.api.create.mockResolvedValue({id:'not-persisted'});
    await expect(f.enqueue()).rejects.toThrow();
  });
  it('denies regular, disabled and ineligible admins before service-role reads',async()=>{
    const f=setup();await f.enqueue();f.admin.role='user';
    expect((await f.call('list')).status).toBe(403);
    f.admin.role='admin';f.admin.disabled=true;
    expect((await f.call('list')).status).toBe(401);
    f.admin.disabled=false;f.client.functions.invoke.mockResolvedValue({data:{schema_version:1,user_id:'admin-a',policy_version:'2026-11-11',eligible:false,adult_status:'confirmed'}});
    expect((await f.call('list')).status).toBe(403);
    expect(f.api.list).not.toHaveBeenCalled();
  });
  it('does not reveal subject identities in list responses',async()=>{
    const f=setup();await f.enqueue();const response=await f.call('list');
    expect(response.status).toBe(200);expect(response.headers.get('Cache-Control')).toContain('no-store');
    expect(await response.text()).not.toContain('subject-a');
  });
  it.each([200,401,403,503])('does not permit support submission on active or uncertain account lookup (%s)',async status=>{
    const f=setup();await f.enqueue();
    if(status===200)f.accounts.get.mockResolvedValue({id:'subject-a'});
    else f.accounts.get.mockRejectedValue({response:{status}});
    for(const action of ['prepare','submitted']) expect((await f.call(action,action==='submitted'?{ticket_reference:ticket}:{})).status).toBe(status===200?409:503);
    expect(f.api.update).not.toHaveBeenCalled();
  });
  it('requires exact written evidence, separate reviews and explicit reference clearing',async()=>{
    const f=setup();await f.enqueue();
    const ready=await f.call('prepare');expect(ready.status).toBe(200);expect((await ready.json()).subject_user_id).toBe('subject-a');
    expect((await f.call('clear',{clear_confirmed:true})).status).toBe(409);
    expect((await f.call('confirm',evidence)).status).toBe(409);
    expect((await f.call('submitted',{ticket_reference:ticket})).status).toBe(200);
    for(const invalid of [{all_agents_confirmed:false},{ticket_reference:'different'},{conversation_count:-1},{agents_covered:[]},{provider_confirmed_date:'2026-12-07'},{provider_confirmed_date:'2026-02-31'}]){
      expect((await f.call('confirm',{...evidence,...invalid})).status).toBe(400);
    }
    expect((await f.call('confirm',evidence)).status).toBe(200);
    expect((await f.call('clear',{clear_confirmed:true})).status).toBe(409);
    expect((await f.call('review',{...reviews,review_evidence_confirmed:false})).status).toBe(409);
    expect((await f.call('review',{...reviews,agent_memories:'pending'})).status).toBe(200);
    expect((await f.call('clear',{clear_confirmed:true})).status).toBe(409);
    expect((await f.call('review',{...reviews,conversation_files:'none_verified'})).status).toBe(409);
    expect((await f.call('review',reviews)).status).toBe(200);
    expect((await f.call('clear',{clear_confirmed:false})).status).toBe(409);
    expect((await f.call('clear',{clear_confirmed:true})).status).toBe(200);
    expect(f.rows[0]).toMatchObject({subject_user_id:'',status:'references_cleared',conversation_count:3,conversation_files:'deleted_confirmed',agent_memories:'none_verified'});
    expect((await f.call('prepare')).status).toBe(409);
    expect(JSON.stringify(f.rows[0])).not.toContain('subject-a');
  });
  it('supports written confirmation of zero conversations',async()=>{
    const f=setup();await f.enqueue();await f.call('submitted',{ticket_reference:ticket});
    expect((await f.call('confirm',{...evidence,conversation_count:0,agents_covered:[]})).status).toBe(200);
  });
  it('rejects injected identity, invalid actions and overlarge bodies',async()=>{
    const f=setup();await f.enqueue();
    expect((await f.call('prepare',{subject_user_id:'subject-b'})).status).toBe(400);
    expect((await f.call('__proto__')).status).toBe(400);
    expect((await f.call('submitted',{ticket_reference:'x'.repeat(9000)})).status).toBe(413);
    expect(f.api.update).not.toHaveBeenCalled();
  });
  it('does not report a state change without reading it back',async()=>{
    const f=setup();await f.enqueue();f.api.update.mockResolvedValue({});
    expect((await f.call('submitted',{ticket_reference:ticket})).status).toBe(503);
    expect(f.rows[0].status).toBe('requested');
  });
  it('packages the canonical guard and localizes each admin field',()=>{
    expect(readFileSync('base44/functions/providerErasure/accountAccessGuard.js','utf8')).toBe(readFileSync('base44/functions/accountAccess/guard.js','utf8'));
    for(const lang of ['en','he','es','fr','de','it','pt']){
      expect(Object.keys(providerErasureCopy[lang])).toEqual(Object.keys(providerErasureCopy.en));
      for(const value of Object.values(providerErasureCopy[lang]))expect(value.trim()).not.toBe('');
    }
  });
});
