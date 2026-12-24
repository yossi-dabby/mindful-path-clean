import { describe, it, expect, vi, afterEach } from 'vitest';
import { saveVideoProgress, videoPercent } from '../../src/lib/videoProgress.js';
import { pauseVideoOnBackground } from '../../src/lib/videoLifecycle.js';
import { createAttachmentRefresh } from '../../src/lib/attachmentRefresh.js';
import { readFileSync } from 'node:fs';

const defer = () => { let resolve, reject; const promise = new Promise((a,b) => { resolve=a; reject=b; }); return {promise,resolve,reject}; };
let seq=0;
const fixture = (initial = []) => {
  const email='synthetic@example.test', id='video-'+(++seq), rows=initial.map(row=>({ id:'row', created_by:email, video_id:id, ...row }));
  const entity={
    filter:vi.fn(async()=>rows.map(row=>({...row}))),
    create:vi.fn(async data=>{ const row={...data,id:'row',created_by:email}; rows.push(row); return row; }),
    update:vi.fn(async (id,data)=>Object.assign(rows.find(r=>r.id===id),data)),
  };
  const save=(progress, completed=false, isCurrent=()=>true)=>saveVideoProgress(entity,{ownerEmail:email,videoId:id,progress,completed,isCurrent});
  return {entity,rows,save};
};
afterEach(()=>vi.useRealTimers());

describe('video progress and background lifecycle',()=>{
  it('stores the last paused seek independently of peak progress, even near the end', async () => {
    const f = fixture([{ progress: 55 }]);
    const { created_by: ownerEmail, video_id: videoId } = f.rows[0];
    const seek = resumeFraction => saveVideoProgress(f.entity, {
      ownerEmail, videoId, resumeFraction, pausedSeek: true, progress: Math.floor(resumeFraction * 100),
    });
    await Promise.all([seek(0.98), seek(0.32), seek(0.321)]);
    expect(f.rows[0]).toMatchObject({ completed: false, progress: 98, resume_fraction: 0.321 });
    await seek(0);
    expect(f.rows[0]).toMatchObject({ completed: false, progress: 98, resume_fraction: 0 });
  });
  it('keeps a completed flag when seeking back and resets the playhead at the end', async () => {
    const f = fixture([{ completed: true, progress: 100 }]);
    const { created_by: ownerEmail, video_id: videoId } = f.rows[0];
    await saveVideoProgress(f.entity, { ownerEmail, videoId, progress: 24, resumeFraction: 0.24, pausedSeek: true });
    expect(f.rows[0]).toMatchObject({ completed: true, progress: 100, resume_fraction: 0.24 });
    await saveVideoProgress(f.entity, { ownerEmail, videoId, progress: 100, completed: true, resumeFraction: 1 });
    expect(f.rows[0]).toMatchObject({ completed: true, progress: 100, resume_fraction: 0 });
  });
  it('does not lower saved progress or clear completed on a replay',async()=>{
    const f=fixture([{progress:100,completed:true}]);
    await f.save(5);expect(f.entity.update).not.toHaveBeenCalled();expect(f.rows[0]).toMatchObject({progress:100,completed:true});
  });
  it('serializes rapid first-play writes and keeps completion monotonic',async()=>{
    const f=fixture();await Promise.all([f.save(5),f.save(35),f.save(100,true),f.save(50)]);
    expect(f.entity.create).toHaveBeenCalledTimes(1);expect(f.rows).toHaveLength(1);expect(f.rows[0]).toMatchObject({progress:100,completed:true});
  });
  it('does not blindly create after read failure or a foreign row',async()=>{
    const f=fixture();f.entity.filter.mockRejectedValueOnce(new Error('offline'));
    await expect(f.save(10)).rejects.toThrow('offline');
    f.entity.filter.mockResolvedValueOnce([{id:'other',created_by:'foreign@example.test',video_id:'wrong'}]);
    await expect(f.save(10)).rejects.toThrow('unavailable');expect(f.entity.create).not.toHaveBeenCalled();
  });
  it('reconciles a lost creation acknowledgement instead of creating again',async()=>{
    const f=fixture();const create=f.entity.create.getMockImplementation();
    f.entity.create.mockImplementationOnce(async data=>{await create(data);throw new Error('lost response');});
    await expect(f.save(10)).rejects.toThrow();await f.save(20);expect(f.entity.create).toHaveBeenCalledTimes(1);expect(f.rows[0].progress).toBe(20);
  });
  it('does not retry an uncertain create until a saved record is visible',async()=>{
    const f=fixture();f.entity.create.mockRejectedValueOnce(new Error('unknown'));
    await expect(f.save(10)).rejects.toThrow();await expect(f.save(20)).rejects.toThrow('unconfirmed');expect(f.entity.create).toHaveBeenCalledTimes(1);
  });
  it('rejects late writes after leaving the active playback/account scope',async()=>{
    const f=fixture(), hold=defer();f.entity.filter.mockReturnValueOnce(hold.promise);
    let current=true;const result=f.save(10,false,()=>current);
    await vi.waitFor(()=>expect(f.entity.filter).toHaveBeenCalled());current=false;hold.resolve([]);
    expect(await result).toBeNull();expect(f.entity.create).not.toHaveBeenCalled();
  });
  it('rejects unavailable duration and clamps malformed media events',()=>{
    expect(videoPercent(5,0)).toBeNull();expect(videoPercent(2,NaN)).toBeNull();expect(videoPercent(20,10)).toBe(100);expect(videoPercent(5,10)).toBe(50);
  });
  it('pauses on background and removes listeners without automatic resume',()=>{
    const w=new EventTarget(),d=new EventTarget(),media={pause:vi.fn()};d.hidden=false;
    const cleanup=pauseVideoOnBackground(media,w,d);d.dispatchEvent(new Event('visibilitychange'));expect(media.pause).not.toHaveBeenCalled();
    d.hidden=true;d.dispatchEvent(new Event('visibilitychange'));expect(media.pause).toHaveBeenCalledTimes(1);
    const e=new Event('mindfulpath:native-app-state');e.detail={isActive:false};w.dispatchEvent(e);expect(media.pause).toHaveBeenCalledTimes(2);
    cleanup();w.dispatchEvent(e);expect(media.pause).toHaveBeenCalledTimes(3);
  });
});

