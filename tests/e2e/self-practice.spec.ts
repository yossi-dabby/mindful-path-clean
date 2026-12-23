import { expect, test, type Page } from '@playwright/test';
import { mockApi, spaNavigate } from '../helpers/ui';
import { mockAccountAccess } from '../helpers/accountAccess';
import { guideIds } from '../../src/components/forms/selfPractice/guides/index';
import { groupLabels, groups } from '../../src/components/forms/selfPractice/topicGroups';
import { practiceEntry } from '../../src/components/forms/selfPractice/practiceEntry';
import { libraryCopy } from '../../src/components/forms/selfPractice/libraryCopy';
import { problemSolvingCopy } from '../../src/components/forms/problemSolving/copy';
import { getHumanSupportCopy } from '../../src/lib/humanSupportDirectory';

async function setup(page: Page, language: string, reviewer: boolean, theme = 'light') {
  await page.addInitScript(({ language, theme }) => {
    localStorage.setItem('language', language);
    localStorage.setItem('theme', theme);
    localStorage.setItem('chat_consent_accepted', 'true');
    localStorage.setItem('age_verified', 'true');
    (window as any).__TEST_APP_ID__ = 'test-app-id';
    (window as any).__DISABLE_ANALYTICS__ = true;
  }, { language, theme });
  await mockApi(page);
  await mockAccountAccess(page, 'test-user-123', reviewer);
}

// Check the usable scroll area, even when part of the exercise is off screen.
// A floating link can cover help text without preventing a button's centre click.
async function expectClearSupport(page: Page, language: string) {
  const support = page.getByTestId('persistent-human-support');
  await expect(support).toHaveCount(1);
  await expect(support).toHaveAccessibleName(getHumanSupportCopy(language).buttonLabel);
  await expect(support).toHaveAttribute('href', '/contact');
  await expect(support).toBeVisible();
  await expect.poll(() => support.evaluate(link => {
    const rect = link.getBoundingClientRect();
    const area = document.getElementById('app-scroll-container')!;
    const box = area.getBoundingClientRect();
    const padding = getComputedStyle(area);
    const mobile = window.matchMedia('(max-width: 767px)').matches;
    const outside = mobile
      ? rect.bottom <= box.top + parseFloat(padding.paddingTop) + 1
      : rect.right <= box.left + parseFloat(padding.paddingLeft) + 1 ||
        rect.left >= box.right - parseFloat(padding.paddingRight) - 1;
    // The desktop list scrolls independently. Measure its visible box, since
    // off-screen links can have coordinates beyond the bottom of that box.
    const neighbors = document.querySelectorAll(mobile
      ? '[data-mobile-header] button'
      : '[data-sidebar-links], [data-sidebar-brand]');
    const clearOfNavigation = Array.from(neighbors).every(el => {
      const other = el.getBoundingClientRect();
      return rect.right <= other.left || rect.left >= other.right ||
        rect.bottom <= other.top || rect.top >= other.bottom;
    });
    const hit = document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2);
    return outside && clearOfNavigation && link.contains(hit) && rect.width >= 44 && rect.height >= 44 &&
      rect.left >= 0 && rect.right <= innerWidth && rect.top >= 0 && rect.bottom <= innerHeight &&
      link.scrollWidth <= link.clientWidth + 1;
  })).toBe(true);
}

