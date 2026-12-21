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
