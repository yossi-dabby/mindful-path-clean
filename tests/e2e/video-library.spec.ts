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
    if (req.method() === 'GET') return route.fulfill({ json: values });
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
    if (/^\/library-v1\/covers[0-3]\.json$/.test(url.pathname)) return route.fulfill({ json: {}, headers });
    media.push(url.pathname);
    return route.fulfill({ status: 403, headers });
  });
  return { rows, media };
}

test('a member sees 3 series of 7, resumes only their own progress and can find all 17 originals', async ({ page }) => {
  const { media } = await member(page);
  await page.goto('/Videos');
  await expect(page.locator('a[href*="series="]')).toHaveCount(3);
  await expect(page.locator('a[href$="film=MP08"]')).toContainText('Continue watching');
  await expect(page.locator('a[href*="pilot="],a[href*="videoUrl="]')).toHaveCount(0);
  await page.locator('a[href$="series=2"]').click();
  await expect(page.locator('article[data-film]')).toHaveCount(7);
  await expect(page.locator('[data-film=MP08]')).toContainText('01:30');
  await page.goto('/Videos?view=episodes');
  await expect(page.locator('article[data-film]')).toHaveCount(21);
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
  await page.goto('/VideoPlayer?film=MP22&videoUrl=fake');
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
