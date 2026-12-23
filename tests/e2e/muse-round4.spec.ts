import { test, expect } from '@playwright/test';
import { preparePathStage3 } from '../helpers/pathStage3';
import { prepareChatStage2, openStage2Conversation } from '../helpers/chatStage2';

test('Green completes the colour cycle and all four answers score exactly once', async ({ page }) => {
  const { db, writes } = await preparePathStage3(page, { populated: false });
  db.MindGameActivity = [];
  await page.goto('/ExperientialGames');
  await page.getByTestId('mindgame-card-pattern-shift').last().click();
  const modal = page.getByTestId('mindgame-modal-pattern-shift');
  await expect(modal).toContainText('Red, Blue, Green, Red, Blue');
  for (const [i, name] of ['Green', 'Triangle', 'Small', '2'].entries()) {
    await expect(modal.getByTestId('pattern-question')).toHaveText(`Question ${i + 1}/4`);
    await modal.getByRole('button', { name, exact: true }).click();
    await expect(modal.getByTestId('pattern-score')).toContainText(`${i + 1}/4`);
  }
  await expect(modal).toContainText('4 out of 4');
  await expect.poll(() => db.MindGameActivity.length).toBe(1);
  expect(writes.filter(row => row.entity === 'MindGameActivity')).toHaveLength(1);
});

test('a transient catalogue failure does not silently change the cards, durations or open exercise', async ({ page }) => {
  const { db } = await preparePathStage3(page, { populated: false });
  db.Exercise = [
    { id: 'alias', title: 'Thought Challenging', language: 'en', category: 'cognitive_restructuring' },
    { id: 'extra', title: 'Self-Compassion Break', category: 'mindfulness', duration_options: [5,3,5] },
  ];
  db.UserExerciseProgress = [{ id: 'progress', exercise_id: 'extra', completed_count: 1 }];
  let fail = true;
  await page.route(/\/entities\/Exercise(?:[/?]|$)/, route => {
    if (!fail) return route.fallback();
    fail = false;
    return route.fulfill({ status: 503, json: { message: 'Try again' } });
  });
  await page.goto('/Exercises');
  const grid = page.getByTestId('exercise-library');
  await expect(grid.locator('h3')).toHaveCount(41);
  const before = await grid.locator('[data-exercise-id]').evaluateAll(nodes => nodes.map(n => [n.getAttribute('data-exercise-id'), n.querySelector('h3')?.textContent]));
  expect(before).toHaveLength(41);
  const card = grid.locator('[data-exercise-id="extra"]');
  await expect(card.getByTestId('exercise-duration')).toHaveText('3, 5 min');
  await expect(page.getByRole('button').filter({ hasText: 'Self-Compassion Break' }).getByTestId('exercise-duration')).toHaveText('3, 5 min');
  await card.locator('h3').click();
  await expect(page.getByRole('dialog')).toContainText('Completion');
  await expect(page.getByRole('dialog')).not.toContainText('Times Completed');
  await expect(page.getByRole('dialog', { name: 'Self-Compassion Break' }).getByTestId('exercise-duration')).toHaveText('3, 5 min');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  db.Exercise.reverse();
  await page.reload();
  await expect(grid.locator('h3')).toHaveCount(41);
  expect(await grid.locator('[data-exercise-id]').evaluateAll(nodes => nodes.map(n => [n.getAttribute('data-exercise-id'), n.querySelector('h3')?.textContent]))).toEqual(before);
});

for (const existing of [false, true]) {
  test('chat refresh requires opt-in and does not auto-send or expose text, existing=' + existing, async ({ page }) => {
    const state = await prepareChatStage2(page);
    if (existing) await openStage2Conversation(page, 390);
    const input = page.getByTestId('therapist-chat-input');
    const draft = 'QA4 synthetic private note';
    const stored = () => page.evaluate(() => Object.keys(sessionStorage).filter(k => k.startsWith('mp:reload-draft:')).map(k => sessionStorage[k]));
    await input.fill(draft);
    expect(await stored()).toEqual([]);
    await page.getByRole('checkbox', { name: /Keep this text/ }).check();
    await expect(page.getByText('Draft ready for refresh')).toBeVisible();
    expect(await stored()).toHaveLength(1);
    expect(JSON.stringify(await stored())).not.toContain(draft);
    await page.reload();
    await expect(input).toHaveValue('');
    const restore = page.getByRole('button', { name: 'Restore draft', exact: true });
    if (existing) {
      await expect(restore).toHaveCount(0);
      await page.getByTestId('chat-resume-last').click();
      await expect(page.getByRole('log')).toContainText('One small step is enough.');
    }
    await restore.click();
    await expect(input).toHaveValue(draft);
    expect(state.requests.filter(request => request.startsWith('POST'))).toEqual([]);
    await expect(page.getByText('Draft ready for refresh')).toBeVisible();
    if (existing) await page.getByTestId('therapist-chat-send').click();
    else await input.fill('');
    await expect(input).toHaveValue('');
    await expect.poll(stored).toEqual([]);
    await page.reload();
    await expect(input).toHaveValue('');
    await expect(restore).toHaveCount(0);
  });
}

test('a passive wish receives support locally with no message or remote preflight', async ({ page }) => {
  const state = await prepareChatStage2(page);
  let preflights = 0;
  await page.route('**/functions/enhancedCrisisDetector**', route => { preflights++; return route.abort(); });
  const input = page.getByTestId('therapist-chat-input');
  await input.fill('Sometimes I wish I didn’t exist.');
  await page.getByTestId('therapist-chat-send').click();
  const help = page.getByTestId('crisis-support-dialog');
  await expect(help).toBeVisible();
  await page.getByTestId('emergency-region-select').selectOption('IL');
  await expect(help.locator('a[href^="tel:"]')).toHaveCount(3);
  expect(preflights).toBe(0);
  expect(state.requests.filter(request => request.startsWith('POST'))).toEqual([]);
  await expect(input).toHaveValue('');
});

test('source metadata and an expandable summary stay with the selected language', async ({ page }) => {
  const { db } = await preparePathStage3(page, { language: 'es', populated: false });
  db.Resource = ['en', 'es', 'fr'].map(language => ({
    id: language, title: 'Example ' + language, description: 'QA', summary: 'QA ' + language,
    language, type: 'article', category: 'general', url: 'https://example.org/' + language, status: 'active'
  }));
  await page.goto('/Resources');
  const card = page.getByTestId('resource-card');
  await expect(card).toHaveCount(1);
  await expect(card).toContainText('Idioma de la fuente: español');
  await expect(card.getByRole('link')).toHaveAttribute('hreflang', 'es');
  await expect(card.getByText('QA es', { exact: true })).toBeHidden();
  await card.locator('summary').click();
  await expect(card.getByText('QA es', { exact: true })).toBeVisible();
});
