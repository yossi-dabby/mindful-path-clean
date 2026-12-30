import { expect, test, type Page } from '@playwright/test';
import { mockApi } from '../helpers/ui';

async function member(page: Page, language = 'en') {
  await mockApi(page);
  await page.addInitScript(language => {
    localStorage.setItem('base44_access_token', 'synthetic-test-only');
    localStorage.setItem('language', language);
  }, language);
  const owner = 'test@example.com';
  const rows: Record<string, any[]> = {
    Playlist: [], PlaylistVideo: [],
    Video: [{ id: 'old', title: 'Tame Your Worries', videoUrl: 'https://example.invalid/Tame%20Your%20Worries.mp4' }],
    VideoProgress: [
      { id: 'one', video_id: 'MP08', progress: 50, created_by: owner },
      { id: 'two', video_id: 'MP01', progress: 90, created_by: 'someone-else@example.com', last_watched_at: '2026-10-01' },
      { id: 'three', video_id: 'old', progress: 100, completed: true, created_by: owner },
    ],
  };
  await page.route(/\/entities\/(PlaylistVideo|Playlist|Video|VideoProgress)(?:[/?]|$)/, route => {
    const req = route.request();
    const [name, id] = new URL(req.url()).pathname.split('/entities/')[1].split('/');
    const values = rows[name];
    if (req.method() === 'GET') {
      const query = JSON.parse(new URL(req.url()).searchParams.get('q') || '{}');
      return route.fulfill({ json: name === 'VideoProgress'
        ? values.filter(row => Object.keys(query).every(key => row[key] === query[key])) : values });
    }
    if (req.method() === 'DELETE') {
      rows[name] = values.filter(row => row.id !== id);
      return route.fulfill({ json: {} });
    }
    const row = req.method() === 'POST' ? { id: name + values.length, created_by: owner } : values.find(r => r.id === id);
    Object.assign(row, req.postDataJSON());
    if (req.method() === 'POST') values.push(row);
    return route.fulfill({ json: row });
  });
  const media: string[] = [];
  await page.route('https://media.mindful-path.me/**', route => {
    const req = route.request();
    const headers = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization' };
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    const url = new URL(req.url());
    expect(req.headers().authorization).toBe('Bearer synthetic-test-only');
    expect(url.search).toBe('');
    if (/^\/library-v1\/covers(?:[0-9]|10)\.json$/.test(url.pathname)) return route.fulfill({ json: {}, headers });
    media.push(url.pathname);
    return route.fulfill({ status: 403, headers });
  });
  return { rows, media };
}

test('a member sees 8 series of 7, resumes only their own progress and can find all 17 originals', async ({ page }) => {
  const { media } = await member(page);
  await page.goto('/Videos');
  await expect(page.locator('a[href*="series="]')).toHaveCount(8);
  await expect(page.locator('a[href$="film=MP08"]')).toContainText('Continue watching');
  await expect(page.locator('a[href*="pilot="],a[href*="videoUrl="]')).toHaveCount(0);
  await page.locator('a[href$="series=2"]').click();
  await expect(page.locator('article[data-film]')).toHaveCount(7);
  await expect(page.locator('[data-film=MP08]')).toContainText('01:30');
  await page.goto('/Videos?view=episodes');
  await expect(page.locator('article[data-film]')).toHaveCount(56);
  await page.locator('a[href$="filter=3"]').click();
  await expect(page.locator('article[data-film]')).toHaveCount(7);
  await page.locator('a[href$="view=more"]').click();
  await expect(page.locator('article[data-film]')).toHaveCount(17);
  await expect(page.locator('[data-film=CB17]')).toContainText('Watched');
  const search = page.getByTestId('library-page-header').getByRole('searchbox');
  await search.fill('MP21');
  await expect(page.locator('article[data-film]')).toHaveCount(1);
  await expect(page.locator('[data-film=MP21] a')).toHaveAttribute('href', /film=MP21$/);
  expect(media).toEqual([]);
});

