import { afterEach,it,expect,vi } from 'vitest';
import { createChatDraftSession } from '../../src/lib/chatDraftSession.js';
import { createSendTiming } from '../../src/lib/chatSendPerformance.js';
afterEach(()=>{vi.restoreAllMocks();vi.useRealTimers();});
const file = {size:123,name:'private.wav'};
it('isolates attachments by thread, removes on send, forget and owner change',()=>{
  const store=createChatDraftSession(); store.setOwner('a');
  const lease=store.forUser('a');
  lease.setFile('one',file);
  expect(lease.file('two')).toBeNull();
  expect(store.forUser('a').file('one')).toBe(file);
  lease.setFile('one',null); expect(lease.file('one')).toBeNull();
  lease.setFile('one',file); lease.forget('one'); expect(lease.file('one')).toBeNull();
  lease.setFile('one',file); store.setOwner('b');
  lease.setFile('one',file); expect(store.forUser('b').file('one')).toBeNull();
  store.setOwner('a'); expect(lease.file('one')).toBeNull(); expect(store.forUser('a').file('one')).toBeNull();
});
it('evicts files without evicting text or reviving another conversation',()=>{
  vi.useFakeTimers();
  const store=createChatDraftSession(); store.setOwner('a');
  const session=store.forUser('a');
  session.write('one','draft');
  for (const key of ['one','two','three','four']) session.setFile(key,file);
  expect(session.file('one')).toBeNull();
  expect(session.fileExpired('one')).toBe(true);
  vi.advanceTimersByTime(300000);
  session.setFile('two',file);
  vi.advanceTimersByTime(300001);
  expect(session.file('two')).toBe(file);
  expect(session.file('four')).toBeNull();
  expect(session.fileExpired('four')).toBe(true);
  expect(session.read('one')).toBe('draft');
  session.forget('one'); expect(session.fileExpired('one')).toBe(false);
  store.clear();
});
it('never stores unbound or oversize files',()=>{
  const store=createChatDraftSession(); store.setOwner('a');
  const lease=store.forUser('a'); lease.setFile(null,file);
  lease.setFile('one',{size:10485761});
  expect(lease.file(null)).toBeNull();expect(lease.file('one')).toBeNull();
});
it('measures upload and PDF separately and excludes identifying content',()=>{
  const debug=vi.spyOn(console,'debug').mockImplementation(()=>{});
  const mark=createSendTiming(true);
  for(const key of ['upload_start','upload_end','pdf_start','pdf_end','private.wav']) mark(key);
  expect(debug).toHaveBeenCalledTimes(4);
  expect(JSON.stringify(debug.mock.calls)).not.toContain('private.wav');
});
