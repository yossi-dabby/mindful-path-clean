import { afterEach, describe, expect, it, vi } from 'vitest';
import { startLoginAttempt } from '../../src/lib/loginAttempt.js';
import { newJournalWrite, saveJournalEntry } from '../../src/lib/journalWrite.js';
import { isAuthError } from '../../src/components/utils/authErrorHandler.js';

const deferred = () => { let resolve, reject; const promise = new Promise((a,b) => {resolve=a;reject=b;}); return {promise,resolve,reject}; };
afterEach(() => vi.useRealTimers());
function loginAuth(request) {
  return { setToken: vi.fn(), logout: vi.fn(), async loginViaEmailPassword() {
    try { const result = await request.promise; if(result.access_token) this.setToken(result.access_token); return result; }
    catch(error) { if(error.response?.status===401) await this.logout(); throw error; }
  } };
}
describe('bounded login, including SDK session side effects', () => {
  it('commits a completed login once', async () => {
    const request=deferred(), auth=loginAuth(request), attempt=startLoginAttempt(auth,'a','b');
    request.resolve({access_token:'synthetic',user:{id:'a'}});
    await expect(attempt.promise).resolves.toMatchObject({user:{id:'a'}});
    expect(auth.setToken).toHaveBeenCalledExactlyOnceWith('synthetic');
  });
  it('rejects incomplete replies without changing the token', async () => {
    const request=deferred(),auth=loginAuth(request),attempt=startLoginAttempt(auth,'a','b');
    request.resolve({user:{id:'a'}}); await expect(attempt.promise).rejects.toThrow('incomplete');
    expect(auth.setToken).not.toHaveBeenCalled();
  });
  it('times out, then ignores late success after a newer login', async () => {
    vi.useFakeTimers(); const old=deferred(),auth=loginAuth(old),attempt=startLoginAttempt(auth,'a','b');
    const rejection=expect(attempt.promise).rejects.toMatchObject({code:'PROMISE_TIMEOUT'});
    await vi.advanceTimersByTimeAsync(20_001); await rejection;
    const next=deferred(); auth.loginViaEmailPassword=loginAuth(next).loginViaEmailPassword;
    const retry=startLoginAttempt(auth,'a','b'); next.resolve({access_token:'new'}); await retry.promise;
    old.resolve({access_token:'old'}); await vi.runAllTimersAsync();
    expect(auth.setToken.mock.calls).toEqual([['new']]);
  });
  it('late 401 cannot log out the newer attempt', async () => {
    vi.useFakeTimers(); const request=deferred(),auth=loginAuth(request),attempt=startLoginAttempt(auth,'a','b');
    const rejection=expect(attempt.promise).rejects.toMatchObject({code:'PROMISE_TIMEOUT'});
    await vi.advanceTimersByTimeAsync(20_001); await rejection;
    request.reject({response:{status:401}}); await vi.runAllTimersAsync();
    expect(auth.logout).not.toHaveBeenCalled();
  });
  it('cancellation on unmount discards late tokens', async () => {
    const request=deferred(),auth=loginAuth(request),attempt=startLoginAttempt(auth,'a','b');
    const rejection=expect(attempt.promise).rejects.toMatchObject({name:'AbortError'});
    attempt.cancel(); await rejection; request.resolve({access_token:'late'}); await Promise.resolve(); await Promise.resolve();
    expect(auth.setToken).not.toHaveBeenCalled();
  });
  it('rejects reauthentication as a different user before committing a token', async () => {
    const request=deferred(),auth=loginAuth(request),attempt=startLoginAttempt(auth,'a','b',{expectedUserId:'owner'});
    request.resolve({access_token:'other',user:{id:'other'}});
    await expect(attempt.promise).rejects.toMatchObject({code:'ACCOUNT_MISMATCH'}); expect(auth.setToken).not.toHaveBeenCalled();
  });
});
describe('HTTP authentication classification', () => {
  it.each([{status:401,message:'Please log in'},{response:{status:401}},{originalError:{response:{status:401}}}])('recognizes structured 401: %j', error => expect(isAuthError(error)).toBe(true));
  it.each([{status:403,message:'token cannot edit this resource'},{status:500,message:'authentication service offline'},{message:'Network Error'},{message:'Author is missing'}])('does not mislabel permissions/network failures: %j', error => expect(isAuthError(error)).toBe(false));
  it('keeps narrowly scoped legacy session detection', () => expect(isAuthError(new Error('Your session has expired'))).toBe(true));
});
function fixture() {
  const rows=[]; let stored=newJournalWrite();
  const entity={
    create:vi.fn(async data=>{const row={...data,id:'entry-1',created_by:'a@example.test'};rows.push(row);return row;}),
    filter:vi.fn(async query=>rows.filter(row=>Object.entries(query).every(([k,v])=>row[k]===v))),
    update:vi.fn(async(id,data)=>{const row=rows.find(row=>row.id===id);Object.assign(row,data);return row;}),
  };
  const options={ownerEmail:'a@example.test',operation:stored,data:{situation:'SYNTHETIC'},persist:value=>{stored={...value};},readOperation:()=>stored};
  return {entity,rows,options,get stored(){return stored;}};
}
describe('journal uncertain-write reconciliation', () => {
  it('reconciles a committed save with lost response, including edits on retry', async () => {
    const f=fixture(),create=f.entity.create.getMockImplementation();
    f.entity.create.mockImplementationOnce(async data=>{await create(data);throw new Error('network');});
    await expect(saveJournalEntry(f.entity,f.options)).rejects.toThrow('network');
    const result=await saveJournalEntry(f.entity,{...f.options,data:{situation:'EDITED'}});
    expect(result.situation).toBe('EDITED');expect(f.rows).toHaveLength(1);expect(f.entity.create).toHaveBeenCalledTimes(1);
  });
  it('never repeats an ambiguous create while the first record is not yet visible', async () => {
    const f=fixture(); f.entity.create.mockRejectedValueOnce({status:503});
    await expect(saveJournalEntry(f.entity,f.options)).rejects.toMatchObject({status:503});
    await expect(saveJournalEntry(f.entity,f.options)).rejects.toMatchObject({code:'JOURNAL_SAVE_UNCONFIRMED'});
    expect(f.entity.create).toHaveBeenCalledTimes(1);expect(f.stored.state).toBe('unconfirmed');
  });
  it.each([401,403,422,429])('retries an explicitly rejected create (%s)', async status => {
    const f=fixture();f.entity.create.mockRejectedValueOnce({status});
    await expect(saveJournalEntry(f.entity,f.options)).rejects.toMatchObject({status});
    await saveJournalEntry(f.entity,f.options);expect(f.rows).toHaveLength(1);expect(f.entity.create).toHaveBeenCalledTimes(2);
  });
  it('serializes overlapping submissions and updates the same record', async () => {
    const f=fixture(),hold=deferred(),create=f.entity.create.getMockImplementation();
    f.entity.create.mockImplementationOnce(async data=>{await hold.promise;return create(data);});
    const first=saveJournalEntry(f.entity,f.options),second=saveJournalEntry(f.entity,{...f.options,data:{situation:'LATER'}});
    hold.resolve();await Promise.all([first,second]);expect(f.rows).toHaveLength(1);expect(f.rows[0].situation).toBe('LATER');
  });
  it('restores uncertainty after closing and reopening the same draft', async () => {
    const f=fixture(),create=f.entity.create.getMockImplementation();f.entity.create.mockImplementationOnce(async data=>{await create(data);throw new Error('network');});
    await expect(saveJournalEntry(f.entity,f.options)).rejects.toThrow();
    await saveJournalEntry(f.entity,{...f.options,operation:JSON.parse(JSON.stringify(f.stored))});
    expect(f.entity.create).toHaveBeenCalledTimes(1);expect(f.rows).toHaveLength(1);
  });
  it('does not reconcile a different owner’s record even with the same request ID', async () => {
    const f=fixture();f.options.operation.state='unconfirmed';f.entity.filter.mockResolvedValue([{id:'other',created_by:'b@example.test',client_request_id:f.options.operation.requestId}]);
    await expect(saveJournalEntry(f.entity,f.options)).rejects.toMatchObject({code:'JOURNAL_SAVE_UNCONFIRMED'});
    expect(f.entity.update).not.toHaveBeenCalled();expect(f.entity.create).not.toHaveBeenCalled();
  });
});

it('does not adopt a replacement draft’s operation while an old request is queued', async () => {
  const f=fixture(), originalId=f.options.operation.requestId, replacement=newJournalWrite();
  await saveJournalEntry(f.entity,{...f.options,readOperation:()=>replacement});
  expect(f.rows[0].client_request_id).toBe(originalId);
  expect(f.rows[0].client_request_id).not.toBe(replacement.requestId);
});
