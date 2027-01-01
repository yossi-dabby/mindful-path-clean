import { test, expect } from '@playwright/test';
import { mockApi, setupHebrewMode, spaNavigate } from '../helpers/ui';

async function assertNoHorizontalOverflow(page: any) {
  const sizes = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    scroll: document.documentElement.scrollWidth
  }));
  expect(sizes.scroll).toBeLessThanOrEqual(sizes.viewport + 1);
}

test.describe('Community responsive and localized experience', () => {
  test.beforeEach(async ({ page }) => {
    await mockApi(page);
  });

  test('fits forum, groups and progress at tablet width', async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 1024 });
    await spaNavigate(page, '/Community');
    await expect(page.getByTestId('community-page')).toBeVisible({ timeout: 15000 });
    await assertNoHorizontalOverflow(page);

    for (const tabName of [/groups/i, /progress/i, /forum/i]) {
      await page.getByRole('tab', { name: tabName }).click();
      await assertNoHorizontalOverflow(page);
    }
  });

  test('renders the Community post flow in Hebrew and closes with Escape', async ({ page }) => {
    await setupHebrewMode(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await spaNavigate(page, '/Community');

    const community = page.getByTestId('community-page');
    await expect(community).toBeVisible({ timeout: 15000 });
    await expect(community).toHaveAttribute('dir', /rtl/).catch(async () => {
      await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    });

    const create = page.getByRole('button', { name: /פוסט/ }).first();
    await expect(create).toBeVisible();
    await create.click();
    const dialog = page.getByTestId('forum-post-dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText('יצירת פוסט', { exact: true })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).not.toBeVisible();
    await assertNoHorizontalOverflow(page);
  });

  test('keeps category selectors above each Community form and allows selection', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await spaNavigate(page, '/Community');
    await expect(page.getByTestId('community-page')).toBeVisible({ timeout: 15000 });

    await page.getByRole('button', { name: /new post/i }).click();
    const postDialog = page.getByTestId('forum-post-dialog');
    const postCategory = postDialog.getByRole('button', { name: 'Post category' });
    await postCategory.click();
    const postOptions = page.getByTestId('bottom-sheet-select-options');
    await expect(postOptions).toBeVisible();
    await expect(postOptions).toHaveCSS('z-index', '101');
    await postOptions.getByRole('option', { name: 'Questions' }).click();
    await expect(postCategory).toContainText('Questions');
    await postDialog.getByRole('button', { name: 'Close' }).click();

    await page.getByRole('tab', { name: /groups/i }).click();
    await page.getByRole('button', { name: /create group/i }).click();
    const groupDialog = page.getByTestId('community-group-dialog');
    const groupCategory = groupDialog.getByRole('button', { name: 'Group category' });
    await groupCategory.click();
    const groupOptions = page.getByTestId('bottom-sheet-select-options');
    await expect(groupOptions).toBeVisible();
    await groupOptions.getByRole('option', { name: 'Anxiety support' }).click();
    await expect(groupCategory).toContainText('Anxiety support');
    await groupDialog.getByRole('button', { name: 'Close' }).click();

    await page.getByRole('tab', { name: /progress/i }).click();
    await page.getByRole('button', { name: /share progress/i }).click();
    const progressDialog = page.getByTestId('progress-share-dialog');
    const progressType = progressDialog.getByRole('button', { name: 'Choose progress type' });
    await progressType.click();
    const progressOptions = page.getByTestId('bottom-sheet-select-options');
    await expect(progressOptions).toBeVisible();
    await progressOptions.getByRole('option', { name: 'New habit' }).click();
    await expect(progressType).toContainText('New habit');
  });

  test('does not expose moderation to a regular user', async ({ page }) => {
    await page.route('**/entities/ForumPost**', async (route) => {
      if (route.request().method() !== 'GET') return route.continue();
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([{
          id: 'community-test-post',
          title: 'A supportive post',
          content: 'A short community message.',
          category: 'general',
          author_display_name: 'Test User',
          upvotes: 0,
          comment_count: 0,
          created_date: new Date().toISOString()
        }])
      });
    });
    await spaNavigate(page, '/Community');
    await expect(page.getByTestId('forum-post-community-test-post')).toBeVisible({ timeout: 15000 });
    await expect(page.getByRole('button', { name: /moderate/i })).toHaveCount(0);
  });
});

