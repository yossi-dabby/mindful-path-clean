import { expect, test, type Locator, type Page } from '@playwright/test';
import { preparePathStage3 } from '../helpers/pathStage3';

test.beforeEach(() => test.setTimeout(75000));

const key = 'mp:practice-return:v1:test-user-123';
const state = (page: Page) => page.evaluate(k => JSON.parse(localStorage.getItem(k) || '{}'), key);

async function complete(page: Page) {
  await page.goto('/Exercises');
  await page.getByRole('textbox').fill('5-4-3-2-1');
  await page.getByTestId('exercise-library').locator('h3').first().click();
  await page.getByRole('dialog').getByRole('button', { name: 'Mark as Complete' }).click();
}

test('first exercise → opt in once → home → edit, disable and preserve history', async ({ page }) => {
  const { db, writes, user } = await preparePathStage3(page, { populated: false });
  Object.assign(user, { preferences: { notifications: { dailyReminders: true, exerciseReminders: true }, reminderTime: '09:05' } });
  db.UserExerciseProgress = [];
  await complete(page);
  const dialog = page.getByRole('dialog', { name: /time for daily practice/i });
  await expect(dialog).toBeVisible({ timeout: 12000 });
  await expect(dialog.getByLabel('Local time')).toHaveValue('09:00');
  await dialog.getByLabel('Local time').fill('00:00');
  await dialog.getByRole('button', { name: 'Set reminder' }).click();
  await expect(dialog).toBeHidden();
  expect(await state(page)).toMatchObject({ time: '00:00', offered: true, decision: 'accepted' });
  // Advance the local calendar without waiting for a real night.
  await page.clock.setFixedTime(new Date(Date.now() + 86400000));
  await page.goto('/Home');
  const due = page.getByTestId('practice-due');
  await expect(due).toBeVisible();
  await due.getByRole('button', { name: 'Not now' }).click();
  await page.reload();
  await expect(page.getByRole('heading').first()).toBeVisible();
  await expect(due).toBeHidden();
  await page.goto('/Settings#settings-notifications');
  const settings = page.getByTestId('practice-settings');
  await expect(settings.getByRole('button', { name: /test notification/i })).toHaveCount(0);
  await settings.getByLabel('Local time').fill('18:37');
  await settings.getByRole('button', { name: 'Update time' }).click();
  await expect.poll(async () => (await state(page)).time).toBe('18:37');
  await settings.getByRole('button', { name: 'Turn off' }).click();
  await expect.poll(async () => (await state(page)).time).toBeNull();
  await complete(page);
  await expect(page.getByRole('dialog')).toHaveCount(0, { timeout: 10000 });
  expect(db.UserExerciseProgress[0].completed_count).toBe(2);
  expect(writes.filter(w => w.entity === 'GoalReminder')).toEqual([]);
});

test('a translated existing practice reminder prevents the offer and stays unchanged', async ({ page }) => {
  const { db, writes } = await preparePathStage3(page, { populated: false });
  db.UserExerciseProgress = [];
  db.GoalReminder = [{ id: 'old', active: true, custom_message: 'תרגול יומי', frequency: 'daily', reminder_type: 'custom' }];
  await complete(page);
  await expect.poll(async () => (await state(page)).first).toBeTruthy();
  await expect(page.getByRole('dialog')).toHaveCount(0, { timeout: 10000 });
  await page.goto('/Settings#settings-notifications');
  const settings = page.getByTestId('practice-settings');
  await settings.getByRole('button', { name: 'Set reminder' }).click();
  await expect(settings.getByRole('alert')).toContainText('already active');
  expect((await state(page)).offered).toBeUndefined();
  expect(writes.filter(w => w.entity === 'GoalReminder')).toEqual([]);
});