for (const lang of ['he', 'en', 'es', 'fr', 'de', 'it', 'pt'] as const) {
  test('self practice through Tools, example and manual coach handoff in ' + lang, async ({ page }) => {
    test.setTimeout(60000);
    await setup(page, lang, false, ['de', 'he', 'pt'].includes(lang) ? 'dark' : 'light');
    const writes: string[] = [];
    page.on('request', req => {
      if (req.method() === 'POST' && /\/entities\/(Goal|ThoughtJournal)|\/agents\//.test(req.url())) writes.push(req.url());
    });
    const copy = libraryCopy[lang];
    const common = problemSolvingCopy[lang];
    await spaNavigate(page, '/Tools');
    const entry = page.getByRole('link', { name: practiceEntry[lang].title, exact: true });
    await expect(entry).toHaveAttribute('href', '/TherapeuticForms?practice=library', { timeout: 15000 });
    await entry.click();
    const library = page.getByTestId('self-practice-library');
    await expect(library).toHaveAttribute('lang', lang);
    await expect(library).toHaveAttribute('dir', lang === 'he' ? 'rtl' : 'ltr');
    const cards = library.locator('article[data-topic]');
    await expect(cards).toHaveCount(26);
    await expectClearSupport(page, lang);
    await expect(cards.getByRole('heading')).toHaveText(copy.cards.map(card => card.title));
    await expect.poll(() => cards.locator('img').evaluateAll(images =>
      images.filter(el => (el as HTMLImageElement).naturalWidth > 0).length)).toBe(26);
    expect(await library.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
    await library.locator('[data-topic="start"] a').click();
    const cover = page.getByTestId('start-task-pilot');
    await expect(cover.getByRole('heading')).toHaveText(copy.cards[1].title);
    await expectClearSupport(page, lang);
    const demo = cover.getByRole('button', { name: common.demo, exact: true });
    await demo.scrollIntoViewIfNeeded();
    await expectClearSupport(page, lang);
    await demo.click();
    const dialog = page.getByRole('dialog');
    const button = (name: string) => dialog.getByRole('button', { name, exact: true });
    await expect(dialog.locator('[name=task]')).toHaveValue(copy.start.example1);
    await button(common.next).click();
    await expect(dialog.locator('[name=action]')).toHaveValue(copy.start.example2);
    await button(common.next).click();
    await button(copy.start.skip).click();
    await expect(dialog.locator('[name=when]')).toHaveValue(copy.start.example4);
    await dialog.locator('[name=backup]').fill('QA-private-alternative');
    await button(common.finish).click();
    await expect(dialog.getByRole('heading', { name: common.summary, exact: true })).toBeVisible();
    await expect(dialog.getByText('QA-private-alternative', { exact: true }).first()).toBeVisible();
    await button(copy.start.chat).click();
    await expect(dialog.locator('textarea')).toHaveValue([copy.start.subtitle, copy.start.example2, copy.start.example4].join('\n'));
    await expect(dialog.getByRole('link')).toHaveAttribute('href', '/Coach');
    await expect(page).toHaveURL(/\/TherapeuticForms\?practice=start$/);
    expect(writes).toEqual([]);
    await button(common.cancel).click();
    await button(common.stop).click();
    await button(common.stop).click();
    await expect(dialog).toHaveCount(0);
    await cover.getByRole('button', { name: common.start, exact: true }).click();
    await expect(dialog.locator('[name=task]')).toHaveValue('');
  });
}

const locales = ['he', 'en', 'es', 'fr', 'de', 'it', 'pt'] as const;
const reflectionGuides = [...groups.thoughts, ...groups.communication, ...groups.emotions];
const cases = guideIds.flatMap((id, index) =>
  (reflectionGuides.includes(id) ? locales : [locales[index % locales.length]]).map(lang => ({ id, lang, index })));
for (const { id, lang, index } of cases) {
  test('filter and complete ' + id + ' in ' + lang + ' with an editable example', async ({ page }) => {
    test.setTimeout(60000);
    await setup(page, lang, false, index % 2 ? 'light' : 'dark');
    await spaNavigate(page, '/TherapeuticForms?practice=library');
    const library = page.getByTestId('self-practice-library');
    const group = (['planning', 'personal', 'digital', 'thoughts', 'communication', 'emotions'] as const).find(key => groups[key].includes(id))!;
    expect(group).toBeDefined();
    const filter = library.getByRole('button', { name: groupLabels[lang][group], exact: false });
    await filter.click();
    await expect(filter).toHaveAttribute('aria-pressed', 'true');
    await expect(library.locator('article[data-topic]')).toHaveCount(groups[group].length);
    const card = libraryCopy[lang].cards.find(item => item.id === id)!;
    const common = problemSolvingCopy[lang];
    await library.locator('[data-topic="' + id + '"] a').click();
    const intro = page.getByTestId(id + '-pilot');
    await expect(intro.getByRole('heading')).toHaveText(card.title);
    await expectClearSupport(page, lang);
    await intro.getByRole('button', { name: common.demo, exact: true }).click();
    const dialog = page.getByRole('dialog');
    const press = (name: string) => dialog.getByRole('button', { name, exact: true }).click();
    for (const [i, [question, example]] of card.steps.entries()) {
      await expect(dialog.getByRole('heading', { name: question, exact: true })).toBeVisible();
      await expect(dialog.getByRole('textbox')).toHaveValue(example);
      if (i === 3) await dialog.getByRole('textbox').fill('QA edited action');
      await press(i === 3 ? common.finish : common.next);
    }
    await expect(dialog.getByRole('heading', { name: card.summary ?? common.summary, exact: true })).toBeVisible();
    if (reflectionGuides.includes(id)) {
      await expect(dialog.getByText(card.exampleNote, { exact: true })).toHaveCount(0);
      await expect(dialog.getByText(libraryCopy[lang].reflection, { exact: true })).toBeVisible();
      await expect(dialog).toContainText(card.success);
      await press(libraryCopy[lang].start.chat);
      await expect(dialog.getByRole('textbox')).toHaveValue(common.subtitle + '\nQA edited action');
      await expect(dialog.getByRole('link')).toHaveAttribute('href', '/Coach');
      await press(common.cancel);
    }
    await press(common.goal);
    await expect(dialog.getByRole('textbox')).toHaveValue('QA edited action');
    await press(common.cancel);
    await press(common.journal);
    await expect(dialog.getByRole('textbox')).toHaveValue(/QA edited action/);
    await press(common.cancel);
    await press(common.stop);
    await press(common.stop);
    await expect(dialog).toHaveCount(0);
    await library.getByRole('button', { name: libraryCopy[lang].back, exact: true }).click();
    await expect(filter).toHaveAttribute('aria-pressed', 'true');
    await library.getByRole('button', { name: groupLabels[lang].all, exact: false }).click();
    await expect(library.locator('article[data-topic]')).toHaveCount(26);
    await expect(page).not.toHaveURL(/edited/);
  });
}

test('support stays clear at narrow widths, enlarged text and rotation, and opens by keyboard', async ({ page }) => {
  await setup(page, 'de', true);
  await page.setViewportSize({ width: 320, height: 568 });
  await spaNavigate(page, '/TherapeuticForms?practice=solve');
  const cover = page.getByTestId('problem-solving-pilot');
  await expect(cover.getByRole('heading')).toHaveText(libraryCopy.de.cards[0].title);
  const back = page.getByRole('button', { name: libraryCopy.de.back, exact: true });
  await expect(back).toBeVisible();
  await expect.poll(() => back.evaluate(el =>
    el.getBoundingClientRect().top >= document.querySelector('[data-mobile-header]')!.getBoundingClientRect().bottom - 1
  )).toBe(true);
  await expectClearSupport(page, 'de');
  await page.setViewportSize({ width: 360, height: 640 });
  await page.addStyleTag({ content: 'html { font-size: 125% !important; }' });
  await expectClearSupport(page, 'de');
  await cover.getByRole('button', { name: problemSolvingCopy.de.demo }).scrollIntoViewIfNeeded();
  await expectClearSupport(page, 'de');
  await page.setViewportSize({ width: 844, height: 390 });
  await expectClearSupport(page, 'de');
  await page.setViewportSize({ width: 390, height: 844 });
  await expectClearSupport(page, 'de');
  const support = page.getByTestId('persistent-human-support');
  await support.focus();
  await expect(support).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/contact$/);
});

const publicStatus = {
  he: /עדיין אין.*PDF.*להורדה לציבור/, en: /No PDF.*public download/, es: /Aún no.*PDF.*descarga pública/,
  fr: /Aucune.*PDF.*téléchargement public/, de: /keine PDF.*öffentlichen Download/,
  it: /Non ci sono.*PDF.*download pubblico/, pt: /Ainda não.*PDF.*transferência pública/,
};

for (const lang of ['he', 'en', 'es'] as const) {
  test('Tools keeps practice and only links reviewers to supported PDF catalogs in ' + lang, async ({ page }) => {
    await setup(page, lang, true);
    await spaNavigate(page, '/Tools');
    await expect(page.locator('[data-tool="practice"]')).toBeVisible();
    const forms = page.locator('.botanical-tool-link[href="/TherapeuticForms"]');
    if (lang === 'es') {
      await expect(forms).toHaveCount(0);
    } else {
      await expect(forms).toBeVisible();
      await expect(forms).toHaveAccessibleName(/\S/);
      await expect(forms).toHaveAccessibleDescription(lang === 'he' ? /הרשאה לבדיקה/ : /authorized reviewers/);
      await forms.click();
      await expect(page.getByTestId('forms-review-notice')).toContainText(lang === 'he' ? 'אזור בדיקה פרטי' : 'Private review area');
      await expect(page.getByTestId('forms-public-status')).toHaveText(publicStatus[lang]);
    }
  });
}

test('reviewers can still open the original exercise from the full library', async ({ page }) => {
  await setup(page, 'en', true);
  await spaNavigate(page, '/TherapeuticForms?practice=library');
  const library = page.getByTestId('self-practice-library');
  await expect(library.locator('article[data-topic]')).toHaveCount(26);
  await library.locator('[data-topic="solve"] a').click();
  await page.getByTestId('problem-solving-pilot').getByRole('button', { name: problemSolvingCopy.en.demo }).click();
  await expect(page.getByRole('dialog').locator('[name=problem]')).toHaveValue(problemSolvingCopy.en.example1);
});

test('an ordinary adult can use practice but cannot see the review tools or professional PDFs', async ({ page }) => {
  await setup(page, 'en', false);
  const reviewCalls: string[] = [];
  page.on('request', req => {
    // Vite also imports the client-side catalog validators from
    // getHebrewFormsPilot/releases.js. Track both real data transports.
    const { pathname } = new URL(req.url());
    if (/\/functions\/getHebrewFormsPilot\/?$/.test(pathname) ||
        pathname.startsWith('/api/hebrew-forms-pilot/')) reviewCalls.push(pathname);
  });
  await spaNavigate(page, '/TherapeuticForms');
  await expect(page.getByTestId('forms-empty-state')).toBeVisible();
  await expect(page.getByTestId('forms-review-notice')).toHaveCount(0);
  await expect(page.getByTestId('hebrew-forms-pilot')).toHaveCount(0);
  await expect(page.getByTestId('english-forms-pilot')).toHaveCount(0);
  await expect(page.getByTestId('problem-solving-pilot')).toHaveCount(0);
  await expect(page.getByTestId('therapeutic-forms-page').locator('a[href$=".pdf" i],input[type=file]')).toHaveCount(0);
  await page.getByRole('link', { name: practiceEntry.en.title, exact: true }).click();
  await expect(page.getByTestId('self-practice-library').locator('article[data-topic]')).toHaveCount(26);
  await spaNavigate(page, '/TherapeuticForms?practice=balance');
  await page.getByTestId('balance-pilot').getByRole('button', { name: problemSolvingCopy.en.start, exact: true }).click();
  await expect(page.getByRole('dialog').getByRole('textbox')).toHaveValue('');
  expect(reviewCalls).toEqual([]);
});

const practiceLabels = {
  he: /באפליקציה.*PDF/, en: /in the app.*PDF/, es: /aplicación.*PDF/, fr: /application.*PDF/,
  de: /App.*PDF/, it: /app.*PDF/, pt: /aplicação.*PDF/,
};

for (const lang of ['he', 'en', 'es', 'fr', 'de', 'it', 'pt'] as const) {
  test('member sees practice and public PDF status consistently in ' + lang, async ({ page }) => {
    await setup(page, lang, false);
    await spaNavigate(page, '/Tools');
    const practice = page.getByRole('link', { name: practiceEntry[lang].title, exact: true });
    await expect(practice).toHaveAccessibleDescription(practiceLabels[lang]);
    await expect(page.locator('a[href="/TherapeuticForms"]')).toHaveCount(0);
    await spaNavigate(page, '/TherapeuticForms');
    for (let visit = 0; visit < 2; visit++) {
      if (visit) await page.reload();
      await expect(page.getByTestId('forms-public-status')).toHaveText(publicStatus[lang]);
      await expect(page.getByTestId('forms-review-notice')).toHaveCount(0);
      await expect(page.getByTestId('therapeutic-forms-page').locator('a[href*=".pdf" i]')).toHaveCount(0);
      await expect(practice).toBeVisible();
      await expect(practice).toHaveAttribute('href', /practice=library/);
    }
  });
}