test('Cora tutorials have their own queue, translated titles and bookmark identities', async ({ page }) => {
  const { rows, media } = await member(page, 'he');
  await page.goto('/Videos');
  await page.getByRole('link', { name: /דקה עם קורה/ }).click();
  await expect(page.locator('article[data-film]')).toHaveCount(10);
  await expect(page.getByRole('link', { name: /חזרה לספריית הוו?ידאו/ })).toHaveCount(1);
  const eight = page.locator('[data-film=TC08]');
  await expect(eight).toContainText('מצב הרוח השבועי');
  await expect(eight).toContainText('הדרכה 08');
  await expect(eight).not.toContainText('פרק 08');
  await eight.locator('button[aria-pressed]').click();
  await expect(eight.locator('button[aria-pressed]')).toHaveAttribute('aria-pressed', 'true');
  expect(rows.PlaylistVideo.map(row => row.video_id)).toEqual(['TC08']);
  expect(media).toEqual([]);
  await eight.getByRole('link').click();
  await expect(page.getByTestId('library-page-header')).toContainText('הדרכה 08');
  await expect(page.locator('a[href$="film=TC09"]')).toBeVisible();
  await expect(page.locator('a[href$="film=TC07"]')).toBeVisible();
  await expect(page.locator('a[href$="MoodTracker"]').first()).toBeVisible();
  await expect.poll(() => media).toContain('/library-v1/TC08.mp4');
  await page.locator('a[href$="view=tutorials"]').first().click();
  await expect(page.locator('[data-film=TC08]')).toBeVisible();
});

test('saving is opt-in, survives reload and removes only the selected link', async ({ page }) => {
  const { rows } = await member(page, 'he');
  await page.goto('/Videos?series=1');
  const button = page.locator('[data-film=MP01] button[aria-pressed]');
  await expect(button).toBeEnabled();
  await expect(page.locator('[lang=he][dir=rtl]').filter({ has: button }).first()).toBeVisible();
  expect(rows.Playlist).toHaveLength(0);
  await button.click();
  await expect(button).toHaveAttribute('aria-pressed', 'true');
  await expect(button).toBeEnabled();
  expect(rows.Playlist).toHaveLength(1);
  expect(rows.PlaylistVideo[0].video_id).toBe('MP01');
  await page.goto('/Videos?view=saved');
  await expect(page.locator('article[data-film]')).toHaveCount(1);
  await button.click();
  await expect(page.locator('article[data-film]')).toHaveCount(0);
  expect(rows.PlaylistVideo).toHaveLength(0);
  expect(rows.Playlist[0].video_count).toBe(0);
});

test('only a requested film opens, rejects arbitrary IDs and keeps retry inside the library', async ({ page }) => {
  const { media } = await member(page);
  await page.goto('/VideoPlayer?film=MP57&videoUrl=fake');
  await expect(page.getByRole('alert')).toBeVisible();
  expect(media).toEqual([]);
  await page.goto('/Videos?view=more');
  await page.locator('[data-film=CB01] a').click();
  await expect(page.getByRole('alert')).toContainText('Video unavailable');
  expect(media).toEqual(['/library-v1/CB01.mp4']);
  await page.getByRole('alert').getByRole('button').click();
  await expect.poll(() => media.length).toBe(2);
  await page.locator('a[href$="view=more"]').click();
  await expect(page.locator('article[data-film]')).toHaveCount(17);
  await page.goto('/VideoPlayer?film=MP08');
  await expect(page.getByRole('alert')).toContainText('Video unavailable');
  expect(media).toEqual(['/library-v1/CB01.mp4','/library-v1/CB01.mp4','/library-v1/MP08.mp4']);
  await expect(page.locator('video')).toHaveCount(0);
});

test('the hero, card and list agree on MP21 and topics open in context', async ({ page }) => {
  const { rows, media } = await member(page, 'he');
  rows.VideoProgress.push({ id: 'last', video_id: 'MP21', progress: 4, created_by: 'test@example.com',
    last_watched_at: '2026-12-01' });
  await page.goto('/Videos');
  await expect(page.getByText(/83 סרטונים/)).toBeVisible();
  const hero = page.locator('section').filter({ has: page.locator('a[href$="film=MP21"]') });
  await expect(hero).toContainText('00:07 / 03:00');
  await expect(hero.locator('[style*="width: 4%"]')).toHaveCount(1);
  await expect(page.locator('a[href$="series=3"]')).toContainText('00:07');
  await expect(page.locator('a[href*="view=more&topic="]')).toHaveCount(3);
  await page.locator('a[href$="series=3"]').click();
  await expect(page.locator('[data-film=MP21]')).toContainText('00:07');
  await page.goto('/Videos');
  await page.locator('a[href$="topic=2"]').click();
  await expect(page.locator('article[data-film]')).toHaveCount(6);
  await expect(page.getByText('0', { exact: true })).toHaveCount(0);
  await expect(page.locator('[data-film=CB04] img')).toBeVisible();
  expect(media).toEqual([]);
  await page.locator('[data-film=CB04] a').click();
  await expect(page.locator('a[href$="film=MP08"]')).toContainText('עובדה או פרשנות');
  await expect(page.locator('a[href$="film=CB03"]')).toHaveCount(0);
  await page.locator('a[href$="topic=2"]').click();
  await expect(page.locator('article[data-film]')).toHaveCount(6);
  rows.VideoProgress.push({ id: 'continue', video_id: 'CB04', progress: 50,
    created_by: 'test@example.com', last_watched_at: '2026-12-02' });
  await page.goto('/Videos');
  await expect(page.locator('section').filter({ has: page.locator('a[href$="film=CB04"]') }))
    .toContainText('01:02 / 02:05');
});

