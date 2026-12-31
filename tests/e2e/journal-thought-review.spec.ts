import { test, expect } from '@playwright/test';
import { prepareJournalStage4, journalCopy, assertPathWidth } from '../helpers/journalStage4';

test('review a practice and reopen the edited Hebrew record without inventing an intensity', async ({ page }) => {
  test.setTimeout(125000);
  const state = await prepareJournalStage4(page, { language: 'he', populated: false });
  const copy = journalCopy('he');
  const task = { task: 'תרגול נשימה', duration_minutes: 3, success_criteria: 'להשלים שלוש דקות', user_committed: true };
  await page.route('**/functions/extractThoughtWorkData', route => route.fulfill({ json: { success: true, data: {
    situation: 'ביום ראשון Alex לא ענה', automatic_thoughts: 'חשבתי שהוא כועס', emotions: ['anxious', 'עצב'],
    emotion_ratings: { anxiety: 6 }, balanced_thought: 'אולי הוא עסוק', homework: [task]
  } } }));
  await page.goto('/Journal');
  await page.getByTestId('journal-with-cora').click();
  await expect(page).toHaveURL(/Chat\?intent=thought_work/);
  await page.evaluate(async () => {
    const fixture = await import('/tests/fixtures/chat-stage2-preview.jsx');
    fixture.renderStage2Fixture('save');
  });
  await page.getByTestId('chat-thought-save').getByRole('button').first().click();
  const review = page.getByTestId('thought-review');
  await expect(review.locator('[name=anxiety]')).toHaveValue('6');
  await review.locator('[name=emotions]').fill('anxious, חרדה, Sad, עצב, פחד, מתח קל ליד Alex');
  const duration = review.locator('[name=duration-0]');
  await expect(duration).toHaveValue('3');
  await expect(review.locator('[name=success-0]')).toHaveValue(task.success_criteria);
  await duration.fill('-1');
  await review.getByTestId('thought-confirm').click();
  expect(state.db.ThoughtJournal).toHaveLength(0);
  const revised = { ...task, duration_minutes: 4, success_criteria: 'הטיימר צלצל אחרי ארבע דקות' };
  await review.locator('[name=situation]').fill('ביום ראשון Alex לא ענה, נערך לפני אישור');
  await duration.fill('4');
  await review.locator('[name=success-0]').fill(revised.success_criteria);
  await review.getByTestId('thought-confirm').click();
  await expect.poll(() => state.db.ThoughtJournal.length).toBe(1);
  await page.goto('/Journal');
  const card = page.getByTestId('journal-entry-card');
  await expect(card).toContainText('חרדה 6 מתוך 10');
  await expect(card).not.toContainText('מתח קל ליד Alex');
  await card.getByRole('button', { name: copy.cards.show_full }).click();
  await expect(card).toContainText('מתח קל ליד Alex');
  await expect(card).toContainText(revised.success_criteria);
  await assertPathWidth(page);
  const more = card.getByRole('button', { name: 'עוד פעולות' });
  if (await more.isVisible()) {
    await more.click();
    await page.getByRole('menuitem', { name: /^עריכת/ }).click();
  } else {
    await card.getByRole('button', { name: /^עריכת/ }).click();
  }
  const form = page.getByTestId('journal-record-form');
  const advance = () => form.getByRole('button', { name: copy.common.continue, exact: true }).click();
  await advance();
  await expect(form).toContainText('חרדה 6 מתוך 10');
  const rating = form.getByRole('button', { name: copy.form.intensity_aria, exact: true });
  await expect(rating).toHaveText(copy.form.unrated);
  for (const option of ['4', copy.form.unrated]) {
    await rating.click();
    await page.getByRole('option', { name: option, exact: true }).click();
    await expect(rating).toHaveText(option);
  }
  await advance();
  await advance();
  await expect(form.getByRole('button', { name: copy.form.outcome_intensity, exact: true })).toHaveText(copy.form.unrated);
  await advance();
  await form.getByRole('button', { name: copy.form.save_entry, exact: true }).click();
  await expect(form.getByRole('heading', { name: copy.form.saved_title, exact: true })).toBeVisible();
  expect(state.db.ThoughtJournal).toHaveLength(1);
  const entry = state.db.ThoughtJournal[0];
  expect(entry.emotions).toHaveLength(4);
  expect(entry.emotion_ratings.anxiety).toBe(6);
  expect(entry.emotion_intensity).toBeUndefined();
  expect(entry.outcome_emotion_intensity).toBeUndefined();
  expect(entry.homework_tasks).toEqual([revised]);
});
