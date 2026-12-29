import { test, expect } from '@playwright/test';
import { assertPathTextContrast, assertPathWidth, preparePathStage3 } from '../helpers/pathStage3';

test('the Games shortcut opens the same library and preserves a game link', async ({ page }) => {
  await preparePathStage3(page);
  await page.goto('/Games');
  await expect(page).toHaveURL(/\/ExperientialGames$/);
  await expect(page.locator('[data-catalog-source="games"]')).toBeVisible();
  await page.goto('/Games?game=thought-quiz#play');
  await expect(page).toHaveURL(/\/ExperientialGames\?game=thought-quiz#play$/);
  await expect(page.getByTestId('mindgame-modal-thought-quiz')).toBeVisible();
});

test('Hebrew journey tabs and a single active card start on the right with the full description', async ({ page }) => {
  const { db } = await preparePathStage3(page, { language: 'he' });
  const description = 'צעד קטן בכל יום מאפשר לשים לב למחשבות ולהתנסות בתרגול בקצב אישי. '.repeat(5).trim();
  db.Journey[0].description = description;
  db.UserJourneyProgress.push({
    id: 'progress', journey_id: db.Journey[0].id, status: 'in_progress', current_step: 1,
    completed_steps: [{ step_index: 0 }], total_steps: 2, started_date: '2026-12-25',
  });
  await page.goto('/Journeys');
  const active = page.getByTestId('journeys-tab-in-progress');
  await active.click();
  const tabs = page.getByTestId('journeys-tabs').getByRole('tab');
  const [first, middle, last] = await tabs.evaluateAll(els => els.map(el => el.getBoundingClientRect().left));
  expect(first).toBeGreaterThan(middle);
  expect(middle).toBeGreaterThan(last);
  const grid = page.getByTestId('journeys-grid');
  const card = page.getByTestId('journey-card-journey-qa');
  await expect(card).toBeVisible();
  const right = (el: Element) => el.getBoundingClientRect().right;
  expect(Math.abs(await grid.evaluate(right) - await card.evaluate(right))).toBeLessThan(2);
  const text = card.getByText(description, { exact: true });
  await expect(text).toHaveCSS('direction', 'rtl');
  expect(await text.evaluate(el => el.scrollHeight <= el.clientHeight + 1)).toBe(true);
  await assertPathWidth(page);
});

for (const theme of ['light', 'dark']) {
  test('the video count has a solid, legible surface in ' + theme, async ({ page }) => {
    await preparePathStage3(page, { language: 'he', theme });
    await page.goto('/Videos');
    const total = page.getByText('83 סרטונים · 8 סדרות · 3 אוספים', { exact: true });
    await expect(total).toBeVisible();
    await expect(total).toHaveCSS('background-color', /^rgb\(/);
    await assertPathTextContrast(total);
    await assertPathWidth(page);
  });
}

for (const language of ['en', 'he']) {
  test('catalogue identities, titles and order survive reloads in ' + language, async ({ page }) => {
    test.setTimeout(120000);
    const { db } = await preparePathStage3(page, { language });
    db.Journey.push({ ...db.Journey[0], id: 'another', title: 'Another' });
    db.Exercise = ['A', 'B'].map(id => ({ id, title: 'Sample ' + id, language, category: 'mindfulness' }));
    let build = '';
    for (const [path, source] of Object.entries({
      Exercises: 'merged', ExperientialGames: 'games', 'TherapeuticForms?practice=library': 'practice',
      Journeys: 'active', Tools: 'tools'
    })) {
      await page.goto('/' + path);
      const root = page.locator('[data-catalog-source="' + source + '"]');
      await expect(root).toBeVisible({ timeout: 20000 });
      if (!build) build = await root.getAttribute('data-catalog-version') || '';
      expect(build).toBeTruthy();
      await expect(root).toHaveAttribute('data-catalog-locale', new RegExp('^' + language));
      const items = await root.getAttribute('data-catalog-items');
      const pairs = JSON.parse(items!);
      expect(pairs.length).toBeGreaterThan(1);
      expect(pairs.every(([id, title]) => id && title)).toBeTruthy();
      expect(new Set(pairs.map(([id]) => id)).size).toBe(pairs.length);
      for (let i = 0; i < 3; i++) {
        db.Journey.reverse();
        db.Exercise.reverse();
        await page.reload();
        await expect(root).toHaveAttribute('data-catalog-version', build);
        await expect(root).toHaveAttribute('data-catalog-items', items!);
      }
    }
  });
}

for (const language of ['en', 'he']) {
  test('three reloads keep the same available cards and active 1/6 journey in ' + language, async ({ page }) => {
    test.setTimeout(90000);
    const { db, writes } = await preparePathStage3(page, { language });
    const template = db.Journey[0];
    const title = language === 'he' ? 'מסע בדיקה' : 'Test journey';
    db.Journey = [7, 6, 5].map(n => ({
      ...template, id: 'path-' + n, title: title + ' ' + n, duration_days: n,
      steps: Array.from({ length: n }, (_, i) => ({ ...template.steps[0], day: i + 1, title: title + ' ' + n + '-' + i })),
    }));
    db.UserJourneyProgress.push({
      id: 'progress', journey_id: 'path-6', status: 'in_progress', current_step: 1,
      completed_steps: [{ step_index: 0 }], total_steps: 6, started_date: '2026-12-25',
    });
    await page.goto('/Journeys');
    for (let i = 0; i <= 3; i++) {
      if (i) {
        db.Journey.reverse();
        await page.reload();
      }
      const cards = page.getByTestId('journeys-grid').getByRole('heading', { level: 2 });
      await expect(cards).toHaveText([title + ' 5', title + ' 7']);
      await page.getByTestId('journeys-tab-in-progress').click();
      const active = page.getByTestId('journey-card-path-6');
      await expect(active.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '17');
      await page.getByTestId('journey-continue-path-6').click();
      const detail = page.getByTestId('journey-detail');
      await expect(detail.getByRole('heading', { name: title + ' 6', exact: true })).toBeVisible();
      await expect(detail.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '17');
      await expect(detail.getByTestId('journey-step-1')).toContainText(title + ' 6-1');
    }
    expect(writes.filter(w => w.entity === 'UserJourneyProgress')).toHaveLength(0);
  });
}

for (const language of ['en', 'he'] as const) {
  test('visible practice groups and video series stay with their own titles across three reloads in ' + language, async ({ page }) => {
    test.setTimeout(90000);
    await preparePathStage3(page, { language });
    // The fixture routes disable the browser cache. Compare the actual labels,
    // including category counts and the destination of every series link.
    await page.goto('/TherapeuticForms?practice=library');
    const library = page.getByTestId('self-practice-library');
    const groups = library.getByRole('group').getByRole('button');
    const titles = library.getByRole('heading', { level: 2 });
    await expect(groups).toHaveCount(7);
    await expect(titles).toHaveCount(26);
    const filters = await groups.allInnerTexts();
    const cards = await titles.allInnerTexts();
    expect(filters[1]).toContain(language === 'he' ? 'תכנון ושגרה' : 'Plans and routines');
    for (let n = 0; n < 3; n++) {
      await page.reload();
      await expect(groups).toHaveText(filters);
      await expect(titles).toHaveText(cards);
    }
    await page.goto('/Videos');
    const series = page.locator('a[href*="series="]');
    const topics = page.locator('a[href*="topic="] strong');
    await expect(series).toHaveCount(8);
    await expect(topics).toHaveCount(3);
    const covers = await series.locator('strong').allInnerTexts();
    const collections = await topics.allInnerTexts();
    expect(covers[0]).toBe(language === 'he' ? 'להבין את עצמי' : 'Understanding myself');
    expect(collections[0]).toBe(language === 'he' ? 'יסודות ה־CBT' : 'CBT foundations');
    for (let n = 0; n < 3; n++) {
      await page.reload();
      await expect(series.locator('strong')).toHaveText(covers);
      await expect(topics).toHaveText(collections);
      for (let i = 0; i < covers.length; i++) {
        await expect(series.nth(i)).toHaveAttribute('href', '/Videos?series=' + (i + 1));
      }
    }
  });
}
