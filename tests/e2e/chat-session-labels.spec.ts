import { test, expect } from '@playwright/test';
import { prepareChatStage2 } from '../helpers/chatStage2';

test('session list distinguishes historical duplicates, keeps their IDs and skips deleted numbers', async ({ page }) => {
  const { conversation, db } = await prepareChatStage2(page, { language: 'he' });
  const rows = [7, 5, 5, 4].map((n, i) => ({
    ...conversation, id: 'fixture-' + i, metadata: { name: 'Session ' + n },
    created_date: '2026-12-14T19:' + [51, 30, 29, 16][i] + ':00Z',
  }));
  db.UserDeletedConversations.push({ agent_conversation_id: 'fixture-0', conversation_title: 'Session 7' });
  let selected = '';
  await page.route(/\/agents\/conversations(?:[/?]|$)/, route => {
    const url = new URL(route.request().url());
    if (route.request().method() !== 'GET') return route.fallback();
    const item = rows.find(row => url.pathname.endsWith('/' + row.id));
    if (item) {
      selected = item.id;
      return route.fulfill({ json: item });
    }
    return route.fulfill({ json: url.searchParams.get('agent_name') === 'cbt_therapist' ? rows : [] });
  });
  await page.reload();
  await expect(page.getByTestId('chat-root')).toHaveAttribute('data-page-ready', 'true');
  await page.getByTestId('chat-root').locator('button').filter({ has: page.locator('svg.lucide-menu') }).click();
  await expect(page.getByRole('button', { name: /^מפגש 5/ })).toHaveCount(1);
  await expect(page.getByRole('button', { name: /^מפגש 7/ })).toHaveCount(0);
  await page.getByRole('button', { name: /^מפגש 6/ }).click();
  await expect(page.getByRole('log')).toContainText('One small step is enough.');
  expect(selected).toBe('fixture-1');
});

test('resuming after refresh requires a click and ignores a newer deleted session', async ({ page }) => {
  const { conversation, db } = await prepareChatStage2(page, { language: 'he' });
  const rows = [1, 2, 3].map(day => ({
    ...conversation, id: 'chat-' + day, updated_date: '2026-12-0' + day + 'T10:00:00Z',
  }));
  db.UserDeletedConversations.push({ agent_conversation_id: 'chat-3' });
  const reads: string[] = [];
  await page.route(/\/agents\/conversations(?:[/?]|$)/, route => {
    const url = new URL(route.request().url());
    if (route.request().method() !== 'GET') return route.fallback();
    const item = rows.find(row => url.pathname.endsWith('/' + row.id));
    if (item) {
      reads.push(item.id);
      return route.fulfill({ json: item });
    }
    return route.fulfill({ json: url.searchParams.get('agent_name') === 'cbt_therapist' ? rows : [] });
  });
  await page.reload();
  const resume = page.getByTestId('chat-resume-last');
  await expect(resume).toBeEnabled();
  expect(reads).toEqual([]);
  await expect(page.getByTestId('chat-welcome')).not.toContainText('One small step');
  await resume.click();
  await expect(page.getByRole('log')).toContainText('One small step is enough.');
  expect(reads[0]).toBe('chat-2');
});
