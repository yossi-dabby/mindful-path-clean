import { expect, test } from '@playwright/test';
import { prepareChatStage2, openStage2Conversation } from '../helpers/chatStage2';

test('a failed deletion leaves the active draft and attachment intact', async ({ page }) => {
  await prepareChatStage2(page);
  await openStage2Conversation(page, 390);
  const input = page.getByTestId('therapist-chat-input');
  await input.fill('Retain this draft');
  await page.locator('input[type=file]').first().setInputFiles({
    name: 'draft.txt', mimeType: 'text/plain', buffer: Buffer.from('Synthetic attachment'),
  });
  await expect(page.getByText('draft.txt').first()).toBeVisible();
  let attempts = 0;
  await page.route(/\/entities\/UserDeletedConversations(?:[/?]|$)/, route => {
    if (route.request().method() !== 'POST') return route.fallback();
    attempts++;
    return route.fulfill({ status: 400, json: { message: 'Synthetic failure' } });
  });
  const menu = page.getByTestId('chat-root').locator('button').filter({ has: page.locator('svg.lucide-menu') });
  await menu.click();
  await page.getByRole('button', { name: /QA stage 2 conversation/ }).filter({ has: page.locator('svg') }).last().click();
  await page.getByRole('menuitem', { name: /delete/i }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: /delete/i }).click();
  await expect.poll(() => attempts).toBeGreaterThan(0);
  await expect(page.getByRole('button', { name: /^QA stage 2 conversation/ })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(input).toHaveValue('Retain this draft');
  await expect(page.getByText('draft.txt').first()).toBeVisible();
  await expect(page.getByRole('log')).toContainText('One small step is enough.');
});

test('separate turns keep identical answers and long shared prefixes', async ({ page }) => {
  const { conversation } = await prepareChatStage2(page);
  const prefix = 'Follow the same instructions for this exercise. '.repeat(3);
  for (const [index, ending] of ['First ending.', 'First ending.', 'New ending.'].entries()) {
    conversation.messages.push(
      { ...conversation.messages[0], id: 'user-' + index, content: 'Exercise ' + index },
      { ...conversation.messages[1], id: 'answer-' + index, content: prefix + ending },
    );
  }
  await openStage2Conversation(page, 390);
  const log = page.getByRole('log');
  await expect(log.getByText(/First ending\./)).toHaveCount(2);
  await expect(log.getByText(/New ending\./)).toHaveCount(1);
});

test('private file card remains visible while its link is being resolved', async ({ page }) => {
  const { conversation } = await prepareChatStage2(page);
  const file_ref = 'mp-private:1234567890abcdef12345678';
  Object.assign(conversation.messages[0], {
    metadata: { attachment: { url: file_ref, type: 'pdf', name: 'check.pdf' } },
  });
  let release!: () => void;
  const held = new Promise<void>(resolve => { release = resolve; });
  await page.route(/\/functions\/uploadAttachment(?:[/?]|$)/, async route => {
    await held;
    await route.fulfill({ json: { file_ref, file_url: 'https://example.org/check.pdf', expires_in: 90 } });
  });
  const log = page.getByRole('log');
  try {
    await openStage2Conversation(page, 390);
    await expect(log.getByText('check.pdf', { exact: true })).toBeVisible();
    await expect(log.getByRole('link', { name: /check.pdf/ })).toHaveCount(0);
  } finally {
    release();
  }
  await expect(log.getByRole('link', { name: /check.pdf/ })).toBeVisible();
});

test('soft breaks in a Hebrew timetable remain line breaks in the bubble', async ({ page }) => {
  const { conversation } = await prepareChatStage2(page, { language: 'he' });
  conversation.messages[0].content = 'לוח עבודה לדוגמה\n[SESSION_LANGUAGE: he. Open and respond entirely in Hebrew for this session.]';
  conversation.messages[1].content = '09:00–09:40 עבודה עמוקה\n09:40–17:00 פגישות והפסקות';
  await page.getByTestId('chat-root').locator('button').filter({ has: page.locator('svg.lucide-menu') }).click();
  await page.getByRole('button', { name: /^QA stage 2 conversation/ }).click();
  const row = page.getByRole('log').locator('p').filter({ hasText: '09:00' });
  await expect(row).toContainText('17:00');
  await expect(row).toHaveCSS('white-space', 'pre-line');
  await expect(page.getByTestId('assistant-reply-review')).toHaveCount(0);
});
