// @vitest-environment jsdom
import React, { act, startTransition, useState } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { afterEach, expect, it } from 'vitest';
import { useChatDraft } from '../../src/hooks/useChatDraft.js';
import { chatDraftSession } from '../../src/lib/chatDraftSession.js';

let root;
afterEach(() => {
  if (root) act(() => root.unmount());
  chatDraftSession.clear();
  delete globalThis.IS_REACT_ACT_ENVIRONMENT;
});

it('keeps a new send bound to its conversation through an intervening urgent render', () => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  chatDraftSession.setOwner('tester');
  let draft, refresh;
  function Probe() {
    draft = useChatDraft('tester');
    [, refresh] = useState(0);
    return null;
  }
  root = createRoot(document.createElement('div'));
  act(() => root.render(React.createElement(Probe)));
  const { currentConversationIdRef: selected } = draft;
  act(() => {
    startTransition(() => draft.setCurrentConversationId('created', { carryDraft: true }));
    // The UI still shows the old render while the first upload or send resolves.
    flushSync(() => refresh(1));
    expect(draft.currentConversationId).toBeNull();
    expect(selected.current).toBe('created');
    draft.setInputMessage('Next message');
  });
  expect(draft.currentConversationId).toBe('created');
  expect(draft.conversationMemory.read('created')).toBe('Next message');
  expect(draft.conversationMemory.read(null)).toBe('');
  act(() => {
    draft.setCurrentConversationId('other');
    expect(selected.current).toBe('other');
  });
  expect(draft.inputMessage).toBe('');
});

it.each(['pdf', 'jpg', 'mp3'])('retains pending %s across navigation, then moves it exactly once', ext => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  chatDraftSession.setOwner('tester');
  let draft;
  function Probe() { draft = useChatDraft('tester'); return null; }
  root = createRoot(document.createElement('div'));
  act(() => root.render(React.createElement(Probe)));
  const file = new File(['sample'], 'draft.' + ext);
  act(() => { draft.setInputMessage('test'); draft.conversationMemory.setFile(null, file); });
  act(() => root.render(null));
  act(() => root.render(React.createElement(Probe)));
  expect(draft.inputMessage).toBe('test');
  expect(draft.conversationMemory.file(null)).toBe(file);
  expect(draft.conversationMemory.file('different')).toBeNull();
  act(() => draft.setCurrentConversationId('new', { carryDraft: true }));
  expect(draft.conversationMemory.file('new')).toBe(file);
  expect(draft.conversationMemory.file(null)).toBeNull();
  draft.conversationMemory.setFile('new', null);
  expect(draft.conversationMemory.file('new')).toBeNull();
});
