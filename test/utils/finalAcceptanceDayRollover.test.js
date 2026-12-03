import { describe, expect, it, vi, afterEach } from 'vitest';
import { watchLocalDay, DAY_QUERY_PREFIXES } from '../../src/lib/localDayRollover.js';
import { readFileSync } from 'node:fs';

afterEach(()=>vi.useRealTimers());
describe('open application local calendar rollover',()=>{
  function setup(){
    vi.useFakeTimers();vi.setSystemTime(new Date(2026,11,3,23,59,59,500));
    const windowTarget=new EventTarget(),documentTarget=new EventTarget(),change=vi.fn();
    const stop=watchLocalDay({windowTarget,documentTarget,onChange:change});
    return {windowTarget,documentTarget,change,stop};
  }
  it('detects local midnight while the page stays open',async()=>{
    const h=setup();await vi.advanceTimersByTimeAsync(600);
    expect(h.change).toHaveBeenCalledExactlyOnceWith('2026-12-04');h.stop();
  });
  it('detects a clock jump on foreground return, and removes all listeners',()=>{
    const h=setup();vi.setSystemTime(new Date(2026,11,5,8));
    const event=new Event('mindfulpath:native-app-state');event.detail={isActive:true};
    h.windowTarget.dispatchEvent(event);expect(h.change).toHaveBeenCalledExactlyOnceWith('2026-12-05');
    h.stop();vi.setSystemTime(new Date(2026,11,6,8));h.windowTarget.dispatchEvent(event);
    expect(h.change).toHaveBeenCalledTimes(1);expect(vi.getTimerCount()).toBe(0);
  });
  it('invalidates only day-sensitive data and binds day-keyed consumers',()=>{
    expect(DAY_QUERY_PREFIXES).toContain('todayMood');expect(DAY_QUERY_PREFIXES).toContain('todayFlow');expect(DAY_QUERY_PREFIXES).not.toContain('chat');
    for(const p of ['src/components/gamification/DailyChallenges.jsx','src/components/chat/ProactiveCheckIn.jsx'])expect(readFileSync(p,'utf8')).toContain('const today = useLocalDay()');
    expect(readFileSync('src/App.jsx','utf8')).toContain('<LocalDayProvider><AuthenticatedApp /></LocalDayProvider>');
    expect(readFileSync('src/components/home/HomeDailyCheckIn.jsx','utf8')).toContain('mood?.date === localCalendarDate()');
  });
});
