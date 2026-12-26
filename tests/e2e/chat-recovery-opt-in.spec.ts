import { test, expect } from '@playwright/test';
import { prepareChatStage2, openStage2Conversation } from '../helpers/chatStage2';

for (const existing of [false,true]) {
  test('explicit recovery on refresh, existing=' + existing, async ({page}) => {
    test.setTimeout(60000);
    const state = await prepareChatStage2(page);
    if (existing) await openStage2Conversation(page, 390);
    const input = page.getByTestId('therapist-chat-input');
    const keep = page.getByRole('checkbox', { name: /Keep this text/ });
    await expect(keep).not.toBeChecked();
    await keep.check();
    await page.getByTestId('auto-restore-draft').check();
    await input.fill('Synthetic checkpoint');
    await expect(page.getByText('Draft ready for refresh')).toBeVisible();
    await page.reload();
    await expect(input).toHaveValue('Synthetic checkpoint', { timeout: 15000 });
    if (existing) await expect(page.getByRole('log')).toContainText('One small step is enough.');
    await expect(page.getByText('Draft ready for refresh')).toBeVisible();
    await page.reload();
    await expect(input).toHaveValue('Synthetic checkpoint', { timeout: 15000 });
    await expect(page.getByTestId('auto-restore-draft')).toBeChecked();
    if (existing) await expect(page.getByRole('log')).toContainText('One small step is enough.');
    expect(state.requests.filter(request => request.startsWith('POST'))).toEqual([]);
    await input.fill('');
    await page.reload();
    await expect(input).toHaveValue('');
    await expect(page.getByTestId('chat-welcome')).toBeVisible();
  });
}

test('revoking consent removes the automatic copy before refresh', async ({page}) => {
  test.setTimeout(60000);
  await prepareChatStage2(page);
  const input = page.getByTestId('therapist-chat-input');
  const keep = page.getByRole('checkbox', { name: /Keep this text/ });
  await keep.check();
  await page.getByTestId('auto-restore-draft').check();
  await input.fill('Revoked');
  await expect(page.getByText('Draft ready for refresh')).toBeVisible();
  await keep.uncheck();
  await page.reload();
  await expect(input).toHaveValue('');
  await expect(keep).not.toBeChecked();
  await expect(page.getByRole('button', { name: 'Restore draft' })).toHaveCount(0);
});

test('disabling automatic recovery after a restore keeps only a manual draft', async ({ page }) => {
  test.setTimeout(60000);
  const state = await prepareChatStage2(page);
  const input = page.getByTestId('therapist-chat-input');
  await page.getByRole('checkbox', { name: /Keep this text/ }).check();
  const auto = page.getByTestId('auto-restore-draft');
  await auto.check();
  await input.fill('Synthetic manual draft');
  await expect(page.getByText('Draft ready for refresh')).toBeVisible();
  await page.reload();
  await expect(input).toHaveValue('Synthetic manual draft', { timeout: 15000 });
  await expect(auto).toBeChecked();
  await auto.uncheck();
  await expect(page.getByText('Draft ready for refresh')).toBeVisible();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Restore draft' })).toBeVisible({ timeout: 15000 });
  await expect(input).toHaveValue('');
  await page.getByRole('button', { name: 'Restore draft' }).click();
  await expect(input).toHaveValue('Synthetic manual draft');
  await expect(auto).not.toBeChecked();
  expect(state.requests.filter(request => request.startsWith('POST'))).toEqual([]);
});
