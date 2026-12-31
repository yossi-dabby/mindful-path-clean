import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { saveJournalEntry } from '../../src/lib/journalWrite';
import { saveJournalEdit } from '../../src/lib/journalConcurrentEdit';

const schema = JSON.parse(readFileSync('base44/entities/ThoughtJournal.jsonc', 'utf8'));
const ownerId = 'synthetic-owner';
const normalize = row => ({ situation: row.situation, linked_goal_id: row.linked_goal_id || null });

it('declares the optional goal reference on the journal and keeps owner checks', () => {
  expect(schema.properties.linked_goal_id?.type).toBe('string');
  expect(schema.required).not.toContain('linked_goal_id');
  for (const action of ['read', 'create', 'update', 'delete']) {
    expect(schema.rls[action].$and).toContainEqual({ created_by_id: '{{user.id}}' });
  }
});

it.each([null, 'goal-one'])('retains a goal link across schema-limited writes starting with %s', async initial => {
  // This double discards undeclared fields just as the reported save did.
  const declared = data => Object.fromEntries(Object.entries(data).filter(([key]) => Object.hasOwn(schema.properties, key)));
  let stored;
  const entity = {
    create: async data => (stored = { id: 'note', created_by_id: ownerId, ...declared(data) }),
    filter: async ({ id, created_by_id }) => id === stored.id && created_by_id === stored.created_by_id ? [stored] : [],
    update: async (id, patch) => {
      expect(id).toBe(stored.id);
      stored = { ...stored, ...declared(patch) };
      return stored;
    },
  };
  const data = { situation: 'Synthetic journal', linked_goal_id: initial };
  const operation = { requestId: 'fixture', state: 'new' };
  await saveJournalEntry(entity, { ownerId, operation, data, persist() {} });
  expect(normalize(stored)).toEqual(data);
  const change = (user, fields) => saveJournalEdit(entity, {
    id: 'note', ownerId: user, baseline: normalize(stored), data: { ...normalize(stored), ...fields }, normalize,
  });
  await change(ownerId, { linked_goal_id: 'goal-two' });
  expect(stored.linked_goal_id).toBe('goal-two');
  await change(ownerId, { situation: 'Edited note' });
  expect(stored.linked_goal_id).toBe('goal-two');
  await expect(change('other-user', { linked_goal_id: null })).rejects.toMatchObject({ code: 'JOURNAL_EDIT_MISSING' });
  expect(stored.linked_goal_id).toBe('goal-two');
  await change(ownerId, { linked_goal_id: null });
  expect(normalize(stored)).toEqual({ situation: 'Edited note', linked_goal_id: null });
});