test('saved StarterPath day one shows one dismissible RTL offer', async ({ page }) => {
  const { db } = await preparePathStage3(page, { language: 'he' });
  db.UserExerciseProgress = [];
  db.StarterPath[0].created_by = 'test@example.com';
  await page.goto('/StarterPath');
  await page.getByTestId('starter-path-begin').click();
  await page.locator('textarea').fill('תרגול לדוגמה');
  await page.locator('button').filter({ hasText: /השלימו יום/ }).last().click({ timeout: 6000 });
  const dialog = page.getByRole('dialog', { name: /לקבוע זמן/ });
  await expect(dialog).toHaveAttribute('dir', 'rtl');
  await dialog.getByRole('button', { name: 'לא עכשיו' }).first().click();
  await expect(dialog).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('heading').first()).toBeVisible();
  expect(await state(page)).toMatchObject({ offered: true, decision: 'declined' });
  expect(db.StarterPath[0].day_exercises[1]).toBe('תרגול לדוגמה');
  await expect(dialog).toHaveCount(0);
});

test('next open resumes the same localized active journey at 17% without writing', async ({ page }) => {
  const { db, writes } = await preparePathStage3(page, { language: 'he' });
  const title = 'מסע בתרגול יומי';
  db.Journey[0].title = title;
  db.UserJourneyProgress = [{
    id: 'in-progress', journey_id: 'journey-qa', journey_title: 'stale title',
    status: 'in_progress', current_step: 1, total_steps: 6, completed_steps: [{ step_index: 0 }],
  }];
  await page.goto('/Home');
  await expect.poll(async () => (await state(page)).visited).toBe(true);
  await expect(page.getByTestId('resume-journey')).toHaveCount(0);
  await page.reload();
  const card = page.getByTestId('resume-journey');
  await expect(card).toContainText(title);
  await expect(card.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '17');
  await card.click();
  await expect(page.getByRole('dialog')).toContainText(title);
  expect(writes.filter(w => w.entity === 'UserJourneyProgress')).toEqual([]);
});

test('first week reports only attributable minutes and dismissal persists', async ({ page }) => {
  const { db } = await preparePathStage3(page, { populated: false });
  await page.clock.setFixedTime(new Date(2026, 9, 31, 12));
  await page.addInitScript(k => {
    if (!localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify({ first: '2026-10-24', starterDays: ['2026-10-24'] }));
  }, key);
  db.UserExerciseProgress = [
    { id: 'a', exercise_id: 'exercise1', completed_count: 1, last_completed: '2026-10-25T12:00:00Z', total_time_practiced: 7 },
    { id: 'b', exercise_id: 'exercise2', completed_count: 2, last_completed: '2026-10-26T12:00:00Z', total_time_practiced: 100 },
  ];
  await page.goto('/Home');
  const recap = page.getByTestId('first-week');
  await expect(recap.locator('dd')).toHaveText(['3', '7']);
  await recap.getByRole('button').click();
  await page.reload();
  await expect(page.getByRole('heading').first()).toBeVisible();
  await expect(recap).toHaveCount(0);
  expect((await state(page)).weekClosed).toBe(true);
});

test('an active practice reminder leaves all four channel switches independent', async ({ page }) => {
  const { user } = await preparePathStage3(page, { populated: false });
  await page.addInitScript(k => localStorage.setItem(k, JSON.stringify({ time: '08:20' })), key);
  await page.goto('/Settings#settings-notifications');
  const preferences = page.getByTestId('notification-settings');
  for (const label of ['Daily check-in reminders', 'Daily reminder emails']) {
    const toggle = preferences.getByRole('switch', { name: label, exact: true });
    await toggle.click();
    await expect(toggle).toBeChecked();
    await expect(toggle).toBeEnabled();
  }
  for (const label of ['Exercise reminders', 'Exercise reminder emails']) {
    const toggle = preferences.getByRole('switch', { name: label, exact: true });
    await toggle.click();
    await expect(toggle).toBeChecked();
    await expect(toggle).toBeEnabled();
  }
  expect(user).toMatchObject({ preferences: {
    notifications: { dailyReminders: true, exerciseReminders: true },
    emailNotifications: { dailyReminders: true, exerciseReminders: true },
  } });
  expect((await state(page)).time).toBe('08:20');
});