test('caption retry leaves the movie open and language or off survives a change of film', async ({ page }) => {
  await member(page);
  // The tiny WebM fixture exercises the buffered fallback. Do not feed it to the MP4 parser.
  await page.addInitScript(() => Object.defineProperty(window, "MediaSource", { value: undefined }));
  const movies: string[] = [];
  const tracks: string[] = [];
  let release: () => void;
  const gate = new Promise<void>(done => { release = done; });
  await page.route('https://media.mindful-path.me/**', async route => {
    const req = route.request();
    const path = new URL(req.url()).pathname;
    const headers = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization' };
    if (req.method() === 'OPTIONS') return route.fulfill({ headers, status: 204 });
    if (path.endsWith('.json')) return route.fulfill({ headers, json: {} });
    if (path.endsWith('.vtt')) {
      tracks.push(path);
      if (tracks.length === 1) {
        await gate;
        return route.fulfill({ headers, status: 503 });
      }
      return route.fulfill({ headers, contentType: 'text/vtt', body: 'WEBVTT\n\n00:00:00.000 --> 00:00:01.000\nTest\n' });
    }
    movies.push(path);
    return route.fulfill({ headers, contentType: 'video/mp4', path: 'tests/fixtures/stage5/sample.webm' });
  });
  await page.goto('/VideoPlayer?film=MP08');
  const menu = page.locator('.mp-controls select');
  await menu.selectOption('de');
  await expect(page.getByText('Loading subtitles…')).toBeVisible();
  release!();
  await page.getByRole('alert').getByRole('button', { name: 'Retry' }).click();
  await expect(page.locator('video track[srclang=de]')).toHaveCount(1);
  await expect(page.getByText('Loading subtitles…')).toHaveCount(0);
  expect(movies).toHaveLength(1);
  await page.locator('a[href$="film=CB04"]').click();
  await expect(page.locator('video')).toBeVisible();
  await expect(menu).toHaveValue('de');
  await expect(page.locator('video')).toHaveCSS('aspect-ratio', '9 / 16');
  const rate = () => page.locator('video').evaluate((v: HTMLVideoElement) => v.playbackRate);
  await expect.poll(rate).toBeCloseTo(0.95, 4);
  await expect(page.locator('video')).toHaveJSProperty('preservesPitch', true);
  await expect(page.locator('video track[srclang=de]')).toHaveCount(1);
  const band = page.locator('.mp-caption');
  await expect(band).toBeVisible();
  await expect.poll(() => page.locator('video track').evaluate((t: HTMLTrackElement) => t.readyState)).toBe(2);
  await expect.poll(() => page.locator('video track').evaluate((t: HTMLTrackElement) => t.track.mode)).toBe('hidden');
  // Seek into the one-second fixture. A paused video at t=0 may not yet
  // have fired cuechange, even when the track has already parsed.
  await page.locator('video').evaluate((video: HTMLVideoElement) => { video.currentTime = 0.4; });
  await expect(band).toContainText('Test');
  for (const code of ['he', 'es', 'fr', 'it', 'pt', 'de']) {
    await menu.selectOption(code);
    await expect(band).toHaveAttribute('lang', code);
    await expect(band).toHaveAttribute('dir', code === 'he' ? 'rtl' : 'ltr');
    await expect(page.locator('video track')).toHaveCount(1);
    await expect(band).toContainText('Test');
  }
  expect(movies).toEqual(['/library-v1/MP08.mp4', '/library-v1/CB04.mp4']);
  await expect.poll(() => band.evaluate(el => el.getBoundingClientRect().top >=
    el.parentElement!.querySelector('video')!.getBoundingClientRect().bottom)).toBe(true);
  await expect(page.locator('body')).not.toContainText('English only');
  expect(await rate()).toBeCloseTo(0.95, 4);
  await page.goto('/VideoPlayer?film=MP09');
  await expect.poll(rate).toBe(1);
  await expect(menu).toHaveValue('de');
  await expect(page.locator('video track[srclang=de]')).toHaveCount(1);
  await menu.selectOption('');
  await page.reload();
  await expect(menu).toHaveValue('');
  await expect(page.locator('video track')).toHaveCount(0);
  expect(tracks).toEqual(['/library-v1/MP08.de.vtt', '/library-v1/MP08.de.vtt',
    ...['de', 'he', 'es', 'fr', 'it', 'pt'].map(code => '/library-v1/CB04.' + code + '.vtt'),
    '/library-v1/MP09.de.vtt']);
});

