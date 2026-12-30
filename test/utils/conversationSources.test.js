import { describe, expect, it } from 'vitest';
import { readConversationSources, openingAction, isOpeningInstruction, journalConversation } from '../../src/lib/conversationSources';

function client(read, deleted = []) {
  return { agents: { listConversations: read }, entities: {
    UserDeletedConversations: { list: async () => deleted }
  } };
}

describe('Session history and entry actions', () => {
  const cached = [{ id: 'saved' }, { id: 'deleted' }];
  const mask = [{ agent_conversation_id: 'deleted' }];
  it('keeps available conversations only once and excludes deletions after one failure', async () => {
    const result = await readConversationSources(client(async ({ agent_name }) => {
      if (agent_name.endsWith('strict')) throw new Error();
      return cached;
    }, mask));
    expect(result.rows).toEqual([cached[0]]);
    expect(result.partial).toBe(true);
    expect(result.cached).toBe(false);
    expect(result.observed).toEqual(cached);
  });
  it('also applies the current deletion list to cached history on total failure', async () => {
    const result = await readConversationSources(client(async () => { throw new Error(); }, mask), cached);
    expect(result.rows).toEqual([cached[0]]);
    expect(result.cached).toBe(true);
  });
  it('hides even cached names when the deletion list is unavailable', async () => {
    expect(await readConversationSources(client(async () => cached, null), cached))
      .toMatchObject({ rows: [], partial: true, blocked: true });
  });
  it('maps only the two known guided actions to fixed opening requests', () => {
    expect(openingAction('goal_work')).toContain('goal');
    expect(openingAction('thought_work')).toContain('journal');
    for (const value of [null, 'constructor', 'other', 'goal_work with extra text']) expect(openingAction(value)).toBe('');
  });
});

describe('Guided openings and thought review', () => {
  it.each(['goal_work', 'thought_work'])('hides only the injected %s instruction', intent => {
    const action = openingAction(intent);
    const typed = { role: 'user', content: action };
    const opening = { role: 'user', content: '[START_SESSION]\n[SESSION_LANGUAGE:he]\n\n' + action };
    expect(isOpeningInstruction(opening, typed)).toBe(true);
    expect(isOpeningInstruction(typed, typed)).toBe(false);
    expect(isOpeningInstruction(opening, { ...typed, content: action + ' My goal.' })).toBe(false);
    expect(isOpeningInstruction(opening, { ...typed, role: 'assistant' })).toBe(false);
    expect(isOpeningInstruction(opening, { ...typed, metadata: { attachment: {} } })).toBe(false);
  });

  it('includes only visible conversation text without files, metadata or internal turns', () => {
    const turns = journalConversation([
      { role: 'system', content: 'internal' }, null,
      { role: 'user', content: 'file', metadata: { attachment: { url: 'private' } } },
      { role: 'user', content: 'text', metadata: { diagnostic: true } },
      { role: 'assistant', content: 'answer', id: 'hidden' }
    ]);
    expect(turns).toEqual([{ role: 'user', content: 'text' }, { role: 'assistant', content: 'answer' }]);
  });
});
