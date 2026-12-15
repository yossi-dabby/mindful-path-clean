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
