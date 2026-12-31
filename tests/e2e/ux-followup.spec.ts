import { test, expect } from '@playwright/test';
import { preparePathStage3 } from '../helpers/pathStage3';
import { prepareChatStage2, openStage2Conversation } from '../helpers/chatStage2';
import { journalCopy } from '../helpers/journalStage4';

test('user chooses, edits, cancels and explicitly saves only one chat excerpt', async ({ page }) => {
  const state = await prepareChatStage2(page);
  await openStage2Conversation(page, 390);
  const open = page.getByTestId('journal-excerpt-open');
  await expect(open).toHaveCount(1);
  await open.click();
  const draft = page.getByRole('dialog').getByRole('textbox');
  await expect(draft).toHaveValue('Synthetic UI check only.');
  await draft.fill('discard');
  await page.keyboard.press('Escape');
  expect(state.db.ThoughtJournal).toHaveLength(0);
  await open.click();
  await draft.fill('only <sample>');
  await page.getByTestId('journal-excerpt-save').click();
  await expect.poll(() => state.db.ThoughtJournal.length).toBe(1);
  expect(state.db.ThoughtJournal[0].situation).toBe('<p>only &lt;sample&gt;</p>');
  expect(JSON.stringify(state.db.ThoughtJournal)).not.toMatch(/Synthetic UI|small step|qa-chat-stage2/);
});

test('generic starter path persists without manufacturing answers', async ({ page }) => {
  const { db, writes } = await preparePathStage3(page, { populated: false, language: 'he' });
  await page.goto('/StarterPath');
  await page.getByTestId('starter-skip').click();
  await expect(page.getByTestId('starter-path-begin')).toBeVisible();
  await page.reload();
  await expect(page.getByTestId('starter-path-begin')).toBeVisible();
  expect(db.StarterPath).toHaveLength(1);
  expect(db.StarterPath[0].personalization).toEqual({ concerns: [], goals: [] });
  expect(writes.filter(w => w.entity === 'StarterPath')).toHaveLength(1);
});

test('Tools opens mood tracker and empty dashboard makes no comparison', async ({ page }) => {
  await preparePathStage3(page, { populated: false, language: 'en' });
  await page.goto('/Tools');
  await page.locator('[data-tool="mood"]').click();
  await expect(page).toHaveURL(/MoodTracker/);
  await page.goto('/Progress');
  await expect(page.getByTestId('mood-trend-pending')).toBeVisible();
  await expect(page.getByTestId('mood-trend-pending')).toContainText('14');
  await page.getByTestId('mood-trend-pending').getByRole('link').click();
  await expect(page).toHaveURL(/MoodTracker/);
});

for (const dest of ['Goals', 'Journal']) {
  test(dest + ' can create an inactive reminder, with no activation after reload', async ({ page }) => {
    const { db, writes } = await preparePathStage3(page, { language: 'en' });
    const goals = dest === 'Goals';
    const key = goals ? 'GoalReminder' : 'JournalReminder';
    db[key] = [];
    await page.goto('/' + dest);
    const open = page.getByRole('button', { name: 'Reminders', exact: true }).first();
    await open.click();
    const copy = journalCopy('en');
    await page.getByRole('dialog').getByRole('button', { name: goals ? 'Daily practice' : copy.reminders.create, exact: true }).click();
    if (!goals) await page.locator('#journal-reminder-title').fill('QA dormant');
    await page.getByTestId(goals ? 'save-paused-goal' : 'save-paused-journal').check();
    if (goals) await page.getByTestId('goal-reminder-submit').click();
    else await page.getByRole('dialog').getByRole('button', { name: copy.common.create, exact: true }).click();
    await expect.poll(() => db[key].length).toBe(1);
    expect(db[key][0].active).toBe(false);
    await page.reload();
    await open.click();
    await expect(page.getByRole('dialog').getByRole('switch').first()).not.toBeChecked();
    expect(writes.filter(w => w.entity === key)).toHaveLength(1);
  });
}

