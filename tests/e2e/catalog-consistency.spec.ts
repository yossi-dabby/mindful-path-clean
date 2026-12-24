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
