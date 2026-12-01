import { beforeEach, describe, expect, it } from 'vitest';
import { journalDraftSession as store, readJournalDraft, clearSavedJournalDraft } from '../../src/lib/journalDraftSession.js';

describe('journal drafts across screen changes', () => {
  beforeEach(() => { store.clear(); store.setOwner('a'); });
  it('restores unsaved text and the form step without persisting it to storage', () => {
    store.forUser('a').write('new', JSON.stringify({ formData: { situation: 'private text' }, step: 3 }));
    expect(readJournalDraft(store.forUser('a'), 'new')).toEqual({ formData: { situation: 'private text' }, step: 3 });
    expect(readJournalDraft(store.forUser('a'), 'other')).toBeNull();
  });
  it('clears submitted data but preserves edits made during an earlier save', () => {
    const lease = store.forUser('a');
    lease.write('new', JSON.stringify({ formData: { situation: 'newer' }, step: 2 }));
    clearSavedJournalDraft(lease, 'new', { situation: 'older' });
    expect(readJournalDraft(lease, 'new').formData.situation).toBe('newer');
    clearSavedJournalDraft(lease, 'new', { situation: 'newer' });
    expect(readJournalDraft(lease, 'new')).toBeNull();
  });
  it('never exposes or revives a previous account draft after sign-out', () => {
    const old = store.forUser('a');
    old.write('new', JSON.stringify({ formData: { situation: 'secret' } }));
    store.clear(); store.setOwner('b');
    old.write('new', JSON.stringify({ formData: { situation: 'late update' } }));
    expect(readJournalDraft(store.forUser('b'), 'new')).toBeNull();
    store.setOwner('a');
    expect(readJournalDraft(store.forUser('a'), 'new')).toBeNull();
  });
});