test('invitation link keeps Hebrew through password recovery', async ({ page }) => {
  await preparePathStage3(page, { language: 'en' });
  await page.route(/\/entities\/User\/me(?:[?]|$)/, route => route.fulfill({status:401,json:{}}));
  await page.goto('/signin?lang=he');
  await expect(page.getByTestId('auth-layout')).toHaveAttribute('dir', 'rtl');
  await expect(page).toHaveTitle('שמחים שחזרתם | Mindful Path');
  await expect(page.getByRole('link', { name: 'סיור ללא חשבון' })).toHaveAttribute('href', 'https://mindful-path.me/tour?lang=he');
  await page.locator('a[href^="/forgot-password"]').click();
  await expect(page).toHaveURL(/forgot-password\?lang=he/);
  await expect(page.getByTestId('auth-layout')).toHaveAttribute('dir', 'rtl');
  await expect(page).toHaveTitle('איפוס סיסמה | Mindful Path');
  await page.reload();
  await expect(page).toHaveTitle('איפוס סיסמה | Mindful Path');
  await page.goBack();
  await expect(page).toHaveTitle('שמחים שחזרתם | Mindful Path');
});

test('31 reports on 14 distinct days retain the same daily average and trend', async ({page}) => {
  await page.clock.setFixedTime(new Date('2026-12-30T10:00:00Z'));
  await preparePathStage3(page,{language:'he',populated:false});
  const days = Array.from({length:14},(_,i)=>i);
  for(let i=0;i<16;i++) days.push(i%13);
  await page.route(/\/entities\/MoodEntry(?:\?|$)/,route=>{
    const q=new URL(route.request().url()).searchParams;
    const rows=[...days].sort((a,b)=>a-b).map((offset,i)=>({
      id:'qa-'+i,created_by_id:'test-user-123',mood:offset<7?'good':'low',
      date:new Date(Date.UTC(2026,11,30-offset)).toISOString().slice(0,10),
    }));
    return route.fulfill({json:rows.slice(0,Number(q.get('limit')||100))});
  });
  await page.goto('/Progress');
  const card=page.locator('.garden-metric-grid').getByText('מצב רוח ממוצע',{exact:true}).locator('..');
  for(const total of [30,31]){
    if(total===31){days.push(0);await page.reload();}
    await expect(card).toContainText('משתפר');
    await expect(card).toContainText('3.0');
    await expect(page.getByTestId('mood-trend-pending')).toHaveCount(0);
  }
});

test('sign-in language switch survives a reload without adding a password form', async ({page})=>{
  await preparePathStage3(page,{language:'en',preservePreferencesOnReload:true});
  await page.route(/\/entities\/User\/me/,route=>route.fulfill({status:401,json:{}}));
  await page.goto('/signin?lang=he');
  const layout=page.getByTestId('auth-layout');
  await expect(layout).toHaveAttribute('dir','rtl');
  for(const [code,label,previous] of [['en','English','עברית'],['he','עברית','English']]){
    await layout.locator('button').filter({hasText:previous}).first().click();
    await page.getByRole('menuitem',{name:label}).click();
    await expect(page).toHaveURL(new RegExp('lang='+code));
    await page.reload();
    await expect(layout.locator('button').filter({hasText:label})).toHaveCount(1);
    await expect(layout).toHaveAttribute('dir',code==='he'?'rtl':'ltr');
    await expect(page.locator('input[type=password]')).toHaveCount(1);
  }
});

test('failed extraction keeps an editable structured review separate from the note', async ({ page }) => {
  const state = await prepareChatStage2(page, { language: 'he', width: 320 });
  await openStage2Conversation(page, 320);
  let requests = 0;
  await page.route('**/functions/extractThoughtWorkData', route => {
    requests++;
    return route.fulfill({ json: { success: false, data: null } });
  });
  const open = page.getByTestId('chat-review-inline');
  await expect(open).toBeEnabled();
  for (const button of [open, page.getByTestId('journal-excerpt-open')]) {
    expect(await button.evaluate(el => el.scrollWidth <= el.clientWidth + 1 &&
      el.getBoundingClientRect().left >= 0 && el.getBoundingClientRect().right <= innerWidth)).toBe(true);
  }
  await open.click();
  const dialog = page.getByTestId('thought-review');
  await expect(dialog.getByRole('alert')).toBeVisible();
  await expect(dialog.locator('[name=automatic_thoughts]')).toBeEditable();
  await expect(dialog.locator('[name=anxiety]')).toHaveValue('');
  await expect(dialog.locator('[name=task-0]')).toBeEditable();
  await expect(dialog.getByTestId('thought-confirm')).toBeDisabled();
  await page.keyboard.press('Escape');
  await expect(open).toBeFocused();
  expect(state.db.ThoughtJournal).toHaveLength(0);
  await page.getByTestId('journal-excerpt-open').click();
  await expect(page.getByRole('dialog').getByRole('textbox')).toHaveValue('Synthetic UI check only.');
  expect(requests).toBe(1);
});
