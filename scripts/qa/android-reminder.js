// Only loaded by the isolated emulator test, with no member account.
import { LocalNotifications } from '@capacitor/local-notifications';
import { pendingPractice, PRACTICE_ID, saveDevice, sendPracticeTest } from '../../src/lib/practiceDevice.js';
import { hasPracticeConflict, readPractice } from '../../src/lib/practiceReturn.js';
import { practiceText } from '../../src/lib/practiceCopy.js';

async function exerciseReminder() {
  const id = 'emulator-fixture';
  const owns = owner => owner === id;
  const copy = practiceText.he;
  const preferences = {
    reminderTime: '09:05',
    notifications: { dailyReminders: true, exerciseReminders: true },
    emailNotifications: { dailyReminders: true, exerciseReminders: true },
  };
  const api = { auth: { me: async () => ({ id, preferences }) } };
  const snapshot = JSON.stringify(preferences);
  if (await hasPracticeConflict(api, id, 'phone')) throw new Error('Blocked by unrelated preferences');
  if (await pendingPractice(LocalNotifications)) throw new Error('Unexpected existing schedule');
  const nextHour = (new Date().getHours() + 2) % 24;
  const time = String(nextHour).padStart(2, '0') + ':15';
  if (await saveDevice(id, time, copy.body, owns) !== 'saved') throw new Error('Schedule failed');
  try {
    const edited = time.slice(0, 3) + '30';
    if (await saveDevice(id, edited, copy.body, owns) !== 'saved') throw new Error('Edit failed');
    if (readPractice(id).time !== edited) throw new Error('Incorrect device time');
    if (await sendPracticeTest(id, copy.testBody, owns) !== 'tested') throw new Error('Test failed');
    if (!await pendingPractice(LocalNotifications)) throw new Error('Schedule lost');
    const { notifications } = await LocalNotifications.getPending();
    if (notifications.filter(n => Number(n.id) === PRACTICE_ID).length !== 1) throw new Error('Duplicate schedule');
  } finally {
    await saveDevice(id, null, '', owns);
  }
  if (await pendingPractice(LocalNotifications)) throw new Error('Alarm still active');
  if (JSON.stringify(preferences) !== snapshot) throw new Error('Preference changed');
}

exerciseReminder().then(
  () => { window.reminderQa = 'passed'; },
  () => { window.reminderQa = 'failed'; },
);
