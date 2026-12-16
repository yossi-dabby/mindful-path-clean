import { describe, expect, it } from 'vitest';
import { renderPublicInformation } from '../../server/public-information.mjs';
import { DISCOVERY_PATHS } from '../../server/public-seo.mjs';
import { INFORMATION_LANGUAGES } from '../../src/lib/publicLegalUrls.js';

const policies = ['/pricing', '/terms', '/refunds', '/privacy'];

describe('Public pricing and policies before login', () => {
  it.each(INFORMATION_LANGUAGES)('links directly to localized pages in the first header for %s', lang => {
    for (const path of new Set(['/', '/features', '/tour', '/faq', '/start', '/about', '/contact', ...policies, ...DISCOVERY_PATHS])) {
      const html = renderPublicInformation(path, lang);
      const locale = html.match(/<html lang="([^"]+)"/)?.[1];
      const header = html.match(/<header\b[^>]*>([\s\S]*?)<\/header>/)?.[1];
      const nav = header?.match(/<nav class="policy-nav" aria-label="[^"]+">([\s\S]*?)<\/nav>/)?.[1];
      expect(nav, path).toBeTruthy();
      expect(header).not.toMatch(/<details[^>]*>[^]*<nav class="policy-nav"[^]*<\/details>/);
      const anchors = [...nav.matchAll(/<a href="([^"]+)"( aria-current="page")?>([^<]+)<\/a>/g)];
      expect(anchors.map(a => a[1])).toEqual(policies.map(p => p + '?lang=' + locale));
      expect(anchors.filter(a => a[2]).map(a => a[1])).toEqual(policies.includes(path) ? [path + '?lang=' + lang] : []);
      expect(anchors.every(a => a[3].trim() && !/undefined|null/.test(a[3]))).toBe(true);
    }
    for (const path of policies) {
      const html = renderPublicInformation(path, lang);
      expect(html).toContain('<html lang="' + lang + '"');
      expect(html).toContain('<main id="main"');
      expect(html).not.toMatch(/<form|<script|buy\.paddle\.com/);
      if (path === '/terms') expect(html.split('</main>')[0]).toContain('דבי יוסף ודבי נצחיה');
    }
  });
});
