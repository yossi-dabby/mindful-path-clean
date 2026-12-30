import { test, expect, type Page, type Locator } from '@playwright/test';
import { mockApi } from '../helpers/ui';

const title = 'Synthetic coaching session';
const challenge = 'Fictional work feedback challenge. '.repeat(4);
const first = 'First synthetic message';
const last = 'Last synthetic message';
const session = {
  id: 'fixture-coach-session', title, current_challenge: challenge,
  desired_outcome: 'Practice sharing ideas', focus_area: 'stress_management',
  status: 'active', stage: 'discovery', current_stage: 'understanding',
  agent_conversation_id: 'fixture-coach-conversation', created_date: '2026-12-01T12:00:00Z',
  action_plan: [{ action: 'An example action with a long description. '.repeat(4), timeline: 'This week', completed: false }],
};
const messages = [
  { id: 'start', role: 'user', content: first },
  ...Array.from({ length: 8 }, (_, i) => ({
    id: 'reply-' + i, role: 'assistant',
    content: 'Example non-clinical reflection. '.repeat(22) + '\n\n' + 'A'.repeat(180),
  })),
  { id: 'last', role: 'assistant', content: last },
];
async function prepare(page: Page, baseURL: string, language: string, active: boolean, replies = messages) {
  const origin = new URL(baseURL).origin;
  if (!['localhost', '127.0.0.1'].includes(new URL(baseURL).hostname)) throw Error('Local fixtures only');
  await page.route(url => url.origin !== origin && !url.pathname.startsWith('/api/'), route => {
    if (new URL(route.request().url()).hostname === 'fonts.googleapis.com') return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
    return route.abort();
  });
  await page.routeWebSocket(url => url.origin !== origin || url.pathname.includes('socket.io') || url.pathname.startsWith('/api/'), socket => socket.close());
  await mockApi(page);
  // Own every coaching/agent request: no real user records or model calls.
  await page.route('**/api/**', async route => {
    const req = route.request();
    const path = new URL(req.url()).pathname;
    if (/\.(js|jsx|ts|tsx|mjs|cjs)$/.test(path)) return route.continue();
    const method = req.method();
    if (path.includes('/entities/CoachingSession')) {
      if (method === 'GET') return route.fulfill({ json: path.endsWith('/CoachingSession') ? (active ? [session] : []) : session });
      if (method === 'POST') return route.fulfill({ json: { ...session, ...req.postDataJSON() } });
      return route.fulfill({ json: session });
    }
    if (path.includes('/agents/conversations')) {
      return route.fulfill({ json: path.endsWith('/messages') ? { role: 'user', content: 'fixture' } : {
        id: session.agent_conversation_id, agent_name: 'ai_coach', messages: replies, metadata: { session_id: session.id },
      } });
    }
    if (method !== 'GET' && !path.includes('/functions/') && !path.includes('/analytics/') && !path.includes('/app-logs/')) return route.fulfill({ json: { success: true } });
    return route.fallback();
  });
  await page.addInitScript(lang => {
    localStorage.setItem('language', lang);
    localStorage.setItem('i18nextLng', lang);
    localStorage.setItem('chat_consent_accepted', 'true');
    localStorage.setItem('age_verified', 'true');
    (window as any).__TEST_APP_ID__ = 'test-app-id';
    (window as any).__DISABLE_ANALYTICS__ = true;
  }, language);
  await page.goto('/Coach', { waitUntil: 'domcontentloaded' });
  await expect(page.getByTestId('coach-page')).toBeVisible({ timeout: 20000 });
  await expect(page.locator('html')).toHaveAttribute('dir', language === 'he' ? 'rtl' : 'ltr');
}
test('Hebrew Coach history repairs assistant prose while preserving the original user text', async ({ page, baseURL }) => {
  const raw = 'מה היא úכותבת ביומן?';
  await prepare(page, baseURL!, 'he', true, [
    { id: 'start', role: 'user', content: 'בדיקת מקור. ' + raw },
    { id: 'reply', role: 'assistant', content: 'המונח CBT מופיע בטקסט. ' + raw },
  ]);
  await page.getByRole('button', { name: 'פתיחת מפגש האימון ' + title, exact: true }).click();
  const log = page.getByTestId('coach-chat-messages');
  await expect(log).toContainText('בדיקת מקור. ' + raw);
  await expect(log).toContainText('המונח CBT מופיע בטקסט. מה היא כותבת ביומן?');
});