describe('private attachment recovery',()=>{
  const data={file_url:'https://synthetic.example.test/file',expires_in:300};
  it('recovers after a transient provider error, without a second concurrent request',async()=>{
    vi.useFakeTimers();const resolve=vi.fn().mockRejectedValueOnce({status:503}).mockResolvedValue(data);
    const onResolved=vi.fn(),onUnavailable=vi.fn(),c=createAttachmentRefresh({resolve,onResolved,onUnavailable});
    await Promise.all([c.request(),c.request()]);expect(resolve).toHaveBeenCalledTimes(1);expect(onUnavailable).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1000);expect(onResolved).toHaveBeenCalledTimes(1);c.dispose();
  });
  it('recovers on network resume without refetching a still-valid URL',async()=>{
    let online=false;const resolve=vi.fn(async()=>data),onResolved=vi.fn(),c=createAttachmentRefresh({resolve,onResolved,onUnavailable:vi.fn(),isOnline:()=>online});
    await c.request();expect(resolve).not.toHaveBeenCalled();online=true;c.resume();await c.request();expect(onResolved).toHaveBeenCalledTimes(1);
    c.resume();expect(resolve).toHaveBeenCalledTimes(1);c.dispose();
  });
  it.each([401,403,404])('keeps denied status %s closed without automatic retries',async status=>{
    vi.useFakeTimers();const resolve=vi.fn(async()=>{throw {status};});const c=createAttachmentRefresh({resolve,onResolved:vi.fn(),onUnavailable:vi.fn()});
    await c.request();c.resume();await vi.advanceTimersByTimeAsync(600000);expect(resolve).toHaveBeenCalledTimes(1);c.dispose();
  });
  it('bounds transient automatic retries',async()=>{
    vi.useFakeTimers();const resolve=vi.fn(async()=>{throw {status:503};});const c=createAttachmentRefresh({resolve,onResolved:vi.fn(),onUnavailable:vi.fn()});
    await c.request();await vi.advanceTimersByTimeAsync(600000);expect(resolve).toHaveBeenCalledTimes(3);c.dispose();
  });
  it('ignores a late resolution after an account or file switch',async()=>{
    const hold=defer(),onResolved=vi.fn(),c=createAttachmentRefresh({resolve:()=>hold.promise,onResolved,onUnavailable:vi.fn()});
    const job=c.request();c.dispose();hold.resolve(data);await job;expect(onResolved).not.toHaveBeenCalled();
  });
  it('recovers after expiration while timers were throttled',async()=>{
    vi.useFakeTimers();let now=0;const resolve=vi.fn(async()=>data),onUnavailable=vi.fn(),c=createAttachmentRefresh({resolve,onResolved:vi.fn(),onUnavailable,now:()=>now});
    await c.request();now=301000;c.resume();await c.request();expect(onUnavailable).toHaveBeenCalledTimes(1);expect(resolve).toHaveBeenCalledTimes(2);c.dispose();
  });
  it('uses the account-scoped resolver and refreshes analytics on return',()=>{
    const hook=readFileSync('src/hooks/usePrivateAttachmentUrl.js','utf8');
    expect(hook).toContain('controller.dispose()');expect(hook).toContain('resolved?.userId === userId');expect(hook).toContain('resolved.expiresAt > Date.now()');
    const analytics=readFileSync('src/components/analytics/usePersonalAnalytics.js','utf8');
    for(const event of ['refetchOnMount','refetchOnWindowFocus','refetchOnReconnect']) expect(analytics).toContain(event+": 'always'");
  });
});
