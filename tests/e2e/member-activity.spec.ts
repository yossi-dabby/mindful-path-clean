import { expect, test } from '@playwright/test';
import { preparePathStage3, assertPathWidth } from '../helpers/pathStage3';

test('a manual goal can finish and reopen across Goals and Progress', async ({ page }) => {
  const { db, writes } = await preparePathStage3(page, { populated: false });
  db.Goal = [{ id: 'walk', title: 'Walk outside', category: 'behavioral', progress: 35, status: 'active', milestones: [] }];
  await page.goto('/Goals');
  for (const [key, expected, status] of [['End', 100, 'completed'], ['Home', 0, 'active']] as const) {
    const card = page.locator('[data-ui="card"]').filter({ has: page.getByRole('heading', { name: 'Walk outside' }) }).last();
    await expect(card.getByText(db.Goal[0].progress + '%', { exact: true })).toBeVisible();
    await card.getByRole('button', { name: 'Edit goal', exact: true }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('slider').press(key);
    await dialog.getByRole('button', { name: /Update Goal/i }).click();
    await expect.poll(() => db.Goal[0].status).toBe(status);
    await expect(card.getByText(expected + '%', { exact: true })).toBeVisible();
    await expect(dialog).toHaveCount(0);
    await expect.poll(() => page.evaluate(() => Boolean(history.state?.overlayOpen))).toBe(false);
    await page.goto('/Progress');
    await expect(page.getByTestId('goal-count')).toHaveText(status === 'active' ? '0' : '1');
    await expect(page.getByTestId('overview-points')).toHaveText(status === 'active' ? '0' : '50');
    await page.goto('/Goals');
  }
  expect(writes.filter(w => w.entity === 'Goal')).toHaveLength(2);
});

test('a short game is recorded once without the answer, a long abandoned game earns nothing', async ({ page }) => {
  const { db, writes } = await preparePathStage3(page, { populated: false });
  db.MindGameActivity = [];
  await page.clock.install();
  await page.goto('/ExperientialGames');
  const opener = page.getByTestId('mindgame-card-quick-win').last();
  const dialog = page.getByTestId('mindgame-modal-quick-win');
  await opener.click();
  await expect(dialog).toBeVisible();
  await page.clock.fastForward(35000);
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await opener.click();
  await dialog.getByRole('textbox').fill('private test');
  await dialog.getByRole('textbox').press('Enter');
  await expect.poll(() => db.MindGameActivity.length).toBe(1);
  await expect(dialog.getByRole('status').filter({ hasText: 'Activity saved' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await page.goto('/Progress');
  await expect(page.getByTestId('games-count')).toHaveText('1');
  await expect(page.getByTestId('overview-points')).toHaveText('15');
  const games = writes.filter(w => w.entity === 'MindGameActivity');
  expect(games).toHaveLength(1);
  expect(games[0].data).toMatchObject({ completed: true, game_slug: 'quick-win' });
  expect(JSON.stringify(games)).not.toContain('private test');
});

test('journal practices, local exercises and games agree in both views in Hebrew', async ({ page }) => {
  const { db } = await preparePathStage3(page, { language: 'he', theme: 'dark', populated: false });
  db.ThoughtJournal = Array.from({ length: 31 }, (_, i) => ({ id: 'j' + i, created_date: new Date().toISOString(),
    template_id: i === 1 ? 'mindful-path-self-practice' : null }));
  db.UserExerciseProgress = [{ id: 'b', exercise_id: 'breathing-box', completed_count: 2, total_time_practiced: 8 }];
  db.MindGameActivity = [{ id: 'g', game_id: 'thought_quiz', completed: true, success_rate: 80, attempts: 5 }];
  await page.goto('/Progress');
  await expect(page.getByTestId('journal-count')).toHaveText('31');
  await expect(page.getByTestId('practices-count')).toHaveText('1');
  await expect(page.getByTestId('exercise-count')).toHaveText('2');
  await expect(page.getByTestId('games-count')).toHaveText('1');
  await expect(page.getByTestId('overview-points')).toHaveText('665');
  await assertPathWidth(page);
  await page.getByRole('tab').nth(1).click();
  await expect(page.getByTestId('achievement-points')).toHaveText('665');
  await page.goto('/Home');
  await expect(page.getByTestId('summary-journals')).toHaveText('31');
  await expect(page.getByTestId('summary-games')).toHaveText('1');
  await expect(page.getByText('משחקים שהושלמו', { exact: false }).first()).toBeVisible();
  await assertPathWidth(page);
});

test('the breathing timer records one private session only when it finishes', async ({ page }) => {
  const { db, writes } = await preparePathStage3(page, { populated: false });
  db.UserExerciseProgress = [];
  // Accelerate only the one-second interval. The real timer must still
  // decrement all 240 ticks and cross the zero boundary once.
  await page.addInitScript(() => {
    const schedule = window.setInterval.bind(window);
    window.setInterval = (callback, delay, ...args) =>
      schedule(callback, delay === 1000 ? 10 : delay, ...args);
  });
  await page.goto('/Exercises');
  const trigger = page.getByRole('button', { name: 'Start breathing practice', exact: true });
  await trigger.click();
  await expect(page.getByTestId('breathing-circle')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('breathing-circle')).toHaveCount(0);
  await trigger.click();
  await page.getByRole('button', { name: /^Start$/i }).click();
  await expect.poll(() => db.UserExerciseProgress.length, { timeout: 15000 }).toBe(1);
  expect(db.UserExerciseProgress[0]).toMatchObject({ exercise_id: 'breathing-box', completed_count: 1, total_time_practiced: 4 });
  expect(db.UserExerciseProgress[0].completion_history).toEqual([{ sequence: 1, completed_at: db.UserExerciseProgress[0].last_completed }]);
  expect(writes.filter(w => w.entity === 'Exercise')).toEqual([]);
  await page.goto('/Progress');
  await expect(page.getByTestId('exercise-count')).toHaveText('1');
  await expect(page.getByTestId('overview-points')).toHaveText('15');
});

test('the last milestone moves the goal, preserves its metric and search works in either list', async ({ page }) => {
  const { db, writes } = await preparePathStage3(page, { populated: false });
  const quantitative_metric = { metric_name: 'Steps', current_value: 5, target_value: 10, unit: 'steps' };
  db.Goal = [{ id: 'steps', title: 'Daily walk', category: 'behavioral', status: 'active', progress: 0,
    milestones: [{ title: 'Walk outside', quantitative_metric, completed: false }] }];
  await page.goto('/Goals');
  await page.getByRole('searchbox').fill('unknown');
  await expect(page.getByText('No matching goals')).toBeVisible();
  await page.getByRole('searchbox').fill('walk');
  await page.getByRole('checkbox', { name: /Walk outside/i }).click();
  await expect.poll(() => db.Goal[0].status).toBe('completed');
  expect(writes.find(w => w.entity === 'Goal')?.data).toMatchObject({ progress: 100, status: 'completed',
    milestones: [{ completed: true, quantitative_metric }] });
  await page.reload();
  await expect(page.getByRole('checkbox', { name: /Walk outside/i })).toBeChecked();
  await page.goto('/Progress');
  await expect(page.getByTestId('goal-count')).toHaveText('1');
  await expect(page.getByTestId('overview-points')).toHaveText('50');
});

test('decision games and word association save at the final action only', async ({ page }) => {
  const { db } = await preparePathStage3(page, { populated: false });
  db.MindGameActivity = [];
  await page.goto('/ExperientialGames');
  for (const slug of ['dbt-stop', 'value-compass', 'word-association']) {
    const before = db.MindGameActivity.length;
    await page.getByTestId('mindgame-card-' + slug).last().click();
    const dialog = page.getByTestId('mindgame-modal-' + slug);
    if (slug === 'word-association') {
      for (let i = 0; i < 5; i++) {
        await dialog.getByRole('textbox').fill('sample ' + i);
        expect(db.MindGameActivity).toHaveLength(before);
        await dialog.getByRole('textbox').press('Enter');
      }
    } else {
      if (slug === 'value-compass') await dialog.locator('.grid button').first().click();
      expect(db.MindGameActivity).toHaveLength(before);
      await dialog.locator('.space-y-2 button').first().click();
      await dialog.locator('.space-y-2 button').last().click();
    }
    await expect.poll(() => db.MindGameActivity.length).toBe(before + 1);
    expect(db.MindGameActivity[before]).toMatchObject({ game_slug: slug, completed: true });
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
  }
  await page.goto('/Progress');
  await expect(page.getByTestId('games-count')).toHaveText('3');
  await expect(page.getByTestId('overview-points')).toHaveText('45');
});

test('memory match credits exactly one round after all eight pairs', async ({ page }) => {
  const { db } = await preparePathStage3(page, { populated: false });
  db.MindGameActivity = [];
  // Deterministic deck for this test only, with identical symbols eight positions apart.
  await page.addInitScript(() => { Math.random = () => 0.5; });
  await page.goto('/ExperientialGames');
  await page.getByTestId('mindgame-card-memory-match').last().click();
  const cards = page.getByTestId('mindgame-modal-memory-match').locator('button[aria-pressed]');
  await expect(cards).toHaveCount(16);
  for (let i = 0; i < 8; i++) {
    await cards.nth(i).click();
    expect(db.MindGameActivity).toHaveLength(0);
    await cards.nth(i + 8).click();
  }
  await expect(cards).toHaveCount(0);
  await expect.poll(() => db.MindGameActivity.length).toBe(1);
  expect(db.MindGameActivity[0]).toMatchObject({ completed: true, game_slug: 'memory-match' });
});

test('Home and Progress agree beyond preview limits, including existing 100 percent active goals', async ({ page }) => {
  const { db, writes } = await preparePathStage3(page, { populated: false });
  const now = new Date().toISOString();
  db.ThoughtJournal = Array.from({ length: 34 }, (_, index) => ({ id: 'j' + index, created_date: now }));
  db.Goal = Array.from({ length: 6 }, (_, i) => ({ id: 'g' + i, title: 'Goal ' + i,
    status: 'active', progress: i === 0 ? 100 : 30, updated_date: now }));
  db.Goal.push({ id: 'paused', status: 'paused', progress: 10 });
  await page.goto('/Home');
  await expect(page.getByTestId('home-journal-count')).toHaveText('34');
  await expect(page.getByTestId('home-active-goals')).toHaveText('5');
  await expect(page.getByTestId('home-completed-goals')).toHaveText('1');
  await expect(page.getByTestId('home-streak')).toHaveText('1');
  await expect(page.getByTestId('home-badges')).toHaveText('3');
  await page.goto('/Progress');
  await expect(page.getByTestId('journal-count')).toHaveText('34');
  await expect(page.getByTestId('goal-count')).toHaveText('1');
  await expect(page.getByTestId('overview-streak')).toHaveText('1');
  await expect(page.getByTestId('overview-badges')).toHaveText('3');
  await expect(page.getByTestId('overview-points')).toHaveText('730');
  expect(writes.filter(w => ['Goal', 'UserPoints', 'UserStreak', 'ThoughtJournal'].includes(w.entity))).toEqual([]);
});

test('a failed activity read offers retry instead of reporting an empty history', async ({ page }) => {
  const { db } = await preparePathStage3(page, { populated: false });
  db.MindGameActivity = [{ id: 'q', completed: true, game_id: 'quick_win' }];
  let offline = true;
  await page.route('**/entities/MindGameActivity**', async route => {
    if (offline) return route.fulfill({ status: 503, json: { message: 'Unavailable' } });
    return route.fallback();
  });
  await page.goto('/Progress');
  await expect(page.getByRole('button', { name: /Try again/i })).toBeVisible({ timeout: 15000 });
  await expect(page.getByTestId('overview-points')).toHaveCount(0);
  offline = false;
  await page.getByRole('button', { name: /Try again/i }).click();
  await expect(page.getByTestId('overview-points')).toHaveText('15');
});
