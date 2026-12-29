import { Capacitor } from '@capacitor/core';
import { localCalendarDate } from './localCalendarDate.js';
import { validTime } from './memberOptions.js';
import { activePractice, exclusivePractice, patchPractice, readPractice } from './practiceReturn.js';

// One reserved ID for this installation, independent of locale, account and hour.
export const PRACTICE_ID = 1620377001;
export const PRACTICE_TEST_ID = 1620377002;
const ownerKey = 'mp:practice-device-owner:v1';
export const nativePractice = () => Capacitor.isNativePlatform();
export const practiceChannel = () => nativePractice() ? 'phone' : 'home';
export const activeHomePractice = id => !nativePractice() && activePractice(id);
export const availablePractice = () => !nativePractice() || Capacitor.isPluginAvailable('LocalNotifications');

// Resolve the module, not its Capacitor proxy (the proxy also answers to "then").
const deviceModule = () => import('@capacitor/local-notifications');

export async function pendingPractice(plugin) {
  const { notifications } = await plugin.getPending();
  return notifications.some(item => Number(item.id) === PRACTICE_ID);
}

async function cancel(plugin) {
  await plugin.cancel({ notifications: [{ id: PRACTICE_ID }] });
  if (await pendingPractice(plugin)) throw new Error('Cancellation unconfirmed');
}

async function schedule(plugin, time, body) {
  const [hour, minute] = time.split(':').map(Number);
  await plugin.schedule({ notifications: [{
    id: PRACTICE_ID, title: 'Mindful Path', body, isExactNotification: false,
    schedule: { on: { hour, minute, second: 0 }, repeats: true },
  }] });
  if (!await pendingPractice(plugin)) throw new Error('Schedule unconfirmed');
}

async function allowNotifications(plugin) {
  let result = await plugin.checkPermissions();
  if (result.display === 'prompt' || result.display === 'prompt-with-rationale') {
    result = await plugin.requestPermissions();
  }
  return result.display === 'granted';
}

// Consent is explicit. Omitting schedule posts immediately, without creating
// an alarm or touching the daily reminder, its owner, or member preferences.
export async function sendPracticeTest(id, body, owns, plugin = undefined) {
  if (!id || !owns(id)) throw new Error('Account changed');
  if (plugin === undefined) {
    if (!nativePractice() || !availablePractice()) throw new Error('Device unavailable');
    plugin = (await deviceModule()).LocalNotifications;
  }
  if (!await allowNotifications(plugin)) return 'denied';
  if (!owns(id)) throw new Error('Account changed');
  const result = await plugin.schedule({ notifications: [{
    id: PRACTICE_TEST_ID, title: 'Mindful Path', body, foreground: true, isExactNotification: false,
  }] });
  if (!result?.notifications?.some(n => n.id === PRACTICE_TEST_ID)) throw new Error('Test unconfirmed');
  return 'tested';
}

// Called only by the save/disable buttons inside the device lock.
export async function saveDevice(id, time, body, owns, plugin = undefined) {
  if (!owns(id) || (time !== null && !validTime(time))) throw new Error('Invalid request');
  if (plugin === undefined && nativePractice()) plugin = (await deviceModule()).LocalNotifications;
  const before = readPractice(id);
  if (plugin && time && !await allowNotifications(plugin)) return 'denied';
  if (!owns(id)) throw new Error('Account changed');
  const previous = localStorage.getItem(ownerKey);
  if (previous && previous !== id) throw new Error('Device occupied');
  // Check storage before scheduling. Restore a previous schedule if an edit fails.
  localStorage.setItem(ownerKey, id);
  try {
    if (plugin) {
      if (time) await schedule(plugin, time, body);
      else await cancel(plugin);
    }
    if (!owns(id)) throw new Error('Account changed');
    patchPractice(id, { time, configured: true, dismissed: time ? localCalendarDate() : null });
    if (!time) localStorage.removeItem(ownerKey);
    return 'saved';
  } catch (error) {
    if (plugin) {
      if (owns(id) && validTime(before.time)) await schedule(plugin, before.time, body);
      else await cancel(plugin);
    }
    if (!previous) localStorage.removeItem(ownerKey);
    throw error;
  }
}

// On sign-out or a different account, only retire this installation's practice alarm.
export function releasePractice(nextId = null, expectedId = null) {
  return exclusivePractice(async () => {
    const previous = localStorage.getItem(ownerKey);
    if (!previous || previous === nextId || (expectedId && expectedId !== previous)) return;
    if (nativePractice()) await cancel((await deviceModule()).LocalNotifications);
    patchPractice(previous, { time: null });
    localStorage.removeItem(ownerKey);
  });
}