async function box(el: Locator) {
  const b = await el.boundingBox({ timeout: 5000 });
  expect(b).not.toBeNull();
  return b!;
}
async function noHorizontalOverflow(page: Page) {
  const dims = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, client: document.documentElement.clientWidth }));
  expect(dims.scroll).toBeLessThanOrEqual(dims.client + 2);
}
async function checkGeometry(page: Page, language: string, width: number, height: number) {
  await page.setViewportSize({ width, height });
  const log = page.getByTestId('coach-chat-messages');
  // Resize and scroll-lock changes can settle between separate DOM reads,
  // especially in WebKit. Compare all boundaries in one rendering frame.
  await expect.poll(() => page.evaluate(({ language, width, height }) => {
    const rect = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
    const m = rect('#app-scroll-container'), r = rect('[data-testid="coach-chat"]');
    const h = rect('[data-testid="coach-chat-header"]'), l = rect('[data-testid="coach-chat-messages"]');
    const p = rect('[data-testid="coach-quick-prompts"]'), c = rect('[data-testid="coach-chat-composer"]');
    const issues: string[] = [];
    if (r.left < m.left - 1 || r.right > m.right + 1) issues.push('outside content');
    if (h.bottom > l.top + 1 || l.bottom > p.top + 1 || p.bottom > c.top + 1) issues.push('vertical overlap');
    if (l.height < 63) issues.push('message height');
    if (width >= 768) {
      const rail = rect('[data-app-sidebar]');
      const railWidth = height <= 540 && width < 1024 ? 64 : 288;
      if (Math.abs(rail.width - railWidth) > 1) issues.push('rail width');
      if (language === 'he' ? r.right > rail.left + 1 : r.left < rail.right - 1) {
        issues.push('sidebar overlap: chat ' + r.left + '..' + r.right + ', rail ' + rail.left + '..' + rail.right);
      }
    } else if (height > 540) {
      const top = rect('[data-mobile-header]'), bottom = rect('[data-mobile-bottom-nav]');
      if (h.top < top.bottom - 1 || c.bottom > bottom.top + 1) issues.push('mobile chrome overlap');
    }
    return issues;
  }, { language, width, height }), { timeout: 5000 }).toEqual([]);
  await page.getByTestId('coach-chat-input').scrollIntoViewIfNeeded();
  await expect(page.getByTestId('coach-chat-input')).toBeInViewport({ ratio: 1 });
  await expect(page.getByTestId('coach-chat-send')).toBeInViewport({ ratio: 1 });
  await noHorizontalOverflow(page);
  const scroll = await log.evaluate(el => ({ w: el.scrollWidth, c: el.clientWidth, height: el.scrollHeight, viewport: el.clientHeight }));
  expect(scroll.w).toBeLessThanOrEqual(scroll.c + 2);
  expect(scroll.height).toBeGreaterThan(scroll.viewport);
  await log.evaluate(el => el.scrollTop = 0);
  await expect(log.getByText(first, { exact: true })).toBeInViewport();
  await log.evaluate(el => el.scrollTop = el.scrollHeight);
  await expect.poll(() => log.evaluate(el => el.scrollHeight - el.scrollTop - el.clientHeight)).toBeLessThanOrEqual(2);
  // In the smallest viewport, the final report control can occupy the last
  // 64px by itself. The final response must still be reachable by scrolling.
  await log.getByText(last, { exact: true }).scrollIntoViewIfNeeded();
  await expect(log.getByText(last, { exact: true })).toBeInViewport();
}
for (const lang of ['en', 'he']) {
  test(`active Coach ${lang}: desktop, tablet, phone, landscape, scroll and action panel`, async ({ page, baseURL }) => {
    test.setTimeout(90000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await prepare(page, baseURL!, lang, true);
    await page.getByRole('button', { name: (lang === 'he' ? 'פתיחת מפגש האימון ' : 'Open coaching session ') + title, exact: true }).click();
    await expect(page.getByTestId('coach-chat')).toBeVisible();
    await expect(page.getByTestId('coach-chat-messages')).toContainText(last);
    await expect(page.getByTestId('coach-chat-input')).toBeEnabled();
    await page.getByTestId('coach-chat-input').fill('Synthetic rotation draft');
    for (const [w, h] of [[1440, 900], [1024, 768], [768, 1024], [390, 844], [320, 568], [844, 390]]) {
      await test.step(`${w}x${h}`, async () => {
        await checkGeometry(page, lang, w, h);
        await expect(page.getByTestId('coach-chat-input')).toHaveValue('Synthetic rotation draft');
        await expect(page.getByTestId('coach-human-support')).toBeVisible();
        if (w < 768) await expect(page.getByTestId('persistent-human-support')).toBeHidden();
        const toggle = page.getByTestId('coach-action-toggle');
        await toggle.click();
        const plan = page.getByTestId('coach-action-plan');
        await expect(plan).toBeVisible();
        if (w >= 1280 && h > 540) {
          const logBox = await box(page.getByTestId('coach-chat-messages')), planBox = await box(plan);
          if (lang === 'he') expect(planBox.x + planBox.width).toBeLessThanOrEqual(logBox.x + 1);
          else expect(logBox.x + logBox.width).toBeLessThanOrEqual(planBox.x + 1);
          await toggle.click();
        } else {
          const drawer = page.getByTestId('coach-action-drawer');
          await expect(drawer).toBeVisible();
          await expect(drawer).toBeInViewport();
          // WebKit can report an intersecting drawer while it is still
          // sliding into view. Exercise Escape on the fully open drawer.
          await expect(drawer).toHaveAttribute('data-state', 'open');
          await expect.poll(() => drawer.evaluate(el => {
            const transform = getComputedStyle(el).transform;
            const offset = transform === 'none' ? 0 : new DOMMatrixReadOnly(transform).m42;
            return Math.abs(offset) < 0.01 && !el.getAnimations().some(a => a.playState === 'running');
          })).toBe(true);
          await page.keyboard.press('Escape');
        }
        await expect(plan).toBeHidden();
      });
    }
    await page.setViewportSize({ width: 390, height: 420 });
    await page.getByTestId('coach-chat-input').focus();
    await page.getByTestId('coach-chat-input').scrollIntoViewIfNeeded();
    await expect(page.getByTestId('coach-chat-send')).toBeInViewport({ ratio: 1 });
    await expect(page.getByTestId('coach-chat-input')).toHaveValue('Synthetic rotation draft');
    // Android inset and keyboard geometry; these are browser simulations.
    for (const [width, height] of [[390, 420], [844, 220]]) {
      await page.setViewportSize({ width, height });
      await page.evaluate(({ width, height }) => {
        const r = document.documentElement;
        r.dataset.nativePlatform = 'android'; r.dataset.nativeKeyboard = 'open';
        r.dataset.nativeOrientation = width > height ? 'landscape' : 'portrait';
        r.style.setProperty('--app-viewport-height', height + 'px');
        r.style.setProperty('--safe-area-inset-top', '24px');
        r.style.setProperty('--safe-area-inset-bottom', '16px');
        r.style.setProperty('--safe-area-inset-left', width > 768 ? '12px' : '0px');
        r.style.setProperty('--safe-area-inset-right', width > 768 ? '24px' : '0px');
      }, { width, height });
      await expect.poll(async () => Math.round((await box(page.locator('#app-scroll-container'))).y)).toBe(24);
      await page.getByTestId('coach-chat-input').scrollIntoViewIfNeeded();
      await expect(page.getByTestId('coach-chat-input')).toBeInViewport({ ratio: 1 });
      await expect(page.getByTestId('coach-chat-send')).toBeInViewport({ ratio: 1 });
      if (width > height) {
        await expect(page.getByTestId('coach-quick-prompts')).toBeHidden();
        await expect(page.getByTestId('coach-human-support')).toBeInViewport({ ratio: 1 });
        await expect(page.getByTestId('coach-chat-messages')).toBeInViewport();
      }
      const input = await box(page.getByTestId('coach-chat-input'));
      const send = await box(page.getByTestId('coach-chat-send'));
      expect(Math.max(input.y + input.height, send.y + send.height)).toBeLessThanOrEqual(height - 15);
      expect(input.y).toBeGreaterThanOrEqual(23);
      await expect(page.getByTestId('coach-chat-input')).toHaveValue('Synthetic rotation draft');
    }
    await page.evaluate(() => {
      const r = document.documentElement;
      delete r.dataset.nativePlatform; delete r.dataset.nativeKeyboard; delete r.dataset.nativeOrientation;
      for (const key of ['--app-viewport-height', '--safe-area-inset-top', '--safe-area-inset-bottom', '--safe-area-inset-left', '--safe-area-inset-right']) r.style.removeProperty(key);
    });
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.locator('[data-mobile-bottom-nav]')).toBeVisible();
    await expect(page.getByTestId('coach-chat-input')).toHaveValue('Synthetic rotation draft');
  });

  test(`Coach wizard ${lang}: all steps, short viewport, scroll and modal isolation`, async ({ page, baseURL }) => {
    test.setTimeout(90000);
    await prepare(page, baseURL!, lang, false);
    await page.getByTestId('coach-start-first').click();
    const wizard = page.getByTestId('coach-wizard');
    await expect(wizard).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(wizard).toBeHidden();
    await expect(page.getByTestId('coach-start-first')).toBeFocused();
    await page.getByTestId('coach-start-first').click();
    await expect(wizard).toBeVisible();
    for (const [w, h] of [[1440, 900], [768, 1024], [360, 640], [844, 390], [360, 300]]) {
      await page.setViewportSize({ width: w, height: h });
      await expect.poll(async () => Math.round((await box(wizard)).height)).toBe(h);
      // Read all three rectangles in a single rendering frame. ResizeObserver
      // and visualViewport updates can settle between separate locator reads.
      await expect.poll(() => wizard.evaluate(el => {
        const a = el.querySelector('[data-testid="coach-wizard-header"]')!.getBoundingClientRect();
        const b = el.querySelector('[data-testid="coach-wizard-scroll"]')!.getBoundingClientRect();
        const c = el.querySelector('[data-testid="coach-wizard-footer"]')!.getBoundingClientRect();
        return a.bottom <= b.top + 1 && b.bottom <= c.top + 1 && b.height >= 47;
      })).toBe(true);
      await expect(page.getByTestId('coach-wizard-next')).toBeInViewport({ ratio: 1 });
      await noHorizontalOverflow(page);
    }
    await page.getByTestId('coach-focus-stress_management').click();
    await page.getByTestId('coach-wizard-next').click();
    const challengeInput = page.getByTestId('coach-wizard-challenge');
    const outcome = page.getByTestId('coach-wizard-outcome');
    await challengeInput.fill('Synthetic challenge only');
    await outcome.fill('Synthetic desired outcome');
    await page.setViewportSize({ width: 390, height: 420 });
    await page.evaluate(() => {
      const r = document.documentElement;
      r.dataset.nativePlatform = 'android';
      r.dataset.nativeKeyboard = 'open';
      r.dataset.nativeOrientation = 'portrait';
      r.style.setProperty('--app-viewport-height', '420px');
      r.style.setProperty('--safe-area-inset-top', '24px');
      r.style.setProperty('--safe-area-inset-bottom', '16px');
    });
    await expect.poll(async () => Math.round((await box(wizard)).y)).toBe(24);
    await expect.poll(async () => Math.round((await box(wizard)).height)).toBe(380);
    await outcome.focus();
    await outcome.scrollIntoViewIfNeeded();
    await expect(outcome).toBeInViewport();
    await expect(page.getByTestId('coach-wizard-next')).toBeInViewport({ ratio: 1 });
    await page.setViewportSize({ width: 844, height: 390 });
    await page.evaluate(() => {
      const r = document.documentElement;
      r.dataset.nativeOrientation = 'landscape';
      r.style.setProperty('--app-viewport-height', '390px');
      r.style.setProperty('--safe-area-inset-left', '12px');
      r.style.setProperty('--safe-area-inset-right', '24px');
    });
    await expect.poll(async () => Math.round((await box(wizard)).width)).toBe(808);
    await expect(challengeInput).toHaveValue('Synthetic challenge only');
    await expect(outcome).toHaveValue('Synthetic desired outcome');
    await page.getByTestId('coach-wizard-next').click();
    await page.evaluate(() => {
      const r = document.documentElement;
      delete r.dataset.nativePlatform; delete r.dataset.nativeKeyboard; delete r.dataset.nativeOrientation;
      for (const key of ['--app-viewport-height', '--safe-area-inset-top', '--safe-area-inset-bottom', '--safe-area-inset-left', '--safe-area-inset-right']) r.style.removeProperty(key);
    });
    const name = page.getByTestId('coach-wizard-title');
    await name.fill(title);
    await page.setViewportSize({ width: 768, height: 1024 });
    await expect(name).toHaveValue(title);
    await expect(page.getByTestId('coach-wizard-start')).toBeEnabled();
    await expect(page.getByTestId('coach-wizard-start')).toBeInViewport({ ratio: 1 });
    await page.getByTestId('coach-wizard-start').click();
    await expect(wizard).toBeHidden();
    await expect(page.getByTestId('coach-chat')).toBeVisible();
    await expect(page.getByTestId('coach-chat-messages')).toContainText(last);
    await checkGeometry(page, lang, 768, 1024);
  });
}