for (const platform of ['android', 'ios']) {
  test('simulated ' + platform + ' bridge requests permission only on consent and cancels only its own alarm', async ({ page }) => {
    const { user, db, writes } = await preparePathStage3(page, { populated: false });
    const original = {
      reminderTime: '09:05',
      notifications: { dailyReminders: true, exerciseReminders: true, goalReminders: true, progressUpdates: true },
      emailNotifications: { dailyReminders: true, exerciseReminders: true },
    };
    db.GoalReminder = [{ id: 'goal', active: true, frequency: 'daily', reminder_type: 'custom', custom_message: 'Daily practice', notification_method: 'both' }];
    db.JournalReminder = [{ id: 'journal', active: true, frequency: 'daily', title: 'Daily practice' }];
    Object.assign(user, { preferences: structuredClone(original) });
    await page.addInitScript(name => {
      const w = window as any;
      w.CapacitorCustomPlatform = { name };
      w.alarmTest = { requests: 0, pending: [{ id: 87 }], immediate: [] };
      const methods = ['checkPermissions', 'requestPermissions', 'schedule', 'cancel', 'getPending'].map(name => ({ name, rtype: 'promise' }));
      w.Capacitor = {
        PluginHeaders: [{ name: 'LocalNotifications', methods }],
        nativePromise: async (plugin: string, method: string, data: any) => {
          if (plugin !== 'LocalNotifications') throw new Error('Unexpected plugin');
          const fixture = w.alarmTest;
          if (method === 'checkPermissions') return { display: fixture.requests >= 2 ? 'granted' : 'prompt' };
          if (method === 'requestPermissions') return { display: ++fixture.requests === 1 ? 'denied' : 'granted' };
          if (method === 'getPending') return { notifications: fixture.pending };
          if (method === 'schedule' && !data.notifications[0].schedule) {
            fixture.immediate.push(...data.notifications);
            return { notifications: data.notifications.map(({ id }: { id: number }) => ({ id })) };
          }
          fixture.pending = fixture.pending.filter((n: any) => n.id !== data.notifications[0].id);
          if (method === 'schedule') fixture.pending.push(data.notifications[0]);
          return {};
        },
      };
    }, platform);
    const device = () => page.evaluate(() => (window as any).alarmTest);
    await page.goto('/Settings#settings-notifications');
    const settings = page.getByTestId('practice-settings');
    await expect(settings).toContainText('even when the app is closed');
    await expect(page.getByRole('switch', { name: 'Daily check-in reminders', exact: true })).toBeChecked();
    await expect(page.getByRole('switch', { name: 'Exercise reminders', exact: true })).toBeChecked();
    await expect(page.getByRole('switch', { name: 'Exercise reminder emails', exact: true })).toBeChecked();
    await expect(page.getByLabel('Mood check-in time on Home')).toHaveValue('09:05');
    await expect(settings.getByLabel('Phone alert time')).toHaveValue('09:00');
    expect((await device()).requests).toBe(0);
    const enable = settings.getByRole('button', { name: 'Set reminder' });
    await enable.click();
    await expect(settings.getByRole('alert')).toContainText('Allow notifications');
    expect((await device()).pending).toEqual([{ id: 87 }]);
    await enable.click();
    await expect(settings.getByRole('status')).toBeVisible();
    await expect(settings.getByTestId('practice-phone-scheduled')).toContainText('09:00');
    await settings.getByLabel('Phone alert time').fill('17:45');
    await settings.getByRole('button', { name: 'Update time' }).click();
    await expect.poll(async () => (await state(page)).time).toBe('17:45');
    await expect(settings.getByTestId('practice-phone-scheduled')).toContainText('17:45');
    await expect(page.getByLabel('Mood check-in time on Home')).toHaveValue('09:05');
    const alarms = (await device()).pending;
    expect(alarms).toHaveLength(2);
    expect(alarms[1]).toMatchObject({ body: 'Take a moment for yourself', schedule: { repeats: true, on: { hour: 17, minute: 45 } } });
    const before = await state(page);
    await settings.getByRole('button', { name: 'Send a test notification to this phone' }).click();
    await expect(settings.getByRole('status')).toContainText('Test requested');
    expect((await device()).immediate).toEqual([{
      id: 1620377002, title: 'Mindful Path', body: 'This is a test notification from Mindful Path',
      foreground: true, isExactNotification: false,
    }]);
    expect((await device()).pending).toEqual(alarms);
    expect(await state(page)).toEqual(before);
    await settings.getByRole('button', { name: 'Turn off' }).click();
    await expect.poll(async () => (await device()).pending).toEqual([{ id: 87 }]);
    await expect(settings.getByTestId('practice-phone-scheduled')).toHaveCount(0);
    await expect(settings.getByRole('status')).toHaveText('Practice reminder is off.');
    await expect(settings).not.toContainText('Saved');
    expect(user).toMatchObject({ preferences: original });
    expect(writes.filter(w => /Reminder|Notification/.test(w.entity))).toEqual([]);
  });
}

