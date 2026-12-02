import { test, expect, type Page } from '@playwright/test';
import { prepareJournalStage4, journalCopy, advanceJournalToSave, closeJournalDialog } from '../helpers/journalStage4';
import { getRuntimeRecoveryCopy } from '../../src/lib/runtimeRecoveryCopy.js';

test.setTimeout(120_000);
const copy = journalCopy('en');
const recovery = getRuntimeRecoveryCopy('en');

async function openEdit(page: Page) {
  const card = page.locator('[data-entry-id="journal-qa"]');
  await expect(card).toBeVisible();
  const label = copy.common.edit_aria.replace('{{item}}', copy.cards.entry_item);
  if (page.viewportSize()!.width < 768) {
    await card.getByRole('button', { name: 'More actions', exact: true }).click();
    await page.getByRole('menuitem', { name: label, exact: true }).click();
  } else await card.getByRole('button', { name: label, exact: true }).click();
  return advanceJournalToSave(page, 'en', 'SYNTHETIC local edit');
}
test('R2-JOURNAL-01 preserves another window’s untouched field', async ({ page }) => {
  const state = await prepareJournalStage4(page, { language: 'en' });
  await page.goto('/Journal?entry=journal-qa');
  const dialog = await openEdit(page);
  const record = state.db.ThoughtJournal.find(row => row.id === 'journal-qa');
  record.tags = ['SYNTHETIC remote tag'];
  await dialog.getByRole('button', { name: copy.form.save_entry, exact: true }).click();
  await expect(dialog.getByRole('heading', { name: copy.form.saved_title, exact: true })).toBeVisible();
  const write = state.writes.find(write => write.entity === 'ThoughtJournal' && write.id === 'journal-qa');
  expect(write).toBeTruthy();
  expect(write.data).not.toHaveProperty('tags');
  expect(record.tags).toEqual(['SYNTHETIC remote tag']);
  expect(record.situation).toContain('SYNTHETIC local edit');
  await closeJournalDialog(page);
  await expect(page.locator('[data-entry-id="journal-qa"]')).toContainText('SYNTHETIC remote tag');
});
test('R2-JOURNAL-02 blocks and explicitly resolves a committed conflicting edit', async ({ page }) => {
  const state = await prepareJournalStage4(page, { language: 'en' });
  await page.goto('/Journal?entry=journal-qa');
  const dialog = await openEdit(page);
  const record = state.db.ThoughtJournal.find(row => row.id === 'journal-qa');
  record.situation = '<p>SYNTHETIC other window</p>';
  record.tags = ['SYNTHETIC remote tag'];
  await dialog.getByRole('button', { name: copy.form.save_entry, exact: true }).click();
  await expect(dialog.getByText(recovery.editConflict, { exact: true })).toBeVisible();
  expect(state.writes.filter(w => w.entity === 'ThoughtJournal')).toHaveLength(0);
  await dialog.getByRole('button', { name: recovery.resolveEditConflict, exact: true }).click();
  await dialog.getByRole('button', { name: copy.form.save_entry, exact: true }).click();
  await expect(dialog.getByRole('heading', { name: copy.form.saved_title, exact: true })).toBeVisible();
  expect(record.situation).toContain('SYNTHETIC other window');
  expect(record.balanced_thought).toContain('SYNTHETIC local edit');
  expect(record.tags).toEqual(['SYNTHETIC remote tag']);
});
test('R2-JOURNAL-03 refreshes after a metadata-only invalidation from a second window', async ({ page, context }) => {
  const state = await prepareJournalStage4(page, { language: 'en' });
  await page.goto('/Journal?entry=journal-qa');
  const card = page.locator('[data-entry-id="journal-qa"]');
  await expect(card).toBeVisible();
  const other = await context.newPage();
  try {
    await prepareJournalStage4(other, { language: 'en' });
    await other.goto('/Journal?entry=journal-qa');
    await expect(other.getByTestId('journal-page')).toBeVisible();
    state.db.ThoughtJournal.find(row => row.id === 'journal-qa').tags = ['SYNTHETIC cross-tab tag'];
    await other.evaluate(() => {
      const channel = new BroadcastChannel('app-sync');
      channel.postMessage({ type: 'INVALIDATE', queryKeys: [['thoughtJournals']], timestamp: Date.now() });
      channel.close();
    });
    await expect(card).toContainText('SYNTHETIC cross-tab tag');
  } finally { await other.close(); }
});
