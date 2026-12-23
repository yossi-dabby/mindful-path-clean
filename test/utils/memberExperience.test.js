import { describe, expect, it, afterEach, vi } from 'vitest';
import { resolveSessionOrigin, DEFAULT_BASE44_AUTH_BASE_URL as auth } from '../../src/lib/base44AuthUrl.js';
import { validTime, memberOptions, reminderDue, localPhotoKey, readPhoto } from '../../src/lib/memberOptions.js';
import { latestChatId } from '../../src/lib/resumeChat.js';
import { createPageTransitionVariants } from '../../src/lib/pageTransitions.js';
import { experienceCopy } from '../../src/components/i18n/experienceCopy.js';
import { memberLabels } from '../../src/components/i18n/memberLabels.js';
import { progressReportLabels } from '../../src/components/i18n/progressReportLabels.js';

describe('member settings and continuity', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('keeps OAuth host as fallback except for the exact app cookie origin', () => {
    const app = 'https://app.mindful-path.me';
    expect(resolveSessionOrigin(app, auth)).toBe(app);
    for (const other of [undefined, 'capacitor://localhost', 'https://mindful-path.me', app + '.example.com',
      'http://app.mindful-path.me', 'https://app.mindful-path.me:8080']) {
      expect(resolveSessionOrigin(other, auth)).toBe(auth);
    }
  });

  it('never schedules a new reminder by default or accepts malformed time values', () => {
    expect(memberOptions(null)).toEqual({ ai: true, personal: true, motion: false, daily: false, time: '09:00' });
    expect(reminderDue(memberOptions({ reminderTime: '00:00' }))).toBe(false);
    for (const value of ['24:00','09:60','9:12', '12.50','',null,345]) {
      expect(validTime(value)).toBe(false);
      expect(memberOptions({ reminderTime: value }).time).toBe('09:00');
    }
    for (const value of ['00:00', '09:15', '23:59']) expect(validTime(value)).toBe(true);
    const options = memberOptions({ reminderTime: '15:30', notifications: { dailyReminders: true } });
    expect(reminderDue(options, new Date(2026, 3, 5, 15, 29))).toBe(false);
    expect(reminderDue(options, new Date(2026, 3, 5, 15, 30))).toBe(true);
    expect(reminderDue(options, new Date(2026, 3, 6, 0, 0))).toBe(false);
  });

  it('reads only the current profile photo and never renders a remote image from local storage', () => {
    const jpeg = 'data:image/jpeg;base64,AA';
    vi.stubGlobal('localStorage', { getItem: key => key === localPhotoKey('a') ? jpeg : 'https://example.com/test.jpg' });
    expect(readPhoto('a')).toBe(jpeg);
    expect(readPhoto('b')).toBeNull();
    expect(readPhoto(null)).toBeNull();
    vi.stubGlobal('localStorage', { getItem: () => { throw new Error('blocked'); } });
    expect(readPhoto('a')).toBeNull();
  });

  it('chooses the last visible matching thread independently of pin order and skips conflicting IDs', () => {
    const me = { id: 'a', email: 'me@example.com' };
    const base = { agent_name: 'cbt_therapist', created_by: me.email, created_date: '2026-10-15', id: 'latest' };
    const newer = { ...base, id: 'excluded', updated_date: '2026-11-01' };
    const visible = [{ ...base, id: 'pinned', created_date: '2026-03-08' }, base];
    const excluded = [{created_by:'other@example.com'}, {created_by_id:'b'}, {deleted_at:'2026-11-02'},
      {agent_name:'ai_coach'}, {archived:true}, {status:'deleted'}, {is_deleted:true}, {conversation_id:'z'},
      {messages:[{conversation_id:'z'}]}, {updated_date:'not a date'}].map(patch => ({...newer,...patch}));
    expect(latestChatId([...excluded, ...visible], me)).toBe('latest');
    expect(latestChatId(excluded, me)).toBeNull();
    expect(latestChatId(visible, null)).toBeNull();
    expect(latestChatId(visible, { id: 'a' })).toBeNull();
  });

  it('keeps compact transitions opaque in both directions and honors reduce motion', () => {
    const compact = createPageTransitionVariants(false, true);
    expect(compact.initial(-1)).toEqual({ x: -8, opacity: 1 });
    expect(compact.initial(1)).toEqual({ x: 8, opacity: 1 });
    expect(compact.animate.opacity).toBe(1);
    expect(createPageTransitionVariants(true, true).animate.transition.duration).toBe(0);
  });

  it.each(['en', 'he', 'es', 'fr', 'it', 'de', 'pt'])('has all member interface and report labels in %s', lang => {
    for (const copy of [memberLabels, experienceCopy, progressReportLabels]) {
      expect(Object.keys(copy(lang)).sort()).toEqual(Object.keys(copy('en')).sort());
      for (const text of Object.values(copy(lang))) expect(text.trim().length).toBeGreaterThan(0);
      if (lang !== 'en') expect(copy(lang)).not.toEqual(copy('en'));
    }
  });
});
