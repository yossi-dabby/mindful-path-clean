import { expect, test } from '@playwright/test';
import { mockApi } from '../helpers/ui';

const guides = {
  en: 'CBT Guide', he: 'מדריך CBT', es: 'Guía de TCC', fr: 'Guide TCC',
  de: 'CBT-Guide', it: 'Guida CBT', pt: 'Guia de TCC',
};

for (const [language, name] of Object.entries(guides)) {
  test(`${language} guide label opens the original chat on mobile and desktop`, async ({ page }) => {
    await mockApi(page);
    await page.addInitScript(lang => {
      localStorage.setItem('language', lang);
      localStorage.setItem('i18nextLng', lang);
      localStorage.setItem('age_verified', 'true');
      localStorage.setItem('chat_consent_accepted', 'true');
      (window as any).__DISABLE_ANALYTICS__ = true;
    }, language);
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto('/Home', { waitUntil: 'domcontentloaded' });
    const chatLink = page.getByRole('navigation').getByRole('link', {
      name: language === 'he' ? 'צ׳אט' : 'Chat', exact: true,
    });
    await expect(chatLink).toHaveAttribute('href', '/Chat', { timeout: 15000 });
    await chatLink.click();
    await expect(page).toHaveURL(/\/Chat$/);
    await expect(page.getByTestId('chat-root')).toHaveAttribute('data-page-ready', 'true', { timeout: 15000 });
    const mobile = page.locator('[data-mobile-header]').getByText(name, { exact: true });
    await expect(mobile).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('dir', language === 'he' ? 'rtl' : 'ltr');
    const draft = 'Synthetic draft ' + language;
    const input = page.getByTestId('therapist-chat-input');
    await input.fill(draft);
    await page.setViewportSize({ width: 1366, height: 900 });
    const title = page.getByRole('heading', { name, level: 1, exact: true });
    await expect(title).toBeVisible();
    expect(await title.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    await expect(chatLink).toContainText(name);
    await expect(chatLink).toHaveAttribute('aria-current', 'page');
    await expect(input).toHaveValue(draft);
    await expect(page.getByTestId('therapist-chat-send')).toBeEnabled();
  });
}
