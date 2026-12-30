import { expect, it } from 'vitest';
import { JSDOM } from 'jsdom';
import { signedOutLanding } from '../../src/lib/authReturnTo';
import { INFORMATION_LANGUAGES } from '../../src/lib/publicLegalUrls';
import { renderPublicInformation } from '../../server/public-information.mjs';
import { getEntryCopy } from '../../server/introduction/app-entry.mjs';

it.each(INFORMATION_LANGUAGES)('shows localized help, policies and a single private destination for %s', lang => {
  const origin = 'https://app.mindful-path.me';
  const href = origin + '/Journal?token=fixture#sensitive';
  expect(signedOutLanding(href, lang)).toBe('https://mindful-path.me/app?lang=' + lang);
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
  expect(doc.querySelector('.entry .hero-buttons a').href).toBe(origin + '/signin?lang=' + lang);
  window.close();
  expect(renderPublicInformation('/start', lang)).toContain(help);
});

it('keeps previews on their own origin and never accepts a destination from the caller', () => {
  expect(signedOutLanding('https://preview.invalid/Chat?returnTo=/x', 'he-IL')).toBe('https://preview.invalid/signin?lang=he');
  expect(signedOutLanding('https://app.mindful-path.me/', 'invalid')).toBe('https://mindful-path.me/app?lang=en');
});
