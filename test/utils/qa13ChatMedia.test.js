import { afterEach, expect, it, vi } from 'vitest';
import { QueryClient, QueryObserver } from '@tanstack/react-query';
import { createChatDraftSession } from '../../src/lib/chatDraftSession.js';
import { conversationReadOptions, initialConversationSnapshot } from '../../src/lib/chatRefreshRecovery.js';
import { applyFinalOutputGovernor } from '../../src/components/utils/finalOutputGovernor.jsx';
import { sanitizeConversationMessagesAligned } from '../../src/components/utils/validateAgentOutput.jsx';
import { normalizeAudio, transcriptionInput } from '../../src/lib/audioImport.js';

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

it('keeps the original pending deadline and rejects stale owners and missing IDs', () => {
  vi.useFakeTimers();
  const store = createChatDraftSession();
  store.setOwner('a');
  const draft = store.forUser('a', { bindComposer: true });
  const file = { size: 100 };
  draft.setFile(undefined, file);
  expect(draft.file(undefined)).toBeNull();
  draft.setFile(null, file);
  vi.advanceTimersByTime(590000);
  draft.bindPendingFile('new');
  expect(draft.file('new')).toBe(file);
  vi.advanceTimersByTime(10001);
  expect(draft.file('new')).toBeNull();
  expect(draft.fileExpired('new')).toBe(true);
  draft.setFile(null, file);
  store.setOwner('b');
  draft.setFile(null, file);
  expect(store.forUser('b', { bindComposer: true }).file(null)).toBeNull();
  store.clear();
});

const display = (userMessage, answer) => {
  const rows = sanitizeConversationMessagesAligned([
    { role: 'user', content: userMessage }, { role: 'assistant', content: answer },
  ], 'en');
  return applyFinalOutputGovernor(rows.find(r => r.role === 'assistant')?.content, { lang: 'en', userMessage });
};
it.each(['09:05', '14:35', '19:15'])('renders %s without replacing the answer', time => {
  expect(display('When will the walk end? Return only a time.', time)).toBe(time);
});
it.each(['Answer in Hebrew with a full sentence.', 'ענה בעברית במשפט מלא', 'מתי אסיים את סידור החדר?'])('renders requested Hebrew in an English session for %s', question => {
  const answer = 'סידור החדר יסתיים בשעה 14:35.';
  expect(display(question, answer)).toContain('14:35');
  expect(display('Answer in English.', answer)).not.toContain('14:35');
  expect(display('מתי אסיים? ענה באנגלית', answer)).not.toContain('14:35');
});
it.each(['THOUGHT: secret', '[internal] secret', 'INTERNAL: secret', '{"situation":"secret"}', '...'])('retains safety guards for %s', answer => {
  const visible = display('Answer in Hebrew', answer);
  expect(visible).not.toContain('secret');
  expect(visible).not.toBe(answer);
});

it('waits for the fresh turn on remount, leaving seeded first-send previews alone', async () => {
  const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } });
  const queryKey = ['currentConversation', 'test'];
  const cached = { messages: ['opener'] };
  client.setQueryData(queryKey, cached);
  const latest = { messages: [...cached.messages, 'question', 'answer'] };
  const queryFn = vi.fn(async () => latest);
  const seeded = new QueryObserver(client, { queryKey, queryFn, ...conversationReadOptions(true) });
  const detach = seeded.subscribe(() => {});
  expect(queryFn).not.toHaveBeenCalled();
  expect(initialConversationSnapshot(seeded.getCurrentResult(), true)).toEqual(cached);
  detach();
  const observer = new QueryObserver(client, { queryKey, queryFn, ...conversationReadOptions(false) });
  const commits = [];
  const unsubscribe = observer.subscribe(result => {
    const data = initialConversationSnapshot(result, false);
    if (data && !commits.length) commits.push(data.messages);
  });
  expect(commits).toEqual([]);
  await vi.waitFor(() => expect(commits).toEqual([latest.messages]));
  expect(queryFn).toHaveBeenCalledOnce();
  unsubscribe();
  client.clear();
});

it.each(['audio/mp4','audio/m4a','audio/x-m4a'])('converts only the explicit transcription copy of %s', async type => {
  const decodeAudioData = vi.fn(async () => ({
    length: 1600, numberOfChannels: 2, sampleRate: 16000, getChannelData: () => new Float32Array(1600).fill(0.4),
  }));
  vi.stubGlobal('OfflineAudioContext', class {
    constructor(_, __, rate) { expect(rate).toBe(16000); this.decodeAudioData = decodeAudioData; }
  });
  const original = new File(['0000ftypM4A 0000soun'], 'meeting.m4a', { type });
  const preview = await normalizeAudio(original);
  expect(decodeAudioData).not.toHaveBeenCalled();
  const wav = await transcriptionInput(preview);
  expect(wav.type).toBe('audio/wav');
  expect(wav.name).toBe('meeting.wav');
  const view = new DataView(await wav.arrayBuffer());
  expect(view.getUint16(22, true)).toBe(1);
  expect(view.getUint32(24, true)).toBe(16000);
  expect(wav.size).toBe(3244);
  expect(preview.name).toBe('meeting.m4a');
  expect(await preview.text()).toBe(await original.text());
  expect(await transcriptionInput(wav)).toBe(wav);
  await expect(transcriptionInput(preview, 3000)).rejects.toThrow('tooLarge');
});
