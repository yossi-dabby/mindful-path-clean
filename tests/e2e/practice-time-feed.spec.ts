import { test, expect } from '@playwright/test';
import { preparePathStage3, assertPathWidth } from '../helpers/pathStage3';

test('manual completion never inherits the recommendation, even if timed history exists', async ({ page }) => {
  const { db, writes } = await preparePathStage3(page, { populated: false });
  db.Exercise = [{ id: 'sample', title: 'Sample exercise', category: 'mindfulness', duration_minutes: 12, instructions: 'QA' }];
  db.UserExerciseProgress = [{ id: 'progress', exercise_id: 'sample', completed_count: 1, total_time_practiced: 0 }];
  await page.goto('/ExerciseView?id=sample');
  await expect(page.getByText('Not timed', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Mark as Complete' }).first().click();
  await expect.poll(() => db.UserExerciseProgress[0].completed_count).toBe(2);
  expect(writes.find(row => row.entity === 'UserExerciseProgress')?.data).not.toHaveProperty('total_time_practiced');
  await page.goto('/Progress');
  await expect(page.getByTestId('exercise-count')).toHaveText('2');
  await expect(page.getByTestId('exercise-time')).toHaveText('Not timed');
  db.UserExerciseProgress.push({ id: 'timed', exercise_id: 'breathing', completed_count: 1, total_time_practiced: 4 });
  await page.reload();
  await expect(page.getByTestId('exercise-count')).toHaveText('3');
  await expect(page.getByTestId('exercise-time')).toHaveText(/^4 /);
  await assertPathWidth(page);
});

test('older custom journal entries are counted only on owner confirmation and can be unmarked', async ({ page }) => {
  const { db, writes } = await preparePathStage3(page, { language: 'he', populated: false });
  db.ThoughtJournal = [{ id:'test-legacy', created_by:'test@example.com', created_date:new Date().toISOString(),
    situation:'<p>דוגמה לבדיקה</p>', entry_type:'custom' }];
  const marker = page.getByTestId('practice-mark');
  for (const [label, next, count] of [['סימון כתרגול עצמי', 'הסרת סימון התרגול העצמי', '1'],
    ['הסרת סימון התרגול העצמי', 'סימון כתרגול עצמי', '0']]) {
    await page.goto('/Journal');
    await page.getByTestId('journal-entry-card').getByRole('button', { name: 'הצג רשומה מלאה' }).click();
    await expect(marker).toHaveText(label);
    await marker.click();
    await expect(marker).toHaveText(next);
    await assertPathWidth(page);
    await page.goto('/Progress');
    await expect(page.getByTestId('practices-count')).toHaveText(count);
    await expect(page.getByTestId('journal-count')).toHaveText('1');
    await expect(page.getByTestId('overview-points')).toHaveText('20');
  }
  expect(writes.filter(w => w.entity === 'ThoughtJournal').map(w => w.data)).toEqual([
    { template_id: 'mindful-path-self-practice-confirmed' }, { template_id:null }
  ]);
});

test('the feed waits for late inputs, ignores obsolete replies and exposes one link per target', async ({ page }) => {
  const { db } = await preparePathStage3(page, { populated: false });
  db.ThoughtJournal = [{id:'entry', emotions: ['sampleEmotion'], situation:'excludedText' }];
  db.Exercise = [{ id:'ex', category:'body', title:'QA' }];
  db.ForumPost = [];
  const errors: string[] = [];
  page.on('crash', () => errors.push('crash'));
  page.on('pageerror', e => errors.push(e.name));
  const calls: string[] = [];
  let release!: () => void;
  const first = new Promise<void>(resolve => { release = resolve; });
  await page.route(/\/entities\/Resource(\?|$)/, async route => {
    await new Promise(resolve => setTimeout(resolve, 250));
    await route.fulfill({ json:[{ id:'r', category:'sampleCategory', url:'https://example.org', title:'Resource' }] });
  });
  await page.route('**/integration-endpoints/Core/InvokeLLM**', async route => {
    calls.push(route.request().postDataJSON().prompt);
    const id = calls.length;
    if (id === 1) await first;
    await route.fulfill({json:{ daily_focus:'Result '+id, recommended_exercises:[{category:'body',reason:'Try'}],
      relevant_resources:[{category:'sampleCategory',reason:'Read'}], community_highlights:[{topic:'Together'}] }});
  });
  await page.goto('/PersonalizedFeed');
  await expect.poll(() => calls.length).toBe(1);
  expect(calls[0]).toContain('sampleCategory');
  expect(calls[0]).toContain('sampleEmotion');
  expect(calls[0]).not.toContain('excludedText');
  await page.getByRole('button',{name:/Content Preferences/}).click();
  await page.getByRole('button',{name:'Stress Management'}).click();
  await page.getByRole('button',{name:'Save Preferences'}).click();
  await expect(page.getByText('Result 2',{exact:true})).toBeVisible();
  expect(calls[1]).toContain('stress management');
  const finished = page.waitForResponse(r => r.url().includes('InvokeLLM'));
  release();
  await finished;
  await page.screenshot({ fullPage:true });
  await expect(page.getByText('Result 2',{exact:true})).toBeVisible();
  await expect(page.locator('a button, button a')).toHaveCount(0);
  const link = page.getByRole('link').filter({hasText:/Browse.*Exercises/i});
  await expect(link).toBeVisible();
  expect((await link.boundingBox())?.height).toBeGreaterThanOrEqual(44);
  await assertPathWidth(page);
  await page.getByRole('button',{name:'Generate Feed'}).click();
  await expect(page.getByText('Result 3',{exact:true})).toBeVisible();
  expect(calls).toHaveLength(3);
  await link.press('Enter');
  await expect(page.getByTestId('exercise-library')).toBeVisible();
  expect(errors).toEqual([]);
});

test('a failed input does not invoke AI and one retry recovers', async ({ page }) => {
  await preparePathStage3(page, { populated: false });
  let calls = 0;
  let online = false;
  await page.route(/\/entities\/Resource(\?|$)/, route => online ? route.fulfill({json:[]}) :
    route.fulfill({status:503,json:{message:'temporarily unavailable'}}));
  await page.route('**/integration-endpoints/Core/InvokeLLM**', route => {
    calls++;
    return route.fulfill({json:{daily_focus:'Recovered'}});
  });
  await page.goto('/PersonalizedFeed');
  const retry = page.getByRole('alert').getByRole('button', {name:/Try again/i});
  await expect(retry).toBeVisible({timeout:12000});
  expect(calls).toBe(0);
  online = true;
  await retry.click();
  await expect(page.getByText('Recovered',{exact:true})).toBeVisible();
  expect(calls).toBe(1);
});

test('two dated sessions on the same exercise survive refresh in both streak and weekly points', async ({ page }) => {
  const { db } = await preparePathStage3(page, { populated: false });
  await page.clock.setFixedTime(new Date('2026-12-23T12:00:00Z'));
  db.Exercise = [{ id: 'sample', title: 'Sample exercise', category: 'mindfulness', duration_minutes: 8, instructions: 'QA' }];
  db.UserExerciseProgress = [{ id: 'progress', exercise_id: 'sample', completed_count: 1, last_completed: '2026-12-22T12:00:00Z' }];
  await page.goto('/ExerciseView?id=sample');
  await page.getByRole('button', { name: 'Mark as Complete' }).first().click();
  await expect.poll(() => db.UserExerciseProgress[0].completed_count).toBe(2);
  await page.goto('/Progress');
  for (let i = 0; i < 2; i++) {
    if (i) await page.reload();
    await expect(page.getByTestId('overview-streak')).toHaveText('2');
    await expect(page.getByTestId('overview-points')).toHaveText('30');
    await page.getByRole('tab').nth(1).click();
    await expect(page.getByText('Weekly points: 30', { exact: true })).toBeVisible();
    await expect(page.getByText(/Older sessions may have missing dates/)).toBeVisible();
    await assertPathWidth(page);
  }
});
