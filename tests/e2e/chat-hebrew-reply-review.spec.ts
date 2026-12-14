import { test, expect } from '@playwright/test';
import { prepareChatStage2 } from '../helpers/chatStage2';

test('Hebrew CBT history repairs only the assistant display and flags an incomplete schedule', async ({ page }) => {
  const { conversation } = await prepareChatStage2(page, { language: 'he' });
  const raw = 'שה\uFFFDיום';
  conversation.messages[0].content = 'המקור ' + raw;
  conversation.messages[1].content = 'נניח ' + raw + ' יום עבודה של 8 שעות, 09:00–17:00\n\n08:50–14:45 עבודה\n\n15:00–17:00 משימות';
  await page.getByTestId('chat-root').locator('button').filter({ has: page.locator('svg.lucide-menu') }).click();
  await page.getByRole('button', { name: /^QA stage 2 conversation/ }).click();
  const log = page.getByRole('log');
  await expect(log).toContainText('המקור ' + raw);
  await expect(log).toContainText('נניח שהיום');
  const note = page.getByTestId('assistant-reply-review');
  await expect(note).toContainText('פער זמן');
  await expect(note).toContainText('שמונה שעות');
  await expect(log).toContainText('08:50');
  expect(conversation.messages[1].content).toContain(raw);
});
