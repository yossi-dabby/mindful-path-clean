import { expect, it } from 'vitest';
import { JSDOM } from 'jsdom';
import { appSignInPath } from '../../src/lib/authReturnTo';
import { INFORMATION_LANGUAGES } from '../../src/lib/publicLegalUrls';
import { renderPublicInformation } from '../../server/public-information.mjs';
import { getEntryCopy } from '../../server/introduction/app-entry.mjs';

it.each(INFORMATION_LANGUAGES)('shows localized help, policies and a single private destination for %s', lang => {
  const origin = 'https://app.mindful-path.me';
  const { window } = new JSDOM(renderPublicInformation('/app', lang));
  const doc = window.document;
  expect(doc.querySelector('form, input, iframe, script')).toBeNull();
  const help = getEntryCopy(lang).signInHelp;
  expect(doc.querySelector('.entry-help').textContent).toBe(help);
  if (lang === 'he') expect(help).toContain('עברית');
  expect(doc.querySelectorAll('.locale-menu a')).toHaveLength(7);
  for (const name of ['privacy', 'terms']) {
    expect(doc.querySelector('.entry-policies a[href="/' + name + '?lang=' + lang + '"]')).toBeTruthy();
  }
  const destination = doc.querySelector('.entry .hero-buttons a').href;
  expect(destination).toBe(origin + '/signin?lang=' + lang);
  expect(destination).toBe(origin + appSignInPath(lang));
  window.close();
  expect(renderPublicInformation('/start', lang)).toContain(help);
});

it.each(INFORMATION_LANGUAGES)('only explains the English provider labels on the Hebrew entry page (%s)', lang => {
  const { window } = new JSDOM(renderPublicInformation('/app', lang));
  const guide = window.document.querySelector('details.entry-guide');
  if (lang === 'he') {
    expect(guide.querySelector('summary').textContent).toContain('עזרה');
    expect([...guide.querySelectorAll('bdi[lang=en][dir=ltr]')].map(node => node.textContent))
      .toEqual(['Email', 'Password', 'Sign in', 'Forgot password?', 'Back to sign in']);
    expect(guide.querySelector('a, form, input, button')).toBeNull();
  } else expect(guide).toBeNull();
  window.close();
});

it('exposes a Hebrew recovery route before sign-in without collecting account details', () => {
  for (const path of ['/app', '/start']) {
    const { window } = new JSDOM(renderPublicInformation(path, 'he'));
    const recovery = window.document.querySelector('.entry-recovery');
    expect(recovery.closest('details, [hidden]')).toBeNull();
    expect(recovery.textContent).toContain('הכניסה לא הצליחה');
    expect(recovery.querySelector('bdi').textContent).toBe('Invalid credentials');
    expect(recovery.querySelector('a').href).toBe('https://app.mindful-path.me/forgot-password?lang=he');
    expect(window.document.querySelector('input,form,script')).toBeNull();
    window.close();
  }
});
