import { test, expect, type Page } from '@playwright/test';
import { prepareChatStage2, openStage2Conversation } from '../helpers/chatStage2';

const detector = /\/functions\/enhancedCrisisDetector(?:[/?]|$)/;
const post = /\/agents\/conversations\/(?:v2\/)?[^/]+\/messages(?:[/?]|$)/;
const question = 'Synthetic UI check only.';

function gate() {
  let release!: () => void;
  const held = new Promise<void>(resolve => { release = resolve; });
  return { held, release };
}

async function submit(page: Page) {
  await page.getByTestId('therapist-chat-input').fill(question);
  await page.getByTestId('therapist-chat-send').click();
}

test('text appears before preflight finishes, then reconciles a repeated question exactly once', async ({ page }) => {
  const state = await prepareChatStage2(page);
  await page.goto('/Chat?_s2debug=1');
  await openStage2Conversation(page, 390);
  const check = gate();
  const save = gate();
  const timing: string[] = [];
  page.on('console', async msg => {
    if (msg.text().startsWith('[S2Debug] chat-send-ms')) {
      timing.push(JSON.stringify(await msg.args()[1].jsonValue()));
    }
  });
  let writes = 0;
  await page.route(detector, async route => {
    await check.held;
    await route.fulfill({ json: { is_crisis: false } });
  });
  await page.route(post, async route => {
    ++writes;
    await save.held;
    const user = { id: 'u2', role: 'user', content: route.request().postDataJSON().content, status: 'completed' };
    state.conversation.messages.push(user as any, {
      id: 'a2', role: 'assistant', content: 'Second synthetic reply.', status: 'completed',
    } as any);
    await route.fulfill({ json: user });
  });

  const preview = page.getByTestId('chat-local-message');
  const log = page.getByRole('log');
  const input = page.getByTestId('therapist-chat-input');
  await input.fill(question);
  try {
    // Measure inside the browser, excluding transport and Playwright actionability waits.
    const elapsed = await page.getByTestId('therapist-chat-send').evaluate(button =>
      new Promise<number>(resolve => {
        const start = performance.now();
        const checkFrame = () => {
          const row = document.querySelector('[data-testid="chat-local-message"]');
          if (row?.getBoundingClientRect().height || performance.now() - start >= 1000) {
            resolve(performance.now() - start);
          } else requestAnimationFrame(checkFrame);
        };
        button.click();
        requestAnimationFrame(checkFrame);
      }));
    console.log('CBT tap to preview frame (ms)', Math.round(elapsed));
    expect(elapsed).toBeLessThan(500);
    await expect(preview).toBeInViewport();
    await expect(page.getByTestId('chat-loading')).toBeInViewport();
    await expect(preview).toContainText(question);
    await expect(preview.getByRole('status')).toHaveText('Waiting to send…');
    await expect(log.getByText(question, { exact: true })).toHaveCount(1);
    await expect(input).toHaveValue('');
    await input.fill('Newer unsent text');
    expect(writes).toBe(0);
    check.release();
    await expect.poll(() => writes).toBe(1);
    await expect(preview).toContainText('Waiting to send…');
    await expect(input).toHaveValue('Newer unsent text');
  } finally {
    check.release();
    save.release();
  }
  await expect(log).toContainText('Second synthetic reply.', { timeout: 10000 });
  await expect(log.getByText(question, { exact: true })).toHaveCount(2);
  await expect(preview).toHaveCount(0);
  await expect(input).toHaveValue('Newer unsent text');
  expect(writes).toBe(1);
  await expect.poll(() => timing.some(row => row.includes('reply_dom'))).toBe(true);
  const offsets = JSON.parse(timing.find(row => row.includes('reply_dom'))!);
  expect(offsets.preview_dom).toBeLessThan(offsets.preflight);
  expect(offsets.ack).toBeLessThanOrEqual(offsets.reply_dom);
  expect(timing.join()).not.toContain(question);
});

