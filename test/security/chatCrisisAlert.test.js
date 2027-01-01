import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { handleSafetyAlert } from '../../base44/functions/recordSafetyAlert/handler.js';
import { recordSafetyAlert, trackChatCrisisDetection } from '../../src/lib/recordChatCrisisAlert.js';

const read = path => readFileSync(path, 'utf8');
const schema = JSON.parse(read('base44/entities/CrisisAlert.jsonc'));
const source = read('base44/actors/MemberSafety/entry.ts').replace(/^import .*;\s*$/gm, '')
  .replace('export default class MemberSafety', 'class MemberSafety');
const chat = {surface:'chat',reason_code:'general_crisis',conversation_id:'chat-1'};
const user = {id:'a',email:'one@example.invalid',mp_adult_policy:'2026-11-11',mp_account_deletion_pending:false};
const access = { schema_version:1,policy_version:user.mp_adult_policy,eligible:true,adult_status:'confirmed',user_id:user.id };
const identity = { type:'service' };
class ActorError extends Error { constructor(status,message) { super(message); this.status=status; } }
function harness() {
  const rows = [];
  let now = Date.parse('2027-01-01T00:00:00Z');
  const table = {
    filter:vi.fn(async key=>rows.filter(row=>Object.entries(key).every(([k,v])=>row[k]===v)).slice(-1)),
    create:vi.fn(async data=>{ rows.push({...data,id:'row-'+rows.length,created_date:new Date(now).toISOString()}); }),
  };
  const getConversation = vi.fn(async id => ({id,created_by_id:user.id}));
  const caller = {auth:{me:vi.fn(async()=>user)},functions:{invoke:vi.fn(async()=>({data:access}))},agents:{getConversation}};
  const Room = runInNewContext(source+'\nMemberSafety;',{
    Actor:class {},ActorError,createClientFromRequest:()=>caller,Date:{now:()=>now,parse:Date.parse},
  });
  const lookup = vi.fn(async()=>user);
  const room = () => Object.assign(new Room(),{instanceId:user.id,client:{asServiceRole:{entities:{CrisisAlert:table,User:{get:lookup}}}}});
  let actor = room();
  const submit = (input = chat, who = identity) => actor.record(input,{identity:who});
  const select = vi.fn(id => { if(id !== user.id) throw Error('Wrong member'); return {record:submit}; });
  caller.asServiceRole = {actors:{MemberSafety:select}};
  const run = (body,method='POST') => handleSafetyAlert(new Request('https://example.invalid/',{method,body}),
    {createClientFromRequest:()=>caller});
  const record = async (input = chat) => {
    const response = await run(JSON.stringify(input));
    const result = await response.json();
    if (!response.ok) throw {status:response.status,result};
    return result;
  };
  return {record,submit,run,lookup,select,rows,table,caller,getConversation,restart:()=>{ actor=room(); },advance:n=>{now+=n;}};
}
afterEach(()=>vi.restoreAllMocks());

