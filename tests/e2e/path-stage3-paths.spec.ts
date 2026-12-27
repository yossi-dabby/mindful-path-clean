import { test, expect } from '@playwright/test';
import { preparePathStage3, assertPathWidth } from '../helpers/pathStage3';

for (const language of ['en', 'he']) for (const width of [360, 768, 1440]) {
  test(`Stage 3 starter and journey progression ${language}/${width}`, async ({ page }, info) => {
    test.setTimeout(150000); page.setDefaultTimeout(20000);
    await page.setViewportSize({ width, height: width === 768 ? 1024 : 640 });
    const state = await preparePathStage3(page, { language, theme: 'dark' });
    state.db.StarterPath.length = 0;
    await page.goto('/StarterPath');
    const setup = page.locator('.premium-overlay');
    // The route first resolves both the path and account preferences.
    await expect(setup).toBeVisible({ timeout: 20000 });
    // The optional Cora disclosure must not be mistaken for a preference toggle.
    const welcome = setup.getByTestId('cora-week');
    await expect(welcome).toContainText(language === 'he' ? 'שבעה ימים, רגע אחד ביום' : 'A week in small moments');
    await expect(welcome.getByRole('button')).toHaveAttribute('aria-expanded', 'false');
    await setup.locator('button[aria-pressed="false"]').first().click();
    await setup.getByRole('button', { name: language === 'he' ? 'המשיכו' : 'Continue', exact: true }).click();
    await setup.locator('button[aria-pressed="false"]').first().click();
    await setup.getByRole('button', { name: language === 'he' ? 'חזרה' : 'Back', exact: true }).click();
    await expect(setup.getByRole('button', { pressed: true })).toHaveCount(1);
    await setup.getByRole('button', { name: language === 'he' ? 'המשיכו' : 'Continue', exact: true }).click();
    await expect(setup.getByRole('button', { pressed: true })).toHaveCount(1);
    await page.screenshot({ path: info.outputPath('starter-personalization.png') });
    await setup.getByRole('button', { name: language === 'he' ? 'התחילו את המסלול שלי' : 'Start My Path', exact: true }).click();
    const path = page.getByTestId('starter-path-page');
    const begin = path.getByTestId('starter-path-begin');
    await expect(begin).toBeVisible();
    await expect(path.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0');
    await expect(path.locator('h1')).toContainText(language === 'he' ? 'יום 1 מתוך 7' : 'Day 1 of 7');
    if (language === 'he') {
      // The provider mock deliberately returns English in every field.
      await expect(path).toContainText('נבחר רגע קטן מהיום');
      await expect(path).not.toContainText('QA sample content');
    }
    await begin.click();
    await expect(page.getByTestId('starter-path-example')).toBeVisible();
    if (language === 'he') {
      await expect(path.getByTestId('starter-path-example')).toContainText('שלחתי הודעה');
      await expect(path).not.toContainText('QA sample content');
    }
    expect(state.db.StarterPath[0]).toMatchObject({ current_day: 1, day_exercises: {} });
    await page.getByRole('textbox').fill('QA practice response only');
    await assertPathWidth(page);
    await page.getByRole('button', { name: language === 'he' ? 'השלימו יום 1' : 'Complete Day 1', exact: true }).click();
    await expect.poll(() => state.db.StarterPath[0]?.current_day).toBe(2);
    const completion = page.getByRole('heading', { name: language === 'he' ? 'יום 1 הושלם!' : 'Day 1 Complete!', exact: true });
    await expect(completion).toBeVisible();
    await expect(completion).toBeFocused();
    const summary = page.getByTestId('starter-path-completion');
    await expect(summary.getByText(language === 'he' ? 'במהלך היום נסו לתת שם לרגש ולשים לב למחשבה שליוותה אותו.' : 'QA sample content', { exact: true })).toBeVisible();
    await expect(summary.getByText(language === 'he' ? 'חזרו מחר ליום 2' : 'Come back tomorrow for Day 2', { exact: true })).toBeVisible();
    await expect.poll(() => summary.evaluate(el => {
      const bounds = el.getBoundingClientRect();
      const main = document.querySelector('#app-scroll-container')!;
      const style = getComputedStyle(main);
      return bounds.top >= parseFloat(style.paddingTop) - 1 && bounds.bottom <= innerHeight - parseFloat(style.paddingBottom) + 1;
    })).toBe(true);
    await page.screenshot({ path: info.outputPath('starter-complete.png') });
    await page.reload();
    await expect(completion).toBeVisible();
    await expect(page.getByTestId('starter-path-begin')).toHaveCount(0);
    expect(state.writes.filter(write => write.entity === 'StarterPath')).toHaveLength(2);
    await expect(setup).toHaveCount(0);
    // Returning today keeps today's activity, even though the exercise counter advanced.
    await expect(page.getByTestId('cora-week')).toContainText(language === 'he' ? 'איך אני מרגיש עכשיו?' : 'How do I feel right now?');
    await assertPathWidth(page);

    await page.goto('/Journeys');
    await expect(page.getByTestId('journeys-page')).toBeVisible();
    for (const tab of ['in-progress', 'completed', 'available']) {
      await page.getByTestId(`journeys-tab-${tab}`).click(); await assertPathWidth(page);
    }
    await page.getByTestId('journey-start-journey-qa').click();
    const dialog = page.getByTestId('journey-detail-dialog');
    await expect(dialog).toBeVisible();
    await page.getByTestId('journey-reflection').fill('QA journey reflection only');
    await page.getByTestId('journey-complete-0').click();
    await expect(page.getByTestId('journey-complete-1')).toBeVisible();
    await page.getByTestId('journey-complete-1').click();
    await expect.poll(() => state.db.UserJourneyProgress[0]?.status).toBe('completed');
    await page.screenshot({ path: info.outputPath('journey-complete.png') });
    await page.keyboard.press('Escape'); await expect(dialog).toBeHidden();
    await page.getByTestId('journeys-tab-completed').click();
    await expect(page.getByTestId('journey-card-journey-qa')).toBeVisible();
  });
}