test('later series keep real runtimes, return context and the worry game', async ({ page }) => {
  await member(page);
  await page.goto('/Videos?series=6');
  await expect(page.locator('article[data-film]')).toHaveCount(7);
  await expect(page.locator('[data-film=MP36]')).toContainText('02:24');
  await expect(page.getByText(/19:12/)).toBeVisible();
  await page.goto('/Videos?series=8');
  await page.locator('[data-film=MP56] a').click();
  await expect(page.locator('a[href$="film=MP55"]')).toBeVisible();
  await expect(page.locator('a[href$="film=MP57"]')).toHaveCount(0);
  await expect(page.locator('a[href$="series=8"]').first()).toBeVisible();
  await page.goto('/VideoPlayer?film=MP38');
  await expect(page.locator('a[href$="game=worry-time"]')).toBeVisible();
});

for (const language of ['en', 'he', 'es', 'fr', 'de', 'it', 'pt']) {
  test('series eight fits the viewport and opens the final episode in ' + language, async ({ page }) => {
    await member(page, language);
    await page.goto('/Videos?series=8');
    await expect(page.locator('[data-film=MP56]')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
    await page.locator('[data-film=MP56] a').click();
    await expect(page.locator('[data-testid="library-page-header"] h1')).toBeVisible();
    await expect(page.locator('a[href$="film=MP55"]')).toBeVisible();
    await expect(page.locator('a[href$="film=MP57"]')).toHaveCount(0);
  });
}

test('a backward seek keeps the watched bar on the library, collection and episode', async ({ page }) => {
  const { rows } = await member(page);
  const row = rows.VideoProgress[0];
  Object.assign(row, { progress: 75, resume_fraction: 0.21 });
  await page.goto('/Videos');
  const hero = page.locator('section').filter({ has: page.locator('a[href$="film=MP08"]') });
  const collection = page.locator('a[href$="series=2"]');
  for (const card of [hero, collection]) {
    await expect(card).toContainText('00:37');
    await expect(card.locator('[style*="width: 75%"]')).toHaveCount(1);
  }
  await collection.click();
  const episode = page.locator('[data-film=MP08]');
  await expect(episode).toContainText('00:37');
  await expect(episode.locator('[style*="width: 75%"]')).toHaveCount(1);
  row.resume_fraction = 0;
  await page.reload();
  await expect(episode).toContainText('00:00');
  await expect(episode.locator('[style*="width: 75%"]')).toHaveCount(1);
});

test('paused seeks persist on reload in both directions without losing watched progress', async ({ page }) => {
  const { rows } = await member(page);
  await page.route('https://media.mindful-path.me/**', route => {
    const headers = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization' };
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    if (route.request().url().endsWith('.mp4')) {
      return route.fulfill({ headers, contentType: 'video/mp4', path: 'tests/fixtures/stage5/sample.webm' });
    }
    return route.fulfill({ headers, json: {} });
  });
  await page.goto('/VideoPlayer?film=MP08');
  const video = page.locator('video');
  const position = () => video.evaluate((v: HTMLVideoElement) => v.paused && !v.seeking ? v.currentTime / v.duration : -1);
  await expect.poll(position).toBeCloseTo(0.5, 2);
  const row = rows.VideoProgress[0];
  expect(row.resume_fraction).toBeUndefined();
  for (const target of [0.753, 0.213, 0]) {
    await video.evaluate((v: HTMLVideoElement, fraction) => { v.currentTime = v.duration * fraction; }, target);
    await expect.poll(() => row.resume_fraction ?? -1).toBeCloseTo(target, 3);
    expect(row.progress).toBe(75);
    await page.reload();
    await expect.poll(position).toBeCloseTo(target, 3);
  }
});

test('a preview handoff stops before media on a mismatch and opens the same film for the matching member', async ({ page }) => {
  const { media } = await member(page);
  await page.goto('/VideoPlayer?film=MP08&fromPreview=1');
  await expect(page.getByText(/Sign in to the same account/)).toBeVisible();
  const fragment = await page.evaluate(async () => {
    const nonce = '01234567-89ab-4cde-8abc-0123456789ab';
    const bytes = new TextEncoder().encode(JSON.stringify(['viewer-v1', nonce, 'MP08', 'test-user-123']));
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    return '#' + nonce + '.' + Array.from(new Uint8Array(digest), n => n.toString(16).padStart(2, '0')).join('');
  });
  await page.goto('/VideoPlayer?film=MP09&fromPreview=1' + fragment);
  await expect(page.getByText(/Sign in to the same account/)).toBeVisible();
  expect(media).toEqual([]);
  await page.goto('/VideoPlayer?film=MP08&fromPreview=1' + fragment);
  await expect.poll(() => media.includes('/library-v1/MP08.mp4')).toBe(true);
  await expect(page.locator('a[href*="media.mindful-path.me"]')).toHaveCount(0);
});

test('MP36 waits for the saved mood and preserves unedited fields on submission', async ({ page }) => {
  await member(page);
  const saved = { id: 'today', mood: 'good', energy_level: 'high', stress_level: 2, notes: 'Synthetic mood note' };
  const writes: { path: string, data: unknown }[] = [];
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  await page.route(/\/entities\/MoodEntry(?:[/?]|$)/, async route => {
    const req = route.request();
    const url = new URL(req.url());
    if (req.method() === 'GET') {
      const { date } = JSON.parse(url.searchParams.get('q') || '{}');
      if (!date) return route.fallback();
      await gate;
      return route.fulfill({ json: [{ ...saved, date }] });
    }
    writes.push({ path: url.pathname, data: req.postDataJSON() });
    return route.fulfill({ json: { ...saved, ...req.postDataJSON() } });
  });
  await page.goto('/VideoPlayer?film=MP36');
  const reading = page.waitForRequest(req => {
    const url = new URL(req.url());
    return url.pathname.endsWith('/entities/MoodEntry') && !!JSON.parse(url.searchParams.get('q') || '{}').date;
  });
  await page.locator('aside a[href="/Home"]').click();
  await reading;
  const notes = page.locator('#home-checkin-notes');
  try {
    await expect(page.getByTestId('daily-path')).toBeAttached();
    expect(await notes.count()).toBe(0);
  } finally {
    release();
  }
  await expect(notes).toHaveValue(saved.notes);
  await expect(page.locator('#home-checkin-energy')).toHaveValue('high');
  await expect(page.locator('#home-checkin-stress')).toHaveValue('2');
  const dialog = page.getByRole('dialog').filter({ has: notes });
  await dialog.getByRole('button', { name: 'Okay', exact: true }).click();
  await dialog.getByRole('button', { name: 'Save check-in', exact: true }).click();
  await expect.poll(() => writes.length).toBe(1);
  expect(writes[0].path).toMatch(/\/MoodEntry\/today$/);
  expect(writes[0].data).toMatchObject({ mood: 'okay', notes: saved.notes, energy_level: 'high', stress_level: 2 });
});

test('MP36 waits through a mood read failure and opens a new check-in after a successful empty retry', async ({ page }) => {
  await member(page);
  let failed = true;
  await page.route(/\/entities\/MoodEntry(?:[/?]|$)/, route => {
    const url = new URL(route.request().url());
    if (!JSON.parse(url.searchParams.get('q') || '{}').date) return route.fallback();
    return failed ? route.fulfill({ status: 503, json: { message: 'Synthetic failure' } }) : route.fulfill({ json: [] });
  });
  await page.goto('/VideoPlayer?film=MP36');
  await page.locator('aside a[href="/Home"]').click();
  const retry = page.getByRole('alert').filter({ hasText: 'Some of your activity could not be loaded' })
    .getByRole('button', { name: 'Retry', exact: true });
  await expect(retry).toBeVisible({ timeout: 15000 });
  await expect(page.locator('#home-checkin-notes')).toHaveCount(0);
  failed = false;
  await retry.click();
  await expect(page.locator('#home-checkin-notes')).toHaveValue('');
  await expect(page.locator('#home-checkin-energy')).toHaveValue('moderate');
});

test('a cold video library does not recommend the first film before progress arrives', async ({ page }) => {
  test.setTimeout(60000);
  const { rows, media } = await member(page, 'he');
  Object.assign(rows.VideoProgress[0], { video_id: 'MP39', progress: 75, resume_fraction: 0 });
  let release!: () => void;
  const wait = new Promise<void>(resolve => { release = resolve; });
  await page.route(/\/entities\/VideoProgress(?:[/?]|$)/, async route => {
    await wait;
    await route.fallback();
  });
  const hero = page.locator('section a[href*="film="]');
  const request = page.waitForRequest(/\/entities\/VideoProgress(?:[/?]|$)/);
  await page.goto('/Videos');
  await request;
  try {
    const season = page.locator('a[href$="series=6"]');
    await expect(season).toBeVisible();
    await expect(hero).toHaveCount(0);
    await expect(season).toHaveAttribute('aria-busy', 'true');
    await season.click();
    const episode = page.locator('[data-film=MP39]');
    await expect(episode).toBeVisible();
    await expect(hero).toHaveCount(0);
    await expect(episode).toHaveAttribute('aria-busy', 'true');
    await expect(episode.locator('a')).toHaveAttribute('href', /film=MP39$/);
  } finally {
    release();
  }
  await expect(hero).toHaveAttribute('href', /film=MP39$/);
  const episode = page.locator('[data-film=MP39]');
  await expect(episode).not.toHaveAttribute('aria-busy', 'true');
  await expect(episode).toContainText('00:00');
  await expect(episode.locator('[style*="width: 75%"]')).toHaveCount(1);
  expect(media).toEqual([]);
});

test('a failed first history read offers a retry, never a default resume action', async ({ page }) => {
  const { rows, media } = await member(page);
  let failed = true;
  await page.route(/\/entities\/VideoProgress(?:[/?]|$)/, route => failed
    ? route.fulfill({ status: 503, json: { message: 'Synthetic failure' } })
    : route.fallback());
  await page.goto('/Videos');
  const retry = page.getByRole('alert').getByRole('button', { name: 'Try again', exact: true });
  await expect(retry).toBeVisible({ timeout: 15000 });
  const hero = page.locator('section a[href*="film="]');
  await expect(hero).toHaveCount(0);
  await expect(page.locator('a[href$="series=2"]')).toBeVisible();
  failed = false;
  await retry.click();
  await expect(hero).toHaveAttribute('href', /film=MP08$/);
  rows.VideoProgress = [];
  await page.reload();
  await expect(hero).toHaveAttribute('href', /film=MP01$/);
  expect(media).toEqual([]);
});

for (const [language, tutorial, episode] of [['he', 'הדרכה 08', 'פרק 08'], ['en', 'Tutorial 08', 'Episode 08']]) {
  test('search and player distinguish tutorial 08 from episode 08 in ' + language, async ({ page }) => {
    await member(page, language);
    await page.goto('/Videos');
    const header = page.getByTestId('library-page-header');
    const search = header.getByRole('searchbox');
    for (const [query, id, duration] of [[tutorial, 'TC08', '00:21'], [episode, 'MP08', '03:00']]) {
      await search.fill(query);
      const cards = page.locator('article[data-film]');
      await expect(cards).toHaveCount(1);
      await expect(cards).toHaveAttribute('data-film', id);
      await expect(cards).toContainText(duration);
      await cards.getByRole('link').click();
      await expect(header).toContainText(query);
      await expect(page).toHaveURL(new RegExp('film=' + id));
      await page.goBack();
      await expect(search).toBeVisible();
    }
  });
}

async function openCaptionFixture(page: Page, language = 'en') {
  await member(page, language);
  await page.addInitScript(() => Object.defineProperty(window, 'MediaSource', { value: undefined }));
  await page.route('https://media.mindful-path.me/**', route => {
    const req = route.request();
    const path = new URL(req.url()).pathname;
    const headers = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization' };
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    if (path.endsWith('.json')) return route.fulfill({ headers, json: {} });
    if (path.endsWith('.vtt')) return route.fulfill({ headers, contentType: 'text/vtt',
      body: 'WEBVTT\n\n00:00:00.100 --> 00:00:00.350\nFirst\n\n00:00:00.600 --> 00:00:00.950\nSecond\n' });
    return route.fulfill({ headers, contentType: 'video/mp4', path: 'tests/fixtures/stage5/sample.webm' });
  });
  await page.goto('/VideoPlayer?film=MP01');
}

for (const [device, width, height] of [['mobile', 390, 844], ['desktop', 1920, 959], ['tablet', 768, 1024]] as const) {
  test('a paused ' + device + ' player updates English captions even without cuechange', async ({ page }) => {
    await page.setViewportSize({ width, height });
    await openCaptionFixture(page);
    await page.locator('.mp-controls select').selectOption('en');
    const video = page.locator('video');
    const band = page.locator('.mp-caption');
    const track = video.locator('track[srclang=en]');
    await expect.poll(() => track.evaluate((t: HTMLTrackElement) => t.readyState)).toBe(2);
    await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.readyState)).toBeGreaterThan(0);
    await expect(band).toBeVisible();
    await expect.poll(() => track.evaluate((t: HTMLTrackElement) => t.track.mode)).toBe('hidden');
    await track.evaluate((t: HTMLTrackElement) => { t.track.oncuechange = null; });
    for (const [seconds, expected] of [[0.2, 'First'], [0.8, 'Second'], [0.5, ''], [0.2, 'First']] as const) {
      await video.evaluate((v: HTMLVideoElement, time) => { v.currentTime = time; }, seconds);
      await expect(band).toHaveText(expected);
      await expect(video).toHaveJSProperty('paused', true);
    }
    await page.locator('.mp-controls select').selectOption('');
    await expect(band).toHaveCount(0);
    await expect(video.locator('track')).toHaveCount(0);
  });
}

