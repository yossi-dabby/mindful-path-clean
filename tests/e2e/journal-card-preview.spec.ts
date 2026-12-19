import { test, expect } from '@playwright/test';
import { prepareJournalStage4, journalCopy } from '../helpers/journalStage4';

for (const language of ['en', 'he']) {
  test(`journal previews separate blocks and hide only empty thoughts (${language})`, async ({ page }) => {
    test.setTimeout(60000);
    const { db, writes } = await prepareJournalStage4(page, { language });
    const { cards } = journalCopy(language);
    const question = language === 'he' ? 'מתי?' : 'When?';
    const answer = language === 'he' ? 'השבוע' : 'This week';
    const practice = db.ThoughtJournal.find(row => row.id === 'journal-partial');
    practice.situation = `<p>${question}</p><p>${answer}</p>`;
    const blank = db.ThoughtJournal.find(row => row.id === 'journal-custom');
    blank.automatic_thoughts = '<p>&nbsp;<br></p>';
    const regular = db.ThoughtJournal.find(row => row.id === 'journal-qa');
    regular.ai_summary = '';
    regular.situation = '<p>Read<strong>ing</strong><br>list</p><ul><li>A &amp; B</li><li>C</li></ul>';

    await page.goto('/Journal');
    const card = (id: string) => page.locator(`[data-entry-id="${id}"]`);
    const preview = card(practice.id);
    await expect(preview).toBeVisible({ timeout: 20000 });
    await expect(preview.getByText(`${question} ${answer}`, { exact: true })).toBeVisible();
    await expect(card(regular.id).getByText('Reading list A & B C', { exact: true })).toBeVisible();

    for (const row of [practice, blank, regular]) {
      const entry = card(row.id);
      await entry.getByRole('button', { name: cards.show_full, exact: true }).click();
      await expect(entry.getByRole('button', { name: cards.show_less, exact: true })).toHaveAttribute('aria-expanded', 'true');
      const heading = entry.getByRole('heading', { name: cards.automatic_thoughts, exact: true });
      if (row === regular) {
        await expect(heading).toBeVisible();
        await expect(entry.locator('em').filter({ hasText: 'QA automatic thought' })).toBeVisible();
      } else {
        await expect(heading).toHaveCount(0);
      }
    }
    await expect(preview.locator('.journal-rich-content p')).toHaveText([question, answer]);
    await preview.getByRole('button', { name: cards.show_less, exact: true }).click();
    await expect(preview.getByText(`${question} ${answer}`, { exact: true })).toBeVisible();
    expect(writes.filter(write => write.entity === 'ThoughtJournal')).toEqual([]);
  });
}
