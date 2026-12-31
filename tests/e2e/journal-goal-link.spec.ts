import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { prepareJournalStage4, journalCopy, openJournalTemplate, advanceJournalToSave } from '../helpers/journalStage4';

test('journal goal link survives reload, moves between goals and can be cleared', async ({ page }) => {
  test.setTimeout(180000);
  const language = 'he';
  const copy = journalCopy(language);
  const state = await prepareJournalStage4(page, { language, populated: false });
  const a = { ...state.db.Goal[0], title: 'מטרת בוקר', description: 'תרגול בוקר' };
  const b = { ...a, id: 'qa-evening', title: 'מטרת ערב' };
  state.db.Goal = [a, b];
  const schema = JSON.parse(readFileSync('base44/entities/ThoughtJournal.jsonc', 'utf8'));
  const reads: Record<string, string>[] = [];
  await page.route(/\/entities\/ThoughtJournal(?:[/?]|$)/, async route => {
    const req = route.request();
    if (req.method() === 'GET') {
      const query = JSON.parse(new URL(req.url()).searchParams.get('q') || '{}');
      if (query.linked_goal_id) reads.push(query);
    } else if (['POST', 'PUT', 'PATCH'].includes(req.method())) {
      const fields = Object.entries(req.postDataJSON()).filter(([key]) => Object.hasOwn(schema.properties, key));
      return route.fallback({ postData: JSON.stringify(Object.fromEntries(fields)) });
    }
    return route.fallback();
  });

  const save = async (previous: string, next: string) => {
    const dialog = await advanceJournalToSave(page, language, 'GoalLinkQA');
    const select = dialog.getByRole('button', { name: copy.form.link_goal, exact: true });
    await expect(select).toContainText(previous);
    await select.click();
    await page.getByTestId('bottom-sheet-select-options').getByRole('option', { name: next, exact: true }).click();
    await expect(select).toContainText(next);
    await dialog.getByRole('button', { name: copy.form.save_entry, exact: true }).click();
    await expect(dialog.getByRole('heading', { name: copy.form.saved_title, exact: true })).toBeVisible();
  };
  const edit = async () => {
    await page.goto('/Journal');
    const card = page.getByTestId('journal-entry-card');
    await expect(card).toHaveCount(1);
    const name = copy.common.edit_aria.replace('{{item}}', copy.cards.entry_item);
    if (page.viewportSize()!.width < 768) {
      await card.getByRole('button', { name: 'עוד פעולות', exact: true }).click();
      await page.getByRole('menuitem', { name, exact: true }).click();
    } else await card.getByRole('button', { name, exact: true }).click();
    await expect(page.getByRole('dialog').locator('.ql-editor').first()).toContainText('GoalLinkQA');
  };
  const verifyCards = async (selected: string | null) => {
    await page.goto('/Goals');
    for (const goal of [a, b]) {
      const card = page.locator('[data-ui="card"]').filter({ has: page.getByRole('heading', { name: goal.title, exact: true }) });
      await card.getByRole('button', { name: /הצגה יומן/ }).click();
      await expect(card).toContainText(goal.id === selected ? 'GoalLinkQA' : copy.goal.empty);
      await expect(card).not.toContainText('OtherMemberQA');
      expect(reads.at(-1)).toEqual({ created_by_id: 'test-user-123', linked_goal_id: goal.id });
    }
  };

  await page.goto('/Journal');
  await openJournalTemplate(page, language, copy.templates.default.cbt.name);
  await save(copy.form.no_goal, a.title);
  expect(state.db.ThoughtJournal[0].linked_goal_id).toBe(a.id);
  state.db.ThoughtJournal.push({ ...state.db.ThoughtJournal[0], id: 'other-note', created_by_id: 'other-member', situation: 'OtherMemberQA' });
  await verifyCards(a.id);
  await edit();
  await save(a.title, b.title);
  await verifyCards(b.id);
  await edit();
  await save(b.title, copy.form.no_goal);
  await verifyCards(null);
  expect(state.db.ThoughtJournal[0].linked_goal_id).toBeNull();
  expect(state.db.ThoughtJournal[1].linked_goal_id).toBe(a.id);
  expect(state.writes.filter(write => write.entity === 'ThoughtJournal')).toHaveLength(3);
});
