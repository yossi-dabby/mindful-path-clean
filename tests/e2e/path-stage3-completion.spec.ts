import { test, expect } from '@playwright/test';
import { preparePathStage3, assertPathWidth } from '../helpers/pathStage3';

for (const language of ['en', 'he']) {
  test(`Stage 3 final starter day keeps its completion summary ${language}`, async ({ page }, info) => {
    test.setTimeout(60000);
    await page.setViewportSize({ width: language === 'he' ? 768 : 360, height: language === 'he' ? 1024 : 640 });
    const state = await preparePathStage3(page, { language, theme: 'dark' });
    Object.assign(state.db.StarterPath[0], {
      current_day: 7,
      day_exercises: Object.fromEntries([1, 2, 3, 4, 5, 6].map(day => [day, 'QA saved'])),
    });
    await page.goto('/StarterPath');
    const begin = page.getByTestId('starter-path-begin');
    await expect(begin).toBeVisible({ timeout: 20000 });
    await begin.click();
    await page.getByRole('textbox').fill('QA final day reflection only');
    await page.getByRole('button', { name: language === 'he' ? 'השלימו יום 7' : 'Complete Day 7', exact: true }).click();
    const summary = page.getByTestId('starter-path-completion');
    await expect(summary.getByRole('heading', { name: language === 'he' ? 'יום 7 הושלם!' : 'Day 7 Complete!', exact: true })).toBeFocused();
    await expect(summary.getByText(language === 'he' ? 'השלמתם את מסלול 7 הימים! המשיכו עם התרגול היומי שלכם.' : "You've completed the 7-Day Starter Path! Continue with your daily practice.", { exact: true })).toBeVisible();
    expect(state.db.StarterPath[0]).toMatchObject({ current_day: 7, completed: true, day_exercises: { 7: 'QA final day reflection only' } });
    await assertPathWidth(page);
    await page.screenshot({ path: info.outputPath('starter-all-complete.png') });
    const finalText = await summary.getByTestId('starter-takeaway').innerText();
    await page.reload();
    await expect(summary.getByTestId('starter-takeaway')).toHaveText(finalText);
    await expect(summary.getByTestId('starter-takeaway-history')).toHaveCount(0);
    expect(state.writes.filter(write => write.entity === 'StarterPath')).toHaveLength(1);
    await summary.getByRole('button', { name: language === 'he' ? 'חזרה לדף הבית' : 'Return Home', exact: true }).click();
    await expect(page).toHaveURL(/\/Home$/);
  });
}

for (const language of ['en', 'he']) {
  test('day one shows a readable takeaway instead of provider JSON in ' + language, async ({ page }) => {
    const { db, writes } = await preparePathStage3(page, { language });
    db.StarterPath[0].created_by = 'test@example.com';
    db.UserExerciseProgress = [{ id: 'previous', completed_count: 2 }];
    let requests = 0;
    await page.route('**/integration-endpoints/Core/InvokeLLM**', async route => {
      if (!route.request().postDataJSON().prompt.includes('takeaway')) return route.fallback();
      requests++;
      return route.fulfill({ json: JSON.stringify({ type: 'function', arguments: { text: 'hidden sample' } }) });
    });
    const he = language === 'he';
    await page.goto('/StarterPath');
    await page.getByTestId('starter-path-begin').click();
    await page.locator('textarea').fill('QA sample reflection');
    await page.getByRole('button', { name: he ? 'השלימו יום 1' : 'Complete Day 1', exact: true }).click();
    const summary = page.getByTestId('starter-path-completion');
    await expect(summary).toContainText(he ? 'התובנה של היום' : "Today's Takeaway");
    await expect(summary).toContainText(he ? 'במהלך היום נסו לתת שם לרגש' : 'Name one feeling you noticed today');
    await expect(summary).not.toContainText(/function|hidden sample|[{}]/);
    expect(requests).toBe(1);
    expect(db.StarterPath[0]).toMatchObject({ current_day: 2, day_exercises: { 1: 'QA sample reflection' } });
    expect(writes.filter(write => write.entity === 'StarterPath')).toHaveLength(1);
    await expect(page.getByRole('dialog')).toHaveCount(0);
    const text = await summary.getByTestId('starter-takeaway').innerText();
    expect(db.StarterPath[0].day_exercises.takeaways).toEqual({ 1: { locale: language, text } });
    expect(JSON.stringify(writes)).not.toContain('hidden sample');
    await page.reload();
    await expect(summary.getByTestId('starter-takeaway')).toHaveText(text);
    await expect(page.getByTestId('starter-path-begin')).toHaveCount(0);
    const manage = summary.getByTestId('starter-manage');
    await manage.locator('summary').click();
    for (const action of [0, 1]) {
      await manage.getByRole('button').nth(action).click();
      await page.getByTestId('cancel-action').click();
      await expect(summary.getByTestId('starter-takeaway')).toHaveText(text);
    }
    await expect(page.getByRole('dialog')).toHaveCount(0);
    expect(requests).toBe(1);
    expect(writes.filter(write => write.entity === 'StarterPath')).toHaveLength(1);
  });
}

