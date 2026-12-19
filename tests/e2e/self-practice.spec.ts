import { expect, test, type Page } from '@playwright/test';
import { mockApi, spaNavigate } from '../helpers/ui';
import { mockAccountAccess } from '../helpers/accountAccess';
import { practiceEntry } from '../../src/components/forms/selfPractice/practiceEntry';
import { libraryCopy } from '../../src/components/forms/selfPractice/libraryCopy';
import { problemSolvingCopy } from '../../src/components/forms/problemSolving/copy';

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

for (const lang of ['he', 'en', 'es', 'fr', 'de', 'it', 'pt'] as const) {
  test('self practice through Tools, example and manual coach handoff in ' + lang, async ({ page }) => {
    test.setTimeout(60000);
    await setup(page, lang, true, ['de', 'he', 'pt'].includes(lang) ? 'dark' : 'light');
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
    await expect(cards).toHaveCount(6);
    await expect(cards.getByRole('heading')).toHaveText(copy.cards.map(card => card.title));
    await expect.poll(() => cards.locator('img').evaluateAll(images =>
      images.filter(el => (el as HTMLImageElement).naturalWidth > 0).length)).toBe(6);
    expect(await library.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
    await library.locator('[data-topic="start"] a').click();
    const cover = page.getByTestId('start-task-pilot');
    await expect(cover.getByRole('heading')).toHaveText(copy.cards[1].title);
    await cover.getByRole('button', { name: common.demo, exact: true }).click();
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

test('each preview opens four questions, returns to the grid and keeps the original exercise working', async ({ page }) => {
  test.setTimeout(60000);
  await setup(page, 'en', true);
  await spaNavigate(page, '/TherapeuticForms?practice=library');
  const library = page.getByTestId('self-practice-library');
  for (const card of libraryCopy.en.cards.slice(2)) {
    await library.locator('[data-topic="' + card.id + '"] a').click();
    const preview = library.getByTestId('practice-preview');
    await expect(preview.getByText(card.example!, { exact: true })).toBeVisible();
    await preview.locator('summary').click();
    await expect(preview.getByRole('listitem')).toHaveText(card.questions!);
    await expect(preview.getByRole('textbox')).toHaveCount(0);
    await library.getByRole('button', { name: libraryCopy.en.back, exact: true }).click();
    await expect(library.locator('[data-topic]')).toHaveCount(6);
  }
  await library.locator('[data-topic="solve"] a').click();
  await page.getByTestId('problem-solving-pilot').getByRole('button', { name: problemSolvingCopy.en.demo }).click();
  await expect(page.getByRole('dialog').locator('[name=problem]')).toHaveValue(problemSolvingCopy.en.example1);
});

test('an ordinary account cannot unlock practice from Tools or a direct link', async ({ page }) => {
  await setup(page, 'en', false);
  await spaNavigate(page, '/Tools');
  await expect(page.locator('[data-tool="forms"]')).toBeVisible();
  await expect(page.locator('[data-tool="practice"]')).toHaveCount(0);
  await spaNavigate(page, '/TherapeuticForms?practice=start');
  await expect(page.getByTestId('forms-empty-state')).toBeVisible();
  await expect(page.getByTestId('self-practice-library')).toHaveCount(0);
  await expect(page.getByTestId('start-task-pilot')).toHaveCount(0);
});
