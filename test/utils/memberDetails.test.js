import { describe, expect, it, vi, afterEach } from 'vitest';
import { formatServerTime, serverInstant } from '../../src/lib/serverTime';
import { displayName, saveDisplayName } from '../../src/lib/memberProfile';
import { createPreferenceWriter } from '../../src/lib/userPreferenceWriter';
import { setReloadOwner, reloadSlot } from '../../src/lib/reloadDraft';

describe('Base44 server timestamps', () => {
  it('normalizes UTC microseconds without applying an offset twice', () => {
    const expected = '2026-12-22T22:15:00.123Z';
    for (const input of ['2026-12-22T22:15:00.123456', '2026-12-22 22:15:00.123456Z',
      '2026-12-23T00:15:00.123456+02:00', expected]) {
      expect(serverInstant(input).toISOString()).toBe(expected);
    }
    expect(formatServerTime('bad timestamp', 'he')).toBe('');
    expect(formatServerTime(null, 'en')).toBe('');
  });

  it('uses Jerusalem daylight saving time and rolls over at local midnight', () => {
    const options = { timeZone: 'Asia/Jerusalem', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' };
    expect(formatServerTime('2026-12-22T21:30:00', 'en-GB', options)).toMatch(/22.*23:30/);
    expect(formatServerTime('2026-07-22T21:30:00', 'en-GB', options)).toMatch(/23.*00:30/);
  });
});

describe('member name confirmation', () => {
  it('persists one preference patch even when a provider keeps the account name', async () => {
    const profile = { id: 'member', full_name: 'Identity', preferences: { language: 'he' } };
    const auth = { me: async () => profile, updateMe: vi.fn(async data => { profile.preferences = data.preferences; }) };
    const result = await saveDisplayName(auth, createPreferenceWriter(auth), ' Maya ', 'member');
    expect(displayName(result)).toBe('Maya');
    expect(auth.updateMe).toHaveBeenCalledExactlyOnceWith({ full_name: 'Maya', preferences: { language: 'he', displayName: 'Maya' } });
  });
  it('rejects account changes and unconfirmed writes', async () => {
    const auth = { me: async () => ({ id: 'member', full_name: 'Identity' }), updateMe: vi.fn() };
    const write = createPreferenceWriter(auth);
    await expect(saveDisplayName(auth, write, 'Maya', 'other')).rejects.toThrow();
    expect(auth.updateMe).not.toHaveBeenCalled();
    await expect(saveDisplayName(auth, write, 'Maya', 'member')).rejects.toThrow();
  });
});

describe('temporary text recovery', () => {
  afterEach(() => { setReloadOwner(null); vi.unstubAllGlobals(); });
  it('removes expired or unreadable envelopes without touching other browser data', () => {
    const name = 'mp:reload-draft:v1:journal';
    const store = { [name]: JSON.stringify({ owner: 'a', expires: Date.now() - 1 }), unrelated: 'preserved' };
    Object.defineProperties(store, {
      getItem: { value: key => store[key] ?? null },
      removeItem: { value: key => { delete store[key]; } },
    });
    vi.stubGlobal('sessionStorage', store);
    setReloadOwner('a');
    expect(store[name]).toBeUndefined();
    store[name] = '{';
    const slot = reloadSlot('a', 'journal');
    expect(slot.has()).toBe(false);
    expect(store[name]).toBeUndefined();
    store[name] = JSON.stringify({ owner: 'a', expires: Date.now() + 60000 });
    expect(slot.has()).toBe(true);
    setReloadOwner('b');
    expect(slot.has()).toBe(false);
    expect(store[name]).toBeUndefined();
    expect(store.unrelated).toEqual('preserved');
  });
  it('invalidates stale writers even when the original user signs in again', async () => {
    setReloadOwner('a');
    const old = reloadSlot('a', 'journal');
    setReloadOwner(null);
    setReloadOwner('a');
    expect(await old.write({})).toBe(false);
    expect(await old.read()).toBeNull();
  });
});
