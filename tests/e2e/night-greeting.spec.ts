import { test, expect } from '@playwright/test';
import { preparePathStage3 } from '../helpers/pathStage3';

test.use({ timezoneId: 'Asia/Jerusalem' });
for (const [language, label] of Object.entries({en:'Good night',he:'לילה טוב',es:'Buenas noches',fr:'Bonne nuit',de:'Gute Nacht',it:'Buonanotte',pt:'Boa noite'})) {
  test('home at 02:03 in Jerusalem in ' + language, async ({page}) => {
    await preparePathStage3(page, {language});
    await page.clock.setFixedTime(new Date('2026-12-24T00:03:00Z'));
    await page.goto('/Home');
    await expect(page.locator('.botanical-home-hero h1')).toContainText(label, {timeout:20000});
  });
}
