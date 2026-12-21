import { expect, test } from '@playwright/test';
import { mockApi } from '../helpers/ui';

test('video cards keep their label and a local cover when the original cannot load', async ({ page }) => {
  await mockApi(page);
  const fallback = '/art/botanical/garden-path-v2.webp';
  const valid = '/art/botanical/landscape.svg';
  const broken = '/test/unavailable-cover.png';
  const videos = [broken, '', valid].map((thumbnailUrl, i) => ({
    id: 'clip' + i, title: 'Test film ' + i, thumbnailUrl, videoUrl: '/test/clip.mp4'
  }));
  for (const [name, json] of Object.entries({
    Video: videos,
    Playlist: [{ id: 'testlist', name: 'Test list' }],
    PlaylistVideo: videos.map(({ id }, position) => ({ video_id: id, playlist_id: 'testlist', position }))
  })) {
    await page.route(new RegExp('/entities/' + name + '(?:[?]|$)'), r => r.fulfill({ json }));
  }
  await page.route('**' + broken, r => r.fulfill({ status: 404 }));
  for (const route of ['/Videos', '/PlaylistDetail?id=testlist']) {
    await page.goto(route);
    for (const [i, video] of videos.entries()) {
      const image = page.getByRole('img', { name: video.title, exact: true });
      await expect(image).toHaveAttribute('src', i === 2 ? valid : fallback);
      await expect.poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
    }
  }
});

test('a slow cover displays local artwork until the original loads', async ({ page }) => {
  await mockApi(page);
  const slow = '/test/slow-cover.svg';
  const valid = '/art/botanical/landscape.svg';
  const title = 'Slow cover';
  await page.route(/\/entities\/Video(?:[?]|$)/, route => route.fulfill({
    json: [{ id: 'slow', title, thumbnailUrl: slow, videoUrl: '/test/clip.mp4' }]
  }));
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  await page.route('**' + slow, async route => {
    await gate;
    await route.fulfill({ contentType: 'image/svg+xml', path: 'public' + valid });
  });
  const image = page.getByRole('img', { name: title, exact: true });
  try {
    await page.goto('/Videos', { waitUntil: 'domcontentloaded' });
    await expect(image).toHaveCSS('background-image', /garden-path-v2\.webp/);
    await expect(image).toHaveJSProperty('complete', false);
  } finally {
    release();
  }
  await expect(image).toHaveCSS('background-image', 'none');
  await expect(image).toHaveAttribute('src', slow);
  await expect.poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
});
