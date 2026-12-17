import { expect, test } from '@playwright/test';
import { mockApi } from '../helpers/ui';

const names = {
  en: ['Personalized Gradual Coping Planner', 'Fear Hierarchy Building', 'educational simulations'],
  he: ['תכנון אישי של התמודדות הדרגתית', 'בניית סולם פחד', 'סימולציות לימודיות'],
  es: ['Plan personal de afrontamiento gradual', 'Construcción de jerarquía del miedo', 'simulaciones educativas'],
  fr: ['Plan personnalisé pour faire face aux difficultés par étapes', 'Construction d’une hiérarchie des peurs', 'simulations pédagogiques'],
  de: ['Persönlicher Plan zur schrittweisen Bewältigung', 'Angsthierarchie erstellen', 'Lernsimulationen'],
  it: ['Piano personale per affrontare le difficoltà per gradi', 'Costruzione della gerarchia della paura', 'simulazioni didattiche'],
  pt: ['Plano pessoal para enfrentar dificuldades por etapas', 'Construção da hierarquia do medo', 'simulações educativas'],
};

for (const [language, [title, oldTitle, phrase]] of Object.entries(names)) {
  test(`${language} shows the same planner in Chat and Exercises without changing chat state`, async ({ page }) => {
    await mockApi(page);
    await page.addInitScript(lang => {
      localStorage.setItem('language', lang);
      localStorage.setItem('i18nextLng', lang);
      localStorage.setItem('age_verified', 'true');
      localStorage.setItem('chat_consent_accepted', 'true');
      (window as any).__DISABLE_ANALYTICS__ = true;
    }, language);
    const writes: string[] = [];
    page.on('request', request => {
      if (request.method() === 'POST' && /\/agents\/conversations|\/InvokeLLM/.test(request.url())) {
        writes.push(request.url());
      }
    });
    await page.goto('/Chat', { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('chat-root')).toHaveAttribute('data-page-ready', 'true', { timeout: 15000 });
    const input = page.getByTestId('therapist-chat-input');
    await input.fill('Draft ' + language);
    await page.getByTestId('chat-refresh-menu').click();
    const info = page.locator('#chat-planner-info');
    await expect(info.getByText(title, { exact: true })).toBeVisible();
    await expect(info).toContainText(phrase);
    await expect(info).toHaveAttribute('dir', language === 'he' ? 'rtl' : 'ltr');
    await expect.poll(() => info.evaluate(element => element.scrollWidth <= element.clientWidth + 1)).toBe(true);
    const description = await info.locator('p').last().innerText();
    await page.keyboard.press('Escape');
    await expect(input).toHaveValue('Draft ' + language);
    await expect(page.getByTestId('therapist-chat-send')).toBeEnabled();
    await page.goto('/Exercises', { waitUntil: 'domcontentloaded' });
    const search = page.getByRole('textbox');
    await search.fill(oldTitle);
    const card = page.getByRole('heading', { name: title, exact: true });
    await expect(card).toHaveCount(1);
    await search.fill(title);
    await expect(card).toBeVisible();
    await card.click();
    const detail = page.getByRole('dialog', { name: title, exact: true });
    await expect(detail).toBeVisible();
    await expect(detail.getByText(description, { exact: true })).toBeVisible();
    expect(writes).toEqual([]);
  });
}