test('a fresh session recovers the exact takeaway, preserves earlier days and clears them on restart', async ({ page, browser }) => {
  test.setTimeout(90000);
  const { db } = await preparePathStage3(page, { language: 'he' });
  db.StarterPath[0].created_by = 'test@example.com';
  db.UserExerciseProgress = [{ id: 'previous', completed_count: 2 }];
  const original = 'לפני השיחה הבאה נסו לזהות את המחשבה הראשונה שעלתה בכם.';
  await page.route('**/integration-endpoints/Core/InvokeLLM**', route =>
    route.request().postDataJSON().prompt.includes('takeaway') ? route.fulfill({ json: original }) : route.fallback());
  await page.goto('/StarterPath');
  await page.getByTestId('starter-path-begin').click();
  await page.locator('textarea').fill('QA day one');
  await page.getByRole('button', { name: 'השלימו יום 1', exact: true }).click();
  await expect(page.getByTestId('starter-takeaway')).toHaveText(original);

  // A separate browser context receives only the saved record, with a different UI language.
  const next = await browser.newPage();
  try {
    const state = await preparePathStage3(next);
    state.db.StarterPath = JSON.parse(JSON.stringify(db.StarterPath));
    state.db.UserExerciseProgress = [{ id: 'previous', completed_count: 2 }];
    const prompts: string[] = [];
    await next.route('**/integration-endpoints/Core/InvokeLLM**', route => {
      prompts.push(route.request().postDataJSON().prompt);
      return route.fallback();
    });
    await next.goto(page.url());
    await expect(next.getByTestId('starter-takeaway')).toHaveText(original);
    await expect(next.getByTestId('starter-takeaway')).toHaveAttribute('lang', 'he');
    await expect(next.getByTestId('starter-takeaway')).toHaveCSS('direction', 'rtl');
    expect(prompts).toHaveLength(0);
    expect(state.writes.filter(write => write.entity === 'StarterPath')).toHaveLength(0);

    state.db.StarterPath[0].last_completed_date = '2025-01-01';
    await next.reload();
    await expect(next.getByTestId('starter-path-begin')).toBeVisible();
    const history = next.getByTestId('starter-takeaway-history');
    await history.locator('summary').click();
    await expect(history.getByText(original)).toBeVisible();
    await expect(history).not.toContainText('QA day one');
    await next.getByTestId('starter-path-begin').click();
    await next.locator('textarea').fill('QA day two');
    await next.getByRole('button', { name: 'Complete Day 2', exact: true }).click();
    await expect(next.getByTestId('starter-takeaway')).toHaveText('QA sample content');
    expect(state.db.StarterPath[0].day_exercises).toEqual({
      1: 'QA day one', 2: 'QA day two',
      takeaways: { 1: { locale: 'he', text: original }, 2: { locale: 'en', text: 'QA sample content' } }
    });
    expect(prompts.filter(prompt => prompt.includes('takeaway'))).toHaveLength(1);
    expect(prompts.join(' ')).not.toContain(original);
    await next.reload();
    await history.locator('summary').click();
    await expect(history.getByText(original)).toBeVisible();
    await expect(next.getByTestId('starter-takeaway')).toHaveText('QA sample content');
    state.db.StarterPath[0].last_completed_date = '2025-01-02';
    await next.reload();
    await expect(history.locator('li')).toHaveCount(2);
    await next.getByRole('button', { name: 'Start again', exact: true }).click();
    await expect(next.getByRole('alertdialog')).toContainText('Saved takeaways');
    await next.getByTestId('confirm-action').click();
    await expect.poll(() => state.db.StarterPath[0].day_exercises).toEqual({});
    await next.reload();
    await expect(next.getByTestId('starter-path-begin')).toBeVisible();
    await expect(history).toHaveCount(0);
    await expect(next.locator('body')).not.toContainText(original);
  } finally {
    await next.close();
  }
});

test('a path returned for a different owner never exposes the saved takeaway', async ({ page }) => {
  const { db, writes } = await preparePathStage3(page);
  Object.assign(db.StarterPath[0], {
    created_by: 'another@example.com', current_day: 7, completed: true,
    day_exercises: { 7: 'private answer', takeaways: { 7: { locale: 'en', text: 'Private takeaway.' } } }
  });
  await page.goto('/StarterPath');
  await expect(page.getByTestId('starter-path-load-error')).toBeVisible();
  await expect(page.locator('body')).not.toContainText('Private takeaway.');
  expect(writes.filter(write => write.entity === 'StarterPath')).toHaveLength(0);
});

test('a missing takeaway acknowledgement keeps the answer complete and warns without retrying', async ({ page }) => {
  const { db } = await preparePathStage3(page);
  db.UserExerciseProgress = [{ id: 'previous', completed_count: 2 }];
  let saves = 0;
  await page.route('**/entities/StarterPath/starter-qa**', route => {
    if (route.request().method() === 'GET') return route.fallback();
    saves++;
    const updates = route.request().postDataJSON();
    delete updates.day_exercises.takeaways;
    Object.assign(db.StarterPath[0], updates);
    return route.fulfill({ json: db.StarterPath[0] });
  });
  await page.goto('/StarterPath');
  await page.getByTestId('starter-path-begin').click();
  await page.locator('textarea').fill('QA sample answer');
  await page.getByRole('button', { name: 'Complete Day 1', exact: true }).click();
  const summary = page.getByTestId('starter-path-completion');
  await expect(summary.getByRole('alert')).toContainText('could not confirm');
  await expect(summary.getByTestId('starter-takeaway')).toHaveText('QA sample content');
  await page.reload();
  await expect(summary).toBeVisible();
  await expect(summary.getByTestId('starter-takeaway')).toHaveCount(0);
  await expect(page.getByTestId('starter-path-begin')).toHaveCount(0);
  expect(saves).toBe(1);
});