describe('Server-side recording', () => {
  it('accepts the scoped signal and derives both identifiers from the session',async()=>{
    const f=harness();
    expect(await f.record()).toEqual({ok:true});
    expect(f.table.create).toHaveBeenCalledExactlyOnceWith({...chat,subject_user_id:'a',user_email:user.email});
    expect(f.caller.functions.invoke).toHaveBeenCalledWith('accountAccess',{action:'status'});
    expect(f.select).toHaveBeenCalledWith('a');
    expect(read('base44/functions/recordSafetyAlert/accountAccessGuard.js')).toBe(read('base44/functions/accountAccess/guard.js'));
    expect(schema.rls.create).toBe(false);
    for(const field of schema.required)expect(schema.properties[field].enum).toContain(f.rows[0][field]);
  });
  it('serializes simultaneous writes and checks durable state across restarts',async()=>{
    const f=harness();
    await Promise.all(Array.from({length:12},()=>f.record()));
    f.restart();f.advance(59999);await f.record();
    expect(f.rows).toHaveLength(1);
    await f.record({...chat,surface:'companion',reason_code:'immediate_danger'});
    await f.record({...chat,surface:'companion',reason_code:'overdose'});
    f.advance(1);await f.record();
    expect(f.rows).toHaveLength(4);
  });
  it.each([{type:'anonymous'},{type:'authenticated',userId:'a'},{type:'authenticated',userId:'b'}])('rejects mismatched sessions %j',async who=>{
    const f=harness();
    await expect(async()=>f.submit(chat,who)).rejects.toMatchObject({status:403});
    expect(f.caller.auth.me).not.toHaveBeenCalled();
    expect(f.table.filter).not.toHaveBeenCalled();
  });
  it('limits request size and rejects malformed data and anonymous requests',async()=>{
    const f=harness();
    expect((await f.run(undefined,'GET')).status).toBe(405);
    for(const value of ['{', 'null', '[]', ' '.repeat(1025)+JSON.stringify(chat)]) expect((await f.run(value)).status).toBe(400);
    f.caller.auth.me.mockResolvedValueOnce(null);
    expect((await f.run(JSON.stringify(chat))).status).toBe(401);
    expect(f.select).not.toHaveBeenCalled();
    await expect(async()=>f.submit({...chat,description:'private'})).rejects.toMatchObject({status:400});
  });
  it.each([{user_email:'other@example.invalid'},{subject_user_id:'b'},{description:'private'},{reason_code:'invalid'},{surface:'other'},{reason_code:'overdose'},{conversation_id:{}},{conversation_id:'a'.repeat(101)}])('rejects invalid or extra fields %j',async change=>{
    const f=harness();
    await expect(f.record({...chat,...change})).rejects.toMatchObject({status:400});
    expect(f.table.create).not.toHaveBeenCalled();
  });
  it.each([{id:'b'},{email:''},{disabled:true},{mp_adult_policy:'old'},{mp_account_deletion_pending:true}])('does not record for an ineligible identity %j', async change=>{
    const f=harness();f.lookup.mockResolvedValueOnce({...user,...change});
    await expect(f.record()).rejects.toMatchObject({status:403});
    expect(f.table.filter).not.toHaveBeenCalled();
  });
  it.each([{eligible:false},{user_id:'b'},{adult_status:'pending'},{policy_version:'old'}])('checks current access %j',async change=>{
    const f=harness();f.caller.functions.invoke.mockResolvedValueOnce({data:{...access,...change}});
    await expect(f.record()).rejects.toMatchObject({status:change.user_id||change.policy_version?503:403});
    expect(f.table.filter).not.toHaveBeenCalled();
  });
  it.each([undefined,{id:'other',created_by_id:'a'},{id:'chat-1',created_by_id:'b'}])('omits an unverified conversation reference %j',async result=>{
    const f=harness();f.getConversation.mockResolvedValueOnce(result);
    await f.record();expect(f.rows[0].conversation_id).toBe('none');
  });
  it('preserves first-turn alerts without a conversation',async()=>{
    const f=harness();await f.record({surface:'chat',reason_code:'general_crisis'});
    expect(f.getConversation).not.toHaveBeenCalled();expect(f.rows[0].conversation_id).toBe('none');
  });
  it('contains failure details, rejects a foreign result and recovers on the next call',async()=>{
    const f=harness();f.table.filter.mockResolvedValueOnce([{subject_user_id:'b'}]);
    await expect(f.record()).rejects.toMatchObject({status:503});
    f.table.create.mockRejectedValueOnce(new Error(user.email));
    await expect(f.record()).rejects.toMatchObject({status:503,result:{ok:false}});
    await f.record();expect(f.rows).toHaveLength(1);
  });
});
describe('Client contract',()=>{
  it('sends no email, text, or request-supplied identity, including companion',async()=>{
    const record=vi.fn(async()=>({data:{ok:true}}));
    const client={functions:{invoke:record}};
    expect(await recordSafetyAlert(client,'chat','general_crisis','chat-1')).toBe(true);
    expect(record).toHaveBeenCalledExactlyOnceWith('recordSafetyAlert',chat);
    expect(await recordSafetyAlert(client,'companion','self_harm')).toBe(true);
    expect(record).toHaveBeenLastCalledWith('recordSafetyAlert',{surface:'companion',reason_code:'self_harm'});
    for(const path of ['src/pages/Chat.jsx','src/components/ai/DraggableAiCompanion.jsx','src/lib/recordChatCrisisAlert.js']){
      expect(read(path)).not.toContain('entities.CrisisAlert.create');
    }
  });
  it('does not guess an unauthenticated identity',async()=>{
    const client={functions:{invoke:vi.fn(async()=>({data:{ok:false}}))}};
    expect(await recordSafetyAlert(client,'chat','general_crisis')).toBe(false);
    expect(client.functions.invoke).toHaveBeenCalledExactlyOnceWith('recordSafetyAlert',{surface:'chat',reason_code:'general_crisis'});
  });
  it.each(['sync','async'])('contains %s SDK failures without logging payload or retrying',async mode=>{
    const warn=vi.spyOn(console,'warn').mockImplementation(()=>{});
    const failed=vi.fn(()=>{ if(mode==='sync') throw Error(user.email);return Promise.reject(Error(user.email)); });
    const client={functions:{invoke:failed},analytics:{track:failed}};
    expect(await recordSafetyAlert(client,'chat','general_crisis')).toBe(false);
    expect(failed).toHaveBeenCalledTimes(1);
    await expect(trackChatCrisisDetection(client,'severe',0.99)).resolves.toBeUndefined();
    expect(warn.mock.calls).toEqual([['[Chat] Unable to save safety record']]);
  });
});
