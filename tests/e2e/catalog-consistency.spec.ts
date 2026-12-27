import { test, expect } from '@playwright/test';
import { preparePathStage3 } from '../helpers/pathStage3';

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