test('Coach restores history, draft and position after support and Android Back, Chat opens CBT once', async ({ page, baseURL }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await prepare(page, baseURL!, 'he', true);
  await page.getByRole('button', { name: 'פתיחת מפגש האימון ' + title, exact: true }).click();
  const input = page.getByTestId('coach-chat-input');
  const log = page.getByTestId('coach-chat-messages');
  const nav = page.locator('[data-mobile-bottom-nav]');
  const draft = 'טיוטת בדיקה למאמן בלבד';
  const sends: string[] = [];
  page.on('request', req => {
    if (req.method() === 'POST' && req.url().includes('/agents/conversations')) sends.push(req.url());
  });
  await expect(log).toContainText(last);
  await input.fill(draft);
  await expect.poll(() => log.evaluate(el => el.scrollTop)).toBeGreaterThan(400);
  await log.evaluate(el => { el.scrollTop = 150; });
  await expect.poll(() => log.evaluate(el => Math.round(el.scrollTop))).toBe(150);
  await page.getByTestId('coach-human-support').click();
  await expect(page.getByTestId('support-back')).toBeVisible();
  await page.getByTestId('support-back').click();
  await expect(log).toContainText(last);
  await expect(input).toHaveValue(draft);
  await expect.poll(() => log.evaluate(el => Math.round(el.scrollTop))).toBe(150);
  await nav.locator('a[href="/Journal"]').click();
  await expect(page).toHaveURL(/\/Journal$/);
  await expect(input).toHaveCount(0);
  const handled = await page.evaluate(() => !window.dispatchEvent(new CustomEvent('mindfulpath:back-request', { cancelable: true })));
  expect(handled).toBe(true);
  await expect(log).toContainText(last);
  await expect(input).toHaveValue(draft);
  await nav.locator('a[href="/Journal"]').click();
  await expect(page).toHaveURL(/\/Journal$/);
  await nav.locator('a[href="/Chat"]').click();
  await expect(page).toHaveURL(/\/Chat$/);
  await expect(page.getByTestId('therapist-chat-input')).toHaveValue('');
  const storage = await page.evaluate(() => JSON.stringify([Object.entries(localStorage), Object.entries(sessionStorage)]));
  expect(storage).not.toContain(draft);
  expect(sends).toEqual([]);
});