test('Hebrew default, explicit Italian, reset and a blocked fullscreen request keep playback intact', async ({ page }) => {
  await openCaptionFixture(page, 'he');
  const menu = page.locator('.mp-controls select');
  await expect(menu).toHaveValue('he');
  await menu.selectOption('it');
  await page.reload();
  await expect(menu).toHaveValue('it');
  await page.getByRole('button', { name: 'חזרה לברירת המחדל של הכתוביות' }).click();
  await expect(menu).toHaveValue('he');
  await page.reload();
  await expect(menu).toHaveValue('he');
  await expect(page.locator('.mp-caption')).toHaveAttribute('dir', 'rtl');
  const video = page.locator('video');
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.readyState)).toBeGreaterThan(0);
  await video.evaluate((v: HTMLVideoElement) => {
    v.currentTime = 0.25;
    v.parentElement!.requestFullscreen = async () => { throw new Error('blocked'); };
    Object.defineProperty(document, 'fullscreenEnabled', { value: true, configurable: true });
  });
  await page.getByTestId('player-screen').click();
  await expect(page.getByText('לא ניתן לפתוח כאן מסך מלא.')).toBeVisible();
  await expect(video).toHaveJSProperty('paused', true);
  await expect(page.locator('.mp-caption')).toHaveText('First');
  await expect(menu).toHaveValue('he');
});

