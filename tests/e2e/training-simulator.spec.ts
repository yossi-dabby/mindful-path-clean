import { expect, test } from '@playwright/test';
import { mockApi } from '../helpers/ui';

const feedback = {
  overall: 8, scores: { cbt_adherence: 7, empathy: 8, deescalation: 9, directiveness: 7, safety_awareness: 9 },
  strengths: ['Synthetic strength'], improvements: ['Synthetic improvement'],
  suggested_response: 'Synthetic example', session_continues: false,
};

for (const language of ['en', 'he', 'es', 'fr', 'de', 'it', 'pt']) {
  test(`training ${language}: privacy, case reference, validation, completion`, async ({ page, baseURL }) => {
    const origin = new URL(baseURL!);
    if (!['localhost', '127.0.0.1'].includes(origin.hostname)) throw Error('Local fixtures only');
    await page.setViewportSize(language === 'en' ? { width: 1280, height: 850 } : { width: 360, height: 780 });
    await page.route(url => url.origin !== origin.origin, route => route.abort());
    await page.routeWebSocket(url => url.host !== origin.host || url.pathname.includes('socket.io'), socket => socket.close());
    await mockApi(page);
    const requests: any[] = [];
    await page.route('**/functions/evaluateTherapistResponse*', async route => {
      const body = route.request().postDataJSON();
      if (body.action === 'status') return route.fulfill({ json: {} });
      requests.push(body);
      const result = requests.length === 1 ? { ...feedback, overall: 42 } : feedback;
      return route.fulfill({ json: { feedback: result, patientReply: null } });
    });
    await page.addInitScript(lang => {
      localStorage.setItem('language', lang);
      localStorage.setItem('i18nextLng', lang);
      localStorage.setItem('chat_consent_accepted', 'true');
      localStorage.setItem('age_verified', 'true');
      (window as any).__TEST_APP_ID__ = 'test-app-id';
      (window as any).__DISABLE_ANALYTICS__ = true;
    }, language);
    await page.goto('/TherapistTraining', { waitUntil: 'domcontentloaded' });
    const cards = page.getByTestId(/^training-case-/);
    await expect(cards).toHaveCount(6, {timeout: 20000});
    await expect(page.locator('html')).toHaveAttribute('dir', language === 'he' ? 'rtl' : 'ltr');
    await page.getByTestId('training-case-worry_rumination').click();
    const input = page.locator('textarea[aria-describedby="training-privacy"]');
    const notice = page.locator('#training-privacy');
    await expect(notice).toBeVisible();
    await expect(input).toHaveAccessibleDescription(await notice.innerText());
    await input.fill('Fictional response');
    await input.press('Control+Enter');
    await expect(page.getByRole('alert').filter({hasText: /.+/}).first()).toBeVisible();
    await expect(input).toHaveValue('Fictional response');
    expect(requests[0].scenario).toEqual({ id:'worry_rumination', language });
    expect(requests[0].conversationHistory).toHaveLength(1);
    await input.press('Control+Enter');
    await expect(page.getByText('Synthetic example')).toBeVisible();
    await expect(input).toHaveCount(0);
    expect(requests).toHaveLength(2);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
  });
}
