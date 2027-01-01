import { expect, test } from '@playwright/test';
import { prepareChatStage2, openStage2Conversation } from '../helpers/chatStage2';

for (const origin of ['sidebar', 'welcome']) {
  test('draft during slow ' + origin + ' opening stays with the new chat', async ({ page }) => {
    const { conversation } = await prepareChatStage2(page);
    const input = page.getByTestId('therapist-chat-input');
    const send = page.getByTestId('therapist-chat-send');
    if (origin === 'sidebar') {
      await openStage2Conversation(page, 390);
      await input.fill('Previous draft');
      await page.getByTestId('chat-root').locator('button:has(svg.lucide-menu)').click();
    }
    let finish!: () => void;
    const gate = new Promise<void>(resolve => { finish = resolve; });
    let creates = 0;
    const agentNames: string[] = [];
    const posts: string[] = [];
    const next = { ...conversation, id: 'draft-new', messages: [] };
    await page.route(/\/agents\/conversations(?:[/?]|$)/, async route => {
      const req = route.request();
      const path = new URL(req.url()).pathname;
      if (req.method() === 'POST' && path.endsWith('/messages')) {
        posts.push(req.postDataJSON().content);
        return route.fulfill({ json: { id: 'opening' } });
      }
      if (req.method() === 'POST') {
        creates++;
        agentNames.push(req.postDataJSON().agent_name);
        await gate;
        return route.fulfill({ json: next });
      }
      if (path.endsWith('/draft-new')) return route.fulfill({ json: next });
      return route.fallback();
    });
    try {
      await page.getByTestId(origin === 'sidebar' ? 'chat-new-conversation' : 'chat-start-first-session').click();
      await expect(page.getByTestId('chat-opening')).toBeVisible();
      await expect(page.getByText('One small step is enough.', { exact: false })).toHaveCount(0);
      await expect(page.locator('[data-chat-queue-hint]')).toHaveCount(0);
      await expect(input).toHaveValue('');
      await input.fill('New draft');
      await input.press('Enter');
      await expect(send).toBeDisabled();
      await expect.poll(() => creates).toBe(1);
      expect(posts).toHaveLength(0);
    } finally { finish(); }
    await expect(send).toBeEnabled({ timeout: 15000 });
    await expect(input).toHaveValue('New draft');
    expect(posts).toHaveLength(1);
    expect(posts[0]).not.toContain('New draft');
    expect(creates).toBe(1);
    expect(agentNames).toEqual(['cbt_therapist']);
    if (origin === 'sidebar') {
      await openStage2Conversation(page, 390);
      await expect(input).toHaveValue('Previous draft');
    }
  });
}

for (const [intent, preview, purpose] of [
  ['goal_work', 'What would you like to achieve?', 'Help me create a goal.'],
  ['thought_work', 'What happened?', 'Help me create a thought journal entry.'],
]) {
  test('guided opening uses one contextual request for ' + intent, async ({ page }) => {
    const { conversation } = await prepareChatStage2(page);
    const next = { ...conversation, id: 'guided-new', messages: [] as typeof conversation.messages };
    let finish!: () => void;
    const gate = new Promise<void>(resolve => { finish = resolve; });
    const messages: string[] = [];
    const starts: string[] = [];
    await page.route(/\/agents\/conversations(?:[/?]|$)/, async route => {
      const req = route.request();
      const path = new URL(req.url()).pathname;
      if (req.method() === 'POST' && path.endsWith('/messages')) {
        messages.push(req.postDataJSON().content);
        next.messages = [
          { ...conversation.messages[0], id: 'opening', content: messages[0] },
          { ...conversation.messages[1], id: 'reply', content: 'A visible answer from Cora.' },
        ];
        return route.fulfill({ json: { id: 'opening' } });
      }
      if (req.method() === 'POST') {
        starts.push(req.postDataJSON().metadata.intent);
        await gate;
        return route.fulfill({ json: next });
      }
      if (path.endsWith('/guided-new')) return route.fulfill({ json: next });
      return route.fallback();
    });
    try {
      await page.goto('/Chat?intent=' + intent + '&ignored=never-send-this');
      await expect(page.getByTestId('chat-opening')).toContainText(preview);
    } finally { finish(); }
    await expect.poll(() => messages.length).toBe(1);
    expect(starts).toEqual([intent]);
    expect(messages[0]).toContain(purpose);
    expect(messages[0]).not.toContain('never-send-this');
    const log = page.getByRole('log');
    await expect(log).toContainText('A visible answer from Cora.', { timeout: 32000 });
    await expect(log).not.toContainText(purpose);
    await expect(log).not.toContainText('[START_SESSION]');
    await page.getByTestId('chat-refresh-menu').click();
    await expect(page.getByTestId('chat-review-thought')).toHaveCount(0);
  });
}

for (const [language, width] of [['he', 320], ['en', 768]] as const) {
  test('manual thought review edits a full record only after confirmation ' + language, async ({ page }) => {
    const state = await prepareChatStage2(page, { language, width, height: 640 });
    // The editor must prefill a real member answer, never an unsupported
    // suggestion supplied only by the extraction fixture.
    state.conversation.messages[0].content = language === 'he'
      ? 'מחשבה אוטומטית: Synthetic thought.' : 'Automatic thought: Synthetic thought.';
    await openStage2Conversation(page, width);
    const panel = page.getByTestId('thought-review');
    async function review() {
      await page.getByTestId('chat-refresh-menu').click();
      await page.getByTestId('chat-review-thought').click();
      await expect(panel.locator('[name=situation]')).toHaveValue('Synthetic QA situation');
      await expect(panel.locator('[name=automatic_thoughts]')).toHaveValue('Synthetic thought');
      await expect(page.getByTestId('chat-refresh-menu')).toHaveAttribute('aria-expanded', 'false');
      await expect(page.getByTestId('chat-review-thought')).toHaveCount(0);
    }
    await review();
    await page.keyboard.press('Escape');
    await expect(panel).toHaveCount(0);
    await expect(page.getByTestId('chat-refresh-menu')).toBeFocused();
    expect(state.db.ThoughtJournal).toHaveLength(0);
    await review();
    await panel.locator('[name=situation]').fill('   ');
    await expect(panel.getByTestId('thought-confirm')).toBeDisabled();
    await panel.locator('[name=situation]').fill('Reviewed situation');
    await panel.locator('[name=emotions]').fill('A, B');
    await panel.locator('[name=evidence_for]').fill('For');
    await panel.locator('[name=evidence_against]').fill('Against');
    await panel.locator('[name=anxiety]').fill('0');
    await panel.locator('[name=task-0]').fill('Reviewed practice');
    expect(state.db.ThoughtJournal).toHaveLength(0);
    await panel.getByTestId('thought-confirm').click();
    await expect(panel.getByRole('status')).toBeVisible();
    expect(state.db.ThoughtJournal).toHaveLength(1);
    expect(state.db.ThoughtJournal[0]).toMatchObject({
      situation: 'Reviewed situation', automatic_thoughts: 'Synthetic thought',
      emotions: ['A', 'B'], evidence_for: 'For', evidence_against: 'Against',
      emotion_ratings: { anxiety: 0 }, balanced_thought: 'A balanced QA perspective',
      homework_tasks: ['Reviewed practice'], custom_fields: { conversation_id: state.conversation.id }
    });
  });
}