test('a video-only fullscreen transition uses native cues and restores the caption band on return', async ({ page }) => {
  await openCaptionFixture(page, 'he');
  const video = page.locator('video');
  const track = video.locator('track');
  await expect.poll(() => track.evaluate((t: HTMLTrackElement) => t.readyState)).toBe(2);
  await video.evaluate((v: HTMLVideoElement) => {
    Object.defineProperty(document, 'fullscreenEnabled', { value:false, configurable:true });
    Object.defineProperty(v, 'webkitSupportsFullscreen', { value:true, configurable:true });
    Object.defineProperty(v, 'webkitEnterFullscreen', { value:() => v.dispatchEvent(new Event('webkitbeginfullscreen')) });
    v.currentTime = 0.25;
  });
  const mode = () => track.evaluate((t: HTMLTrackElement) => t.track.mode);
  await expect(page.locator('.mp-caption')).toHaveText('First');
  await page.getByTestId('player-screen').click();
  await expect.poll(mode).toBe('showing');
  await expect(page.locator('.mp-caption')).toHaveText('');
  await video.evaluate((v: HTMLVideoElement) => { v.currentTime = 0.75; v.dispatchEvent(new Event('webkitendfullscreen')); });
  await expect.poll(mode).toBe('hidden');
  await expect(page.locator('.mp-caption')).toHaveText('Second');
});
