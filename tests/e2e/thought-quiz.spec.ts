import { expect, test, type Page } from '@playwright/test';
import { mockApi } from '../helpers/ui';

async function openQuiz(page: Page, language: string, fail = false) {
  const writes: Record<string, unknown>[] = [];
  await page.addInitScript((lng) => {
    localStorage.setItem('language', lng);
    localStorage.setItem('i18nextLng', lng);
    (window as any).__TEST_APP_ID__ = 'test-app-id';
    (window as any).__DISABLE_ANALYTICS__ = true;
  }, language);
  await mockApi(page);
  await page.route('**/entities/MindGameActivity**', async route => {
    if (route.request().method() !== 'POST') return route.fallback();
    const body = route.request().postDataJSON();
    writes.push(body);
    await route.fulfill(fail ? { status: 500, json: { message: 'Not saved' } } : { json: { ...body, id: 'quiz-result' } });
  });
  await page.goto('/ExperientialGames', { waitUntil: 'domcontentloaded' });
  const opener = page.getByTestId('mindgame-card-thought-quiz').last();
  await opener.click({ timeout: 20000 });
  const dialog = page.getByTestId('mindgame-modal-thought-quiz');
  await expect(dialog).toBeVisible();
  return { writes, dialog, opener };
}

test('a complete RTL round saves once, keeps feedback, and can restart', async ({ page }) => {
  const { writes, dialog } = await openQuiz(page, 'he');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await dialog.getByRole('button', { name: 'מתקדמים', exact: true }).click();
  const prompts = new Set<string>();
  const options = dialog.getByTestId('quiz-option');
  const answers = ['מסנן נפשי', 'קריאת מחשבות + קטסטרופיזציה', 'ניבוי העתיד + תיוג',
    'ייחוס אישי + הגדלה + קריאת מחשבות', 'הסקה רגשית'];
  for (let i = 0; i < 5; i++) {
    await expect(dialog).toContainText('שאלה ' + (i + 1) + ' מתוך 5');
    const prompt = await dialog.getByTestId('quiz-prompt').innerText();
    prompts.add(prompt);
    const match = ['משוב', 'גבולות', 'קידום', 'עמית', 'החלטה'].findIndex(word => prompt.includes(word));
    expect(match).toBeGreaterThanOrEqual(0);
    const answer = dialog.getByRole('button', { name: answers[match], exact: true });
    await expect(options).toHaveCount(4);
    await answer.click();
    await expect(dialog.getByTestId('quiz-feedback')).toContainText('זיהיתם נכון');
    await expect(answer).toBeDisabled();
    await expect(answer).toHaveAttribute('aria-pressed', 'true');
    await expect(dialog.getByRole('button', { name: 'מתחילים', exact: true })).toBeDisabled();
    if (i < 4) expect(writes).toHaveLength(0);
    await dialog.getByRole('button', { name: i === 4 ? 'לתוצאות' : 'שאלה הבאה', exact: true }).click();
  }
  expect(prompts.size).toBe(5);
  await expect(dialog.getByTestId('quiz-save')).toHaveText('התוצאה נשמרה');
  await expect(dialog).toContainText('תשובות נכונות · 5 מתוך 5');
  expect(writes).toHaveLength(1);
  expect(writes[0]).toMatchObject({
    game_id: 'thought_quiz', game_slug: 'thought-quiz', game_title: 'חידון מחשבות',
    category: 'CBT', skill_focus: 'cognitive_restructuring', completed: true, difficulty_level: 'advanced',
    success_rate: 100, attempts: 5, duration_seconds: expect.any(Number),
  });
  expect(writes[0]).not.toHaveProperty('rating');
  await dialog.getByRole('button', { name: 'לסבב נוסף' }).click();
  await expect(dialog).toContainText('שאלה 1 מתוך 5');
  await expect(dialog.getByRole('button', { name: 'מתחילים', exact: true })).toBeEnabled();
  await options.first().click();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  expect(writes).toHaveLength(1);
});

test('leaving an incomplete quiz does not record a completion or a partial score', async ({ page }) => {
  const { dialog, writes, opener } = await openQuiz(page, 'en');
  const options = dialog.getByTestId('quiz-option');
  await options.first().click();
  await dialog.getByRole('button', { name: 'Next Question' }).click();
  await options.last().click();
  await expect(dialog.getByTestId('quiz-feedback')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(opener).toBeFocused();
  expect(writes).toHaveLength(0);
});

test('a failed write leaves a visible, honest result and does not auto-submit twice', async ({ page }) => {
  const { dialog, writes } = await openQuiz(page, 'en', true);
  for (let i = 0; i < 5; i++) {
    await dialog.getByTestId('quiz-option').first().click();
    await dialog.getByRole('button', { name: i === 4 ? 'View results' : 'Next Question' }).click();
  }
  await expect(dialog.getByTestId('quiz-save')).toContainText('couldn’t confirm');
  await expect(dialog).toContainText('of 5 correct');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  expect(writes).toHaveLength(1);
});
