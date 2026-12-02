import { describe, expect, it, vi } from 'vitest';
import { journalEditPatch, saveJournalEdit, rebaseJournalDraft } from '../../src/lib/journalConcurrentEdit.js';
import { getRuntimeRecoveryCopy } from '../../src/lib/runtimeRecoveryCopy.js';
import { readFileSync } from 'node:fs';

const baseline = { situation: 'original', balanced_thought: 'original', tags: ['original'], custom_fields: { a: 1, b: 2 } };
const row = overrides => ({ id: 'record', created_by: 'synthetic@example.test', ...baseline, ...overrides });
const normalize = record => Object.fromEntries(Object.keys(baseline).map(key => [key, record[key]]));
const setup = (records = [row()]) => {
  const entity = { filter: vi.fn(async () => records), update: vi.fn(async (id, patch) => ({ ...records[0], ...patch, id })) };
  return { entity, save: data => saveJournalEdit(entity, { id: 'record', ownerEmail: 'synthetic@example.test', baseline, data, normalize }) };
};
describe('journal edit reconciliation', () => {
  it('sends only fields changed locally, preserving committed changes in other fields', async () => {
    const { entity, save } = setup([row({ tags: ['remote tag'] })]);
    const result = await save({ ...baseline, situation: 'local edit' });
    expect(entity.filter).toHaveBeenCalledExactlyOnceWith({ id: 'record', created_by: 'synthetic@example.test' });
    expect(entity.update).toHaveBeenCalledExactlyOnceWith('record', { situation: 'local edit' });
    expect(result.tags).toEqual(['remote tag']);
  });
  it('blocks a committed same-field conflict and sends no update', async () => {
    const { entity, save } = setup([row({ situation: 'remote edit' })]);
    await expect(save({ ...baseline, situation: 'local edit', balanced_thought: 'local reflection' })).rejects.toMatchObject({
      code: 'JOURNAL_EDIT_CONFLICT', fields: ['situation'], latest: { situation: 'remote edit' }
    });
    expect(entity.update).not.toHaveBeenCalled();
  });
  it('recognizes an already saved update after a lost acknowledgement', async () => {
    const { entity, save } = setup([row({ situation: 'local edit', tags: ['new tag'] })]);
    const result = await save({ ...baseline, situation: 'local edit' });
    expect(entity.update).not.toHaveBeenCalled();
    expect(result.tags).toEqual(['new tag']);
  });
  it('does not rewrite untouched fields even when they changed remotely', async () => {
    const { entity, save } = setup([row({ situation: 'remote', tags: [], balanced_thought: 'remote' })]);
    await save(baseline);
    expect(entity.update).not.toHaveBeenCalled();
  });
  it.each([
    { name: 'missing', records: [] },
    { name: 'foreign', records: [row({ created_by: 'other@example.test' })] },
    { name: 'wrong ID', records: [row({ id: 'other-record' })] },
  ])('refuses a $name record', async ({ records }) => {
    const { entity, save } = setup(records);
    await expect(save({ ...baseline, situation: 'edit' })).rejects.toMatchObject({ code: 'JOURNAL_EDIT_MISSING' });
    expect(entity.update).not.toHaveBeenCalled();
  });
  it('does not write when the fresh read fails', async () => {
    const { entity, save } = setup();
    entity.filter.mockRejectedValueOnce(new Error('synthetic offline'));
    await expect(save({ ...baseline, situation: 'edit' })).rejects.toThrow('synthetic offline');
    expect(entity.update).not.toHaveBeenCalled();
  });
  it('compares nested objects independently of key order', () => {
    expect(journalEditPatch(baseline, { ...baseline, custom_fields: { b: 2, a: 1 } }, { ...baseline, custom_fields: { a: 3, b: 2 } })).toEqual({});
  });
  it('detects conflicts in arrays without silently merging attachments or tags', () => {
    expect(() => journalEditPatch(baseline, { ...baseline, tags: ['local'] }, { ...baseline, tags: ['remote'] })).toThrow('changed');
  });
  it('explicit resolution preserves independent local edits and takes saved conflicting values', () => {
    const draft = { ...baseline, situation: 'local', balanced_thought: 'local reflection' };
    const latest = { ...baseline, situation: 'remote', tags: ['remote tag'] };
    const next = rebaseJournalDraft({ draft, normalizedDraft: draft, baseline, latest, conflicts: ['situation'] });
    expect(next).toEqual({ ...latest, balanced_thought: 'local reflection' });
    expect(journalEditPatch(latest, next, latest)).toEqual({ balanced_thought: 'local reflection' });
  });
  it('detects a further conflicting edit after resolution', () => {
    const latest = { ...baseline, situation: 'remote' };
    expect(() => journalEditPatch(latest, { ...latest, balanced_thought: 'local' }, { ...latest, balanced_thought: 'new remote' })).toThrow('changed');
  });
  it('wires the original edit baseline into the session-only draft and the confirmed save signal', () => {
    const form = readFileSync('src/components/journal/ThoughtRecordForm.jsx', 'utf8');
    const page = readFileSync('src/pages/Journal.jsx', 'utf8');
    expect(form).toContain('restoredDraft?.editBaseline');
    expect(form).toContain('JSON.stringify({ formData, step, writeOperation, editBaseline })');
    expect(form).toContain('saveJournalEdit(base44.entities.ThoughtJournal');
    expect(form).toContain("emitInvalidation([['thoughtJournals']])");
    expect(page).toContain('useCrossTabInvalidation(Boolean(userEmail))');
    expect(page).toContain("refetchOnWindowFocus: 'always'");
  });
  it.each(['en','he','es','fr','de','it','pt'])('provides localized recovery in %s', locale => {
    const copy = getRuntimeRecoveryCopy(locale);
    expect(copy.editConflict).toBeTruthy();
    expect(copy.resolveEditConflict).toBeTruthy();
    expect(copy.editMissing).toBeTruthy();
    if (locale !== 'en') expect(copy.editConflict).not.toBe(getRuntimeRecoveryCopy('en').editConflict);
  });
});
