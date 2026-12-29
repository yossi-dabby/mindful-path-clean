// Only loaded by the isolated emulator test, with no member account.
import { LocalNotifications } from '@capacitor/local-notifications';
import { pendingPractice, saveDevice, sendPracticeTest } from '../../src/lib/practiceDevice.js';
import { practiceText } from '../../src/lib/practiceCopy.js';

async function exerciseReminder() {
  const id = 'emulator-fixture';
  const owns = owner => owner === id;
  const copy = practiceText.he;
  if (await pendingPractice(LocalNotifications)) throw new Error('Unexpected existing schedule');
  const nextHour = (new Date().getHours() + 2) % 24;
  const time = String(nextHour).padStart(2, '0') + ':15';
  if (await saveDevice(id, time, copy.body, owns) !== 'saved') throw new Error('Schedule failed');
  try {
    if (await sendPracticeTest(id, copy.testBody, owns) !== 'tested') throw new Error('Test failed');
    if (!await pendingPractice(LocalNotifications)) throw new Error('Schedule lost');
  } finally {
    await saveDevice(id, null, '', owns);
  }
}

exerciseReminder().then(
  () => { window.reminderQa = 'passed'; },
  () => { window.reminderQa = 'failed'; },
);