test('a browser Home reminder prevents a second in-app practice preset in Goals and Journal', async ({ page }) => {
  const { db, writes } = await preparePathStage3(page);
  db.JournalReminder = [];
  await page.addInitScript(k => localStorage.setItem(k, JSON.stringify({ time: '08:20' })), key);
  await page.goto('/Goals');
  await page.getByRole('button', { name: 'Reminders', exact: true }).first().click();
  await page.getByRole('button', { name: 'Daily practice', exact: true }).click();
  const create = page.getByRole('button', { name: 'Create reminder', exact: true });
  const notice = page.getByRole('alert').filter({ hasText: 'already active' });
  await expect(notice).toBeVisible();
  await expect(create).toBeDisabled();
  await page.locator('#goal-reminder-time').fill('2038-04-08T11:15');
  await expect(create).toBeDisabled();
  const via = page.getByRole('button', { name: 'Send via', exact: true });
  await via.click();
  await page.getByRole('option', { name: 'Email only', exact: true }).click();
  await expect(notice).toHaveCount(0);
  await expect(create).toBeEnabled();
  await via.click();
  await page.getByRole('option', { name: 'Email and in-app', exact: true }).click();
  await expect(notice).toBeVisible();
  await expect(create).toBeDisabled();
  await page.goto('/Journal');
  await page.getByRole('button', { name: 'Reminders', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: /create|new|add/i }).first().click();
  await page.locator('#journal-reminder-title').fill('Daily practice');
  const submit = dialog.locator('button[type="submit"]');
  await expect(dialog.getByRole('alert')).toContainText('already active');
  await expect(submit).toBeDisabled();
  await page.locator('#journal-reminder-time').fill('11:15');
  await expect(submit).toBeDisabled();
  await page.locator('#journal-reminder-title').fill('Evening notes');
  await expect(notice).toHaveCount(0);
  await expect(submit).toBeEnabled();
  await page.locator('#journal-reminder-title').fill('תרגול יומי');
  await expect(dialog.getByRole('alert')).toContainText('already active');
  await expect(submit).toBeDisabled();

  const other = await page.context().newPage();
  await preparePathStage3(other, { populated: false });
  await other.goto('/Settings#settings-notifications');
  await other.getByTestId('practice-settings').getByRole('button', { name: 'Turn off' }).click();
  await expect(notice).toHaveCount(0);
  await expect(submit).toBeEnabled();
  await expect(page.locator('#journal-reminder-time')).toHaveValue('11:15');
  expect(writes.filter(w => ['GoalReminder', 'JournalReminder'].includes(w.entity))).toEqual([]);
});