for (const lang of ['he', 'en']) {
  test(`Android Coach ${lang}: a short landscape keyboard needs no page scroll`, async ({ page, baseURL }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await prepare(page, baseURL!, lang, true);
    await page.getByRole('button', { name: (lang === 'he' ? 'פתיחת מפגש האימון ' : 'Open coaching session ') + title, exact: true }).click();
    const input = page.getByTestId('coach-chat-input');
    const log = page.getByTestId('coach-chat-messages');
    const send = page.getByTestId('coach-chat-send');
    const draft = 'First line\nשורה שנייה';
    await expect(log).toContainText(last);
    await input.fill(draft);
    for (const height of [162, 390]) {
      // Both a resized WebView and a keyboard which resizes only the visual viewport.
      await page.setViewportSize({ width: 768, height });
      await page.evaluate(() => {
        const root = document.documentElement;
        Object.assign(root.dataset, { nativePlatform: 'android', nativeKeyboard: 'open', nativeOrientation: 'landscape' });
        root.style.setProperty('--app-viewport-height', '162px');
        root.style.setProperty('--safe-area-inset-top', '27px');
        root.style.setProperty('--safe-area-inset-right', '44px');
        document.querySelector('#app-scroll-container')!.scrollTop = 0;
      });
      await expect.poll(() => page.locator('#app-scroll-container').evaluate(el => {
        const rect = (key: string) => el.querySelector('[data-testid="' + key + '"]')!.getBoundingClientRect();
        const messages = rect('coach-chat-messages');
        const field = rect('coach-chat-input');
        const button = rect('coach-chat-send');
        return messages.top >= 26 && messages.height >= 72 && messages.bottom <= field.top &&
          Math.max(field.bottom, button.bottom) <= 163 && button.height >= 44 && el.scrollTop === 0;
      })).toBe(true);
      await expect(input).toBeInViewport({ ratio: 1 });
      await expect(send).toBeInViewport({ ratio: 1 });
      await expect(page.getByTestId('coach-human-support')).toBeInViewport({ ratio: 1 });
      await expect(page.getByTestId('coach-action-toggle')).toBeInViewport({ ratio: 1 });
      await expect.poll(() => input.evaluate(el => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(1);
      await expect(input).toHaveValue(draft);
      await log.evaluate(el => { el.scrollTop = 0; });
      await expect(log.getByText(first, { exact: true })).toBeInViewport();
      await expect(send).toBeInViewport({ ratio: 1 });
    }
  });
}

test('Coach previews before a delayed read and waits for the new answer even without a socket', async ({ page, baseURL }) => {
  await prepare(page, baseURL!, 'he', true);
  await page.getByRole('button', { name: 'פתיחת מפגש האימון ' + title, exact: true }).click();
  const input = page.getByTestId('coach-chat-input');
  await expect(input).toBeEnabled();
  const prompt = 'שאלה קצרה לבדיקה';
  const posted = { role: 'user', id: 'u-new', content: prompt };
  const final = { role: 'assistant', id: 'a-new', content: 'תשובה חדשה לבדיקה', status: 'completed' };
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  let posts = 0;
  let reads = 0;
  await page.route('**/agents/conversations/**', async route => {
    if (route.request().method() === 'POST') {
      posts++;
      return route.fulfill({ json: posted });
    }
    await gate;
    reads++;
    const rows = [...messages, ...(posts ? [posted] : []), ...(reads >= 3 ? [final] : [])];
    return route.fulfill({ json: { id: session.agent_conversation_id, messages: rows } });
  });
  await input.fill(prompt);
  await page.getByTestId('coach-chat-send').click();
  const preview = page.getByTestId('chat-local-message');
  await expect(preview).toContainText(prompt);
  await expect(page.getByTestId('coach-loading')).toBeVisible();
  expect(posts).toBe(0);
  // In a 162px keyboard viewport the bubble's own status must stay visible.
  await page.setViewportSize({ width: 768, height: 162 });
  await page.evaluate(() => {
    const root = document.documentElement;
    Object.assign(root.dataset, { nativePlatform: 'android', nativeKeyboard: 'open', nativeOrientation: 'landscape' });
    root.style.setProperty('--app-viewport-height', '162px');
    root.style.setProperty('--safe-area-inset-top', '27px');
  });
  // On mobile WebKit, an immediate cross-orientation resize can leave the
  // old portrait layout in IntersectionObserver until the first paint.
  // Capture that paint without scrolling any element or changing the DOM.
  if (test.info().project.use.browserName === 'webkit') {
    await test.info().attach('coach-landscape-keyboard', {
      body: await page.screenshot({ scale: 'css' }), contentType: 'image/png',
    });
  }
  await expect(page.getByTestId('coach-chat')).toHaveCSS('flex-direction', 'row');
  await expect(preview.getByText(prompt, { exact: true })).toBeInViewport({ ratio: 1 });
  await expect(preview.getByRole('status')).toBeInViewport({ ratio: 1 });
  await expect(input).toBeInViewport({ ratio: 1 });
  // Simulate late reflow of older messages after the keyboard settles.
  // WebKit does not anchor our scroll position when the transcript grows.
  const log = page.getByTestId('coach-chat-messages');
  await log.evaluate(el => {
    el.style.overflowAnchor = 'none';
    (el.firstElementChild as HTMLElement).style.paddingTop = '280px';
  });
  await expect(preview.getByText(prompt, { exact: true })).toBeInViewport({ ratio: 1 });
  await expect(preview.getByRole('status')).toBeInViewport({ ratio: 1 });
  // An explicit scroll up to read an older message must still be respected.
  await log.evaluate(el => new Promise<void>(resolve => {
    el.addEventListener('scroll', () => resolve(), { once: true });
    el.scrollTop = 0;
  }));
  await expect(log.getByText(first, { exact: true })).toBeAttached();
  await expect(preview).not.toBeInViewport();
  await log.evaluate(el => new Promise<void>(resolve => {
    (el.firstElementChild as HTMLElement).style.paddingTop = '';
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
  }));
  await expect(log.getByText(first, { exact: true })).toBeInViewport();
  await log.evaluate(el => { el.scrollTop = el.scrollHeight; });
  await expect(preview.getByRole('status')).toBeInViewport({ ratio: 1 });
  await page.evaluate(() => {
    const root = document.documentElement;
    root.dataset.nativeKeyboard = 'closed';
    root.style.removeProperty('--app-viewport-height');
  });
  await page.setViewportSize({ width: 390, height: 844 });
  release();
  await expect(preview).toHaveCount(0, { timeout: 8000 });
  await expect(page.getByTestId('coach-loading')).toBeVisible();
  await expect(page.getByTestId('coach-chat-messages')).toContainText(final.content, { timeout: 8000 });
  await expect(page.getByTestId('coach-loading')).toHaveCount(0);
  await expect(page.getByText(prompt, { exact: true })).toHaveCount(1);
  expect(posts).toBe(1);
});

test('Coach with saved sessions keeps one mobile start button and access to human support', async ({ page, baseURL }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await prepare(page, baseURL!, 'en', true);
  const hub = page.getByTestId('coach-page');
  await expect(hub.getByRole('button', { name: 'Open coaching session ' + title, exact: true })).toBeVisible();
  const start = hub.getByRole('button', { name: /^start new session$/i });
  await expect(start).toHaveCount(1);
  await expect(hub.locator('header').getByRole('button', { name: /^start new session$/i })).toBeVisible();
  await start.click();
  await expect(page.getByTestId('coach-wizard')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('coach-wizard')).toBeHidden();
  await page.getByTestId('persistent-human-support').click();
  await expect(page.getByTestId('support-back')).toBeVisible();
});