test('find Community in Hebrew, toggle a fixture vote, reload and remove it', async ({ page }) => {
  await mockApi(page);
  await setupHebrewMode(page);
  let reacted = false;
  const votes: boolean[] = [];
  const target = { target_type: 'forum_post', target_id: 'demo' };
  await page.route(/\/entities\/ForumPost(?:[/?]|$)/, route => route.fulfill({ json: [
    { id: 'demo', title: 'פריט בדיקה', content: 'טקסט בדיקה', is_anonymous: true,
      category: 'general', created_date: '2026-01-01T10:00:00Z', upvotes: reacted ? 3 : 2 },
  ] }));
  await page.route(/\/entities\/CommunityReaction(?:[/?]|$)/, route =>
    route.fulfill({ json: reacted ? [{ ...target, id: 'vote' }] : [] }));
  await page.route('**/functions/toggleCommunityReaction', async route => {
    const body = route.request().postDataJSON();
    expect(body).toEqual({ ...target, reacted: !reacted });
    reacted = body.reacted;
    votes.push(reacted);
    await route.fulfill({ json: { reacted, count: reacted ? 3 : 2 } });
  });
  await page.goto('/Home');
  const menu = page.getByTestId('mobile-menu-button');
  const sidebar = page.locator('[data-sidebar-secondary] a[href="/Community"]');
  await expect(menu.or(sidebar).filter({ visible: true }).first()).toBeVisible();
  const mobile = await menu.isVisible();
  if (mobile) await menu.click();
  const link = mobile ? page.getByTestId('mobile-nav-community') : sidebar;
  await expect(link).toHaveAccessibleName('קהילה');
  await link.click();
  await expect(page.getByTestId('community-page')).toBeVisible();
  const button = page.getByTestId('community-page').locator('button[aria-pressed]');
  await expect(button).toHaveAttribute('aria-pressed', 'false');
  await expect(button).toContainText('2');
  const label = await button.getAttribute('aria-label');
  await button.click();
  await expect(button).toBeEnabled();
  await expect(button).toHaveAttribute('aria-pressed', 'true');
  await expect(button).not.toHaveAttribute('aria-label', label!);
  await expect(button).toContainText('3');
  await page.reload();
  await expect(button).toHaveAttribute('aria-pressed', 'true');
  await button.click();
  await expect(button).toBeEnabled();
  await expect(button).toHaveAttribute('aria-pressed', 'false');
  await expect(button).toContainText('2');
  expect(votes).toEqual([true, false]);
  await assertNoHorizontalOverflow(page);
});

test('member safety hides posts reversibly and reports by ID only', async ({ page }) => {
  await mockApi(page);
  await setupHebrewMode(page);
  const changes: string[] = [];
  const fixture = { category: 'general', author_display_name: 'private@example.test', created_by_id: 'some-member',
    created_date:'2026-01-01T10:00:00Z', content:'תוכן לבדיקה' };
  await page.route(/\/entities\/ForumPost(?:[/?]|$)/, route => {
    if (route.request().method() !== 'GET') changes.push(route.request().method());
    return route.fulfill({json: ['one','two','anon'].map(id =>
      ({...fixture, id, title: 'פרסום ' + id, is_anonymous: id === 'anon'}))});
  });
  await page.goto('/Community');
  const first = page.getByTestId('forum-post-one');
  const second = page.getByTestId('forum-post-two');
  const anon = page.getByTestId('forum-post-anon');
  await expect(first).toBeVisible();
  await expect(first.locator('article')).not.toContainText('@');
  await expect(first).not.toContainText('private@example.test');
  await first.locator('summary').press('Enter');
  const mail = first.locator('a[href^="mailto:"]');
  await expect(mail).toBeVisible();
  const draft = new URL((await mail.getAttribute('href'))!);
  expect([...draft.searchParams.entries()]).toEqual([['subject','Community report #one']]);
  await first.getByRole('button', {name:/השתקת/}).click();
  for (const card of [first, second]) await expect(card).not.toContainText('תוכן לבדיקה');
  await expect(anon).toContainText('תוכן לבדיקה');
  await page.reload();
  await expect(first.getByText('התוכן מוסתר.')).toBeVisible();
  await second.getByRole('button', {name:/ביטול הסתרה/}).click();
  await expect(first).toContainText('תוכן לבדיקה');
  await anon.getByRole('button', {name:/הסתרת הפוסט/}).click();
  await expect(first).toContainText('תוכן לבדיקה');
  await assertNoHorizontalOverflow(page);
  await page.getByRole('button', { name: /פוסט/ }).first().click();
  const dialog = page.getByTestId('forum-post-dialog');
  await expect(dialog).toContainText('בלי פרטים מזהים');
  await dialog.locator('#community-post-title').fill('בדיקה');
  await dialog.locator('#community-post-content').fill('mail@example.test');
  await expect(dialog.getByRole('alert')).toContainText('הסירו');
  await expect(dialog.locator('button[type=submit]')).toBeDisabled();
  await dialog.locator('#community-post-content').fill('הודעה ללא פרטים אישיים');
  await expect(dialog.locator('button[type=submit]')).toBeEnabled();
  await page.keyboard.press('Escape');
  expect(changes).toEqual([]);
});