test('a Home reminder added just before submit still blocks both writes', async ({ page }) => {
  const { db, writes } = await preparePathStage3(page);
  db.JournalReminder = [];
  // Simulate a late change without notifying the form. The submit guards must check storage again.
  const enableOnClick = (button: Locator) => button.evaluate((el, k) => {
    el.addEventListener('click', () => localStorage.setItem(k, JSON.stringify({ time: '08:20' })),
      { capture: true, once: true });
  }, key);
  await page.goto('/Goals');
  await page.getByRole('button', { name: 'Reminders', exact: true }).first().click();
  await page.getByRole('button', { name: 'Daily practice', exact: true }).click();
  await page.locator('#goal-reminder-time').fill('2038-04-08T11:15');
  const create = page.getByRole('button', { name: 'Create reminder', exact: true });
  await enableOnClick(create);
  await create.click();
  await expect(page.getByRole('alert').filter({ hasText: 'already active' })).toBeVisible();
  // Keep Home active until the server recheck finishes and the draft becomes editable again.
  await expect(page.locator('#goal-reminder-time')).toBeEnabled();
  await expect(create).toBeDisabled();
  expect(writes.filter(w => w.entity === 'GoalReminder')).toEqual([]);
  await page.evaluate(k => localStorage.removeItem(k), key);
  await page.goto('/Journal');
  await page.getByRole('button', { name: 'Reminders', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: /create|new|add/i }).first().click();
  await page.locator('#journal-reminder-title').fill('Daily practice');
  await page.locator('#journal-reminder-time').fill('11:15');
  const submit = dialog.locator('button[type="submit"]');
  await enableOnClick(submit);
  await submit.click();
  await expect(dialog.getByRole('alert')).toContainText('already active');
  await expect(submit).toBeDisabled();
  expect(writes.filter(w => ['GoalReminder', 'JournalReminder'].includes(w.entity))).toEqual([]);
});

test('D2 and D7 are recorded on return, not on a day 3 foreground or for other accounts', async ({ page }) => {
  await preparePathStage3(page, { populated: false });
  await page.clock.setFixedTime(new Date(2026, 9, 25, 12));
  await page.addInitScript(k => {
    localStorage.setItem(k, JSON.stringify({ first: '2026-10-24', offered: true, decision: 'declined' }));
    localStorage.setItem(k + '-other', JSON.stringify({ first: '2026-10-24', offered: true }));
  }, key);
  await page.goto('/Home');
  await expect.poll(async () => (await state(page)).d2).toBe(true);
  const foreground = () => page.evaluate(() =>
    window.dispatchEvent(new CustomEvent('mindfulpath:native-app-state', { detail: { isActive: true } })));
  await page.clock.setFixedTime(new Date(2026, 9, 26, 12));
  await foreground();
  await expect.poll(async () => (await state(page)).returning).toBe(true);
  expect((await state(page)).d7).toBeUndefined();
  await page.clock.setFixedTime(new Date(2026, 9, 30, 12));
  await foreground();
  await foreground();
  await expect.poll(async () => (await state(page)).d7).toBe(true);
  expect(await page.evaluate(k => JSON.parse(localStorage.getItem(k + '-other') || '{}'), key))
    .toEqual({ first: '2026-10-24', offered: true });
});

for (const [language, label] of Object.entries({
  en: 'Practice reminder on this phone', he: 'תזכורת לתרגול בטלפון', es: 'Aviso de práctica en el teléfono',
  fr: 'Rappel de pratique sur le téléphone', it: 'Promemoria per la pratica sul telefono',
  de: 'Übungserinnerung auf dem Handy', pt: 'Lembrete de prática no telefone',
})) {
  test('practice settings fit a narrow screen in ' + language, async ({ page }) => {
    await preparePathStage3(page, { language, populated: false });
    await page.addInitScript(() => {
      const w = window as any;
      w.CapacitorCustomPlatform = { name: 'android' };
      w.Capacitor = { PluginHeaders: [{ name: 'LocalNotifications', methods: [] }] };
    });
    await page.setViewportSize({ width: 360, height: 780 });
    await page.goto('/Settings#settings-notifications');
    const card = page.getByTestId('practice-settings');
    await expect(card.getByRole('heading', { name: label })).toBeVisible();
    await expect(card.getByRole('button')).toHaveCount(2);
    if (language === 'he') await expect(card.getByRole('button', { name: 'שליחת התראת ניסיון לטלפון' })).toBeVisible();
    await expect(card.locator('input[type=time]')).toHaveValue('09:00');
    const metrics = await card.evaluate(el => ({
      fits: el.scrollWidth <= el.clientWidth + 1,
      direction: getComputedStyle(el).direction,
    }));
    expect(metrics).toEqual({ fits: true, direction: language === 'he' ? 'rtl' : 'ltr' });
  });
}

