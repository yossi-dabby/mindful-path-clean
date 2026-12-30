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
    const next = { ...conversation, id: 'guided-new', messages: [] };
    let finish!: () => void;
    const gate = new Promise<void>(resolve => { finish = resolve; });
    const messages: string[] = [];
    const starts: string[] = [];
    await page.route(/\/agents\/conversations(?:[/?]|$)/, async route => {
      const req = route.request();
      const path = new URL(req.url()).pathname;
      if (req.method() === 'POST' && path.endsWith('/messages')) {
        messages.push(req.postDataJSON().content);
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
  });
}