test('blocked preflight removes active and queued previews without posting or replay', async ({ page }) => {
  await prepareChatStage2(page);
  await openStage2Conversation(page, 390);
  const check = gate();
  let requests = 0;
  await page.route(detector, async route => {
    await check.held;
    await route.fulfill({ json: { is_crisis: true, severity: 'high', confidence: 0.99 } });
  });
  await page.route(post, route => { requests++; return route.abort(); });
  try {
    await submit(page);
    await submit(page);
    await expect(page.getByTestId('chat-local-message')).toHaveCount(2);
  } finally { check.release(); }
  await expect(page.getByTestId('crisis-support-dialog')).toBeVisible();
  await expect(page.getByTestId('chat-local-message')).toHaveCount(0);
  await page.getByTestId('risk-panel-dismiss').click();
  await expect(page.getByTestId('therapist-chat-input')).toHaveValue('');
  await expect(page.getByTestId('chat-local-message')).toHaveCount(0);
  expect(requests).toBe(0);
});

for (const newer of ['', 'Newer draft']) {
  test('failed send ' + (newer ? 'keeps newer typing' : 'restores first-session text'), async ({ page }) => {
    await prepareChatStage2(page);
    if (newer) await openStage2Conversation(page, 390);
    const save = gate();
    await page.route(post, async route => {
      await save.held;
      await route.fulfill({ status: 400, json: { message: 'Synthetic rejection' } });
    });
    try {
      await submit(page);
      await expect(page.getByTestId('chat-local-message')).toBeVisible();
      if (newer) await page.getByTestId('therapist-chat-input').fill(newer);
    } finally { save.release(); }
    await expect(page.getByTestId('chat-delivery-status')).toContainText('Not saved');
    await expect(page.getByTestId('chat-local-message')).toHaveCount(0);
    await expect(page.getByTestId('therapist-chat-input')).toHaveValue(newer || question);
  });
}

test('leaving during a held check restores the draft without sending on return', async ({ page }) => {
  await prepareChatStage2(page);
  await openStage2Conversation(page, 390);
  const check = gate();
  let writes = 0;
  await page.route(detector, async route => {
    await check.held;
    await route.fulfill({ json: { is_crisis: false } });
  });
  await page.route(post, route => { writes++; return route.abort(); });
  const tab = (name: string) => page.locator('[data-mobile-bottom-nav] a[href="/' + name + '"]');
  try {
    await submit(page);
    await expect(page.getByTestId('chat-local-message')).toHaveCount(1);
    await tab('Home').click();
    await expect(page.getByTestId('daily-path')).toBeVisible();
  } finally { check.release(); }
  await tab('Chat').click();
  await expect(page.getByTestId('therapist-chat-input')).toHaveValue(question);
  await expect(page.getByTestId('chat-local-message')).toHaveCount(0);
  expect(writes).toBe(0);
});

test('first Hebrew send reuses its own profile and has a single visible copy after confirmation', async ({ page }) => {
  const state = await prepareChatStage2(page, { language: 'he', theme: 'dark' });
  state.conversation.messages.length = 0;
  const text = 'איך אפשר לארגן את היום שלי?';
  const save = gate();
  let reads = 0;
  await page.route(/\/entities\/User\/me(?:[/?]|$)/, route => {
    if (route.request().method() === 'GET') reads++;
    return route.fallback();
  });
  await page.route(post, async route => {
    await save.held;
    const user = { id: 'u1', role: 'user', content: route.request().postDataJSON().content, status: 'completed' };
    state.conversation.messages.push(user as any, {
      id: 'a1', role: 'assistant', content: 'תשובה לדוגמה.', status: 'completed',
    } as any);
    await route.fulfill({ json: user });
  });
  const input = page.getByTestId('therapist-chat-input');
  try {
    await input.fill(text);
    await input.press('Enter');
    const bubble = page.getByTestId('chat-local-message');
    await expect(bubble).toBeInViewport();
    await expect(bubble).toContainText('ממתינה לשליחה');
    await expect(bubble.getByText(text, { exact: true })).toHaveAttribute('dir', 'auto');
  } finally { save.release(); }
  await expect(page.getByRole('log')).toContainText('תשובה לדוגמה', { timeout: 10000 });
  await expect(page.getByTestId('chat-local-message')).toHaveCount(0);
  await expect(page.getByText(text, { exact: true })).toHaveCount(1);
  expect(reads).toBe(1);
});