for (const language of ['en', 'he']) {
  const he = language === 'he';
  test('Home practice shows the saved state through editing, reload and cancellation in ' + language, async ({ page }) => {
    const { user } = await preparePathStage3(page, { language, populated: false });
    const off = he ? 'התזכורת לתרגול כבויה.' : 'Practice reminder is off.';
    const on = he ? 'התזכורת פעילה בכל יום משעה ' : 'Daily reminder on Home from ';
    const card = page.getByTestId('practice-settings');
    const status = card.getByRole('status');
    const clock = card.locator('input[type="time"]');
    const set = card.getByRole('button', { name: he ? 'הפעלת תזכורת' : 'Set reminder', exact: true });
    await page.goto('/Settings#settings-notifications');
    await expect(status).toHaveText(off);
    const enabledChannels = page.getByTestId('notification-settings').getByRole('switch', { checked: true, disabled: false });
    await expect(enabledChannels).toHaveCount(0);
    await expect(clock).toHaveValue('09:00');
    async function checkSavedTime(value: string) {
      await expect(status).toHaveText(on + value);
      const layout = await status.locator('bdi').evaluate(el => {
        const time = el.getBoundingClientRect();
        const label = el.previousElementSibling!.getBoundingClientRect();
        const rtl = getComputedStyle(el.parentElement!).direction === 'rtl';
        return {
          gap: time.top >= label.bottom ? null : rtl ? label.left - time.right : time.left - label.right,
          direction: getComputedStyle(el).direction,
          text: el.parentElement!.textContent,
        };
      });
      expect(layout.text).toBe(on + value);
      expect(layout.direction).toBe('ltr');
      if (layout.gap !== null) expect(layout.gap).toBeGreaterThanOrEqual(6);
      expect((await state(page)).time).toBe(value);
    }
    await set.click();
    await checkSavedTime('09:00');
    await clock.fill('10:15');
    await checkSavedTime('09:00');
    await card.getByRole('button', { name: he ? 'עדכון השעה' : 'Update time' }).click();
    await checkSavedTime('10:15');
    await page.reload();
    await checkSavedTime('10:15');
    await expect(clock).toHaveValue('10:15');
    await expect(enabledChannels).toHaveCount(0);
    await card.getByRole('button', { name: he ? 'כיבוי' : 'Turn off', exact: true }).click();
    await expect(status).toHaveText(off);
    await expect(card).not.toContainText(he ? 'השינוי נשמר' : 'Saved');
    await expect(set).toBeEnabled();
    await page.reload();
    await expect(status).toHaveText(off);
    await expect(set).toBeEnabled();
    await expect(page.locator('#daily-reminder-time')).toHaveValue('09:00');
    expect((await state(page)).time).toBeNull();
    await expect(enabledChannels).toHaveCount(0);
    expect(user).not.toHaveProperty('preferences');
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(23, 59);
    await page.clock.setFixedTime(tomorrow);
    await page.goto('/Home');
    await expect(page.getByRole('heading').first()).toBeVisible();
    await expect(page.getByTestId('practice-due')).toHaveCount(0);
  });
}

test('completed practice on D2 and D7 counts even without an offer and opening alone never counts', async ({page}) => {
  const {db, writes} = await preparePathStage3(page, {populated:false});
  db.UserExerciseProgress = [];
  db.GoalReminder = [{ id:'existing', active:true, custom_message:'תרגול יומי', frequency:'daily', reminder_type:'custom' }];
  await page.clock.setFixedTime(new Date(2026, 9, 24, 12));
  await complete(page);
  await expect.poll(async () => (await state(page)).practicedD1).toBe(true);
  for (const day of [2,7]) {
    await page.clock.setFixedTime(new Date(2026, 9, 23 + day, 12));
    await page.goto('/Home');
    await expect(page.getByTestId('daily-path')).toBeVisible();
    const field = 'practicedD' + day;
    expect((await state(page))[field]).toBeUndefined();
    await complete(page);
    await expect.poll(async () => (await state(page))[field]).toBe(true);
    expect((await state(page)).offered).toBeUndefined();
    expect((await state(page)).returnArm).toBeUndefined();
  }
  expect(db.UserExerciseProgress[0].completed_count).toBe(3);
  expect(writes.filter(w => w.entity === 'GoalReminder')).toEqual([]);
});
