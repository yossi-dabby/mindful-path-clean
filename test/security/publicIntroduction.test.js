import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { getIntroductionCopy, featureInventory } from '../../server/introduction/copy.mjs';
import { getTourCopy, TOUR_ASSETS } from '../../server/introduction/tour-copy.mjs';
import { renderPublicInformation, handlePublicInformation } from '../../server/public-information.mjs';
import { PUBLIC_DISCOVERY_ORIGIN, renderDiscoveryRobots } from '../../server/public-seo.mjs';
import { INFORMATION_LANGUAGES, PUBLIC_INFORMATION_ORIGIN } from '../../src/lib/publicLegalUrls.js';
import { getCommercialCopy, COMMERCIAL_OFFER } from '../../src/components/legal/commercialContent.js';

const ids = ['journal','mood','practice','ai','goals','journeys','games','videos','resources','analytics'];
const read = path => readFileSync(new URL('../../'+path,import.meta.url),'utf8');
const escape = value => value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');

describe('Premium public introduction — approved design, feature scope and discovery', () => {
  it('maps the ten feature families to existing app pages and excludes restricted forms', () => {
    expect(featureInventory.map(f => f.id)).toEqual(ids);
    expect(featureInventory.filter(f => f.premium).map(f => f.id)).toEqual(['analytics']);
    for (const feature of featureInventory) {
      for (const route of feature.routes) expect(read('src/pages/'+route+'.jsx')).toBeTruthy();
      expect(feature.routes).not.toContain('TherapeuticForms');
      for (const key of ['title','summary','detail','example']) {
        expect(feature[key]).toHaveLength(7);
        for (const value of feature[key]) expect(value.trim().length).toBeGreaterThan(0);
      }
    }
    expect(JSON.parse(read('src/data/therapeuticForms/content-status.json')).contentAvailable).toBe(false);
  });
  it.each(INFORMATION_LANGUAGES)('renders complete localized home and detail documents in %s', lang => {
    const c = getIntroductionCopy(lang);
    const commerce = getCommercialCopy(lang);
    for (const value of Object.values(c)) if (typeof value === 'string') expect(value.trim()).not.toBe('');
    expect(c.days).toHaveLength(7);
    const home = renderPublicInformation('/',lang);
    const detail = renderPublicInformation('/features',lang);
    for (const html of [home,detail]) {
      expect(html.match(/<h1\b/g)).toHaveLength(1);
      expect(html.match(/data-feature=/g)).toHaveLength(10);
      expect(html).toContain('<html lang="'+lang+'" dir="'+(lang==='he'?'rtl':'ltr')+'">');
      expect(html).toContain(escape(c.adult));
      expect(html).toContain('href="https://app.mindful-path.me/signin?lang='+lang+'"');
      expect(html).toContain('href="/account-deletion?lang='+lang+'"');
      expect(html).toContain('href="/data-deletion?lang='+lang+'"');
      expect(html).toContain('href="/privacy?lang='+lang+'"');
      expect(html).toContain(escape(c.premiumLabel));
      expect(html).not.toMatch(/<script|<form|<input|<iframe|onload=|onclick=|undefined|checkout\.stripe\.com|buy\.paddle\.com|\/api\//i);
      for (const code of INFORMATION_LANGUAGES) expect(html).toContain('hreflang="'+code+'"');
    }
    expect(home).toContain(escape(commerce.availability));
    expect(home).toContain(escape(commerce.how));
    expect(home).toContain(escape(commerce.included));
    expect(home).toContain(escape(commerce.priceDetail));
    expect(home).toContain(escape(commerce.refund));
    expect(home).toContain(new Intl.NumberFormat(lang,{minimumFractionDigits:2,maximumFractionDigits:2}).format(COMMERCIAL_OFFER.monthlyUsd)+' USD');
    expect(home).toContain('/art/botanical/garden-path-v2.webp');
    expect(home).toContain(escape(c.sample));
    expect(home.match(/data-day=/g)).toHaveLength(7);
    for (let i=0;i<7;i++) {
      expect(home).toContain('data-day="'+(i+1)+'"');
      expect(home).toContain(escape(c.days[i].title));
      expect(home).toContain(escape(c.days[i].description));
    }
    for (const f of c.features) {
      expect(home).toContain('/features?lang='+lang+'#'+f.id);
      expect(home).toContain(escape(f.summary));
      expect(detail).toContain('id="'+f.id+'" data-feature="'+f.id+'"');
      expect(detail).toContain(escape(f.detail));
      expect(detail).toContain(escape(f.example));
    }
  });
  it('keeps the expanded public experience limited to the canonical information host', () => {
    for (const host of ['mindful-path.me','app.mindful-path.me','mindful-path-production-7704.up.railway.app','info.mindful-path.me.evil.test']) {
      expect(handlePublicInformation({url:'/features?lang=he',headers:{host,'x-forwarded-host':'info.mindful-path.me'},method:'GET'},{})).toBe(false);
      expect(renderDiscoveryRobots(host)).not.toContain('Allow: /features$');
    }
    const robots=renderDiscoveryRobots('info.mindful-path.me');
    expect(robots).toContain('Allow: /features$');
    expect(robots).toContain('Allow: /art/botanical/garden-path-v2.webp$');
  });
  it('retains the approved illustration-only design and safe localization defaults',()=>{
    const english=renderPublicInformation('/','en');
    for (const bad of ['__proto__','constructor','<script>bad</script>']) {
      expect(renderPublicInformation('/',bad)).toBe(english);
    }
    expect(english).toContain('prefers-reduced-motion');
    expect(english).toContain('class="skip" href="#main"');
    expect(english).toContain('id="main"');
    expect(english).toContain('class="locale"');
    expect(english).not.toMatch(/100% private|clinically proven|cure anxiety|free trial now/i);
  });
});

describe('Public tour — real synthetic screenshots and no-input examples',()=>{
  it.each(INFORMATION_LANGUAGES)('has complete accessible public examples in %s',lang=>{
    const c=getIntroductionCopy(lang),t=getTourCopy(lang),html=renderPublicInformation('/tour',lang);
    for(const v of Object.values(t)) expect(v.trim()).not.toBe('');
    expect(html.match(/<h1\b/g)).toHaveLength(1);
    expect(html.match(/data-demo=/g)).toHaveLength(4);
    expect(html.match(/data-demo-step=/g)).toHaveLength(15);
    expect(html.match(/<summary\b/g)).toHaveLength(16);
    expect(html).toContain(escape(t.noData));
    expect(html).toContain(escape(t.screenNote));
    expect(html).toContain(escape(c.adult));
    expect(html).toContain('href="/privacy?lang='+lang+'"');
    expect(html).not.toMatch(/<script|<form|<input|<textarea|<iframe|onload=|onclick=|undefined|\/api\//i);
    const shotLang=lang==='he'?'he':'en';
    for(const name of ['home','journal','mood','path']) expect(html).toContain('/art/tour/'+shotLang+'-'+name+'.jpg');
    if(lang!==shotLang)expect(html).toContain(escape(t.screenEnglish));
    for(const day of c.days)expect(html).toContain(escape(day.title));
    expect(renderPublicInformation('/',lang)).toContain('href="/tour?lang='+lang+'"');
  });
  it('publishes an exact allowlist of eight JPEGs captured from the app fixture',()=>{
    expect(TOUR_ASSETS).toHaveLength(8);
    for(const asset of TOUR_ASSETS){
      const b=readFileSync(new URL('../../public'+asset,import.meta.url));
      expect(b.subarray(0,3).toString('hex')).toBe('ffd8ff');
      expect(b.length).toBeLessThan(100000);
      expect(renderDiscoveryRobots('info.mindful-path.me')).toContain('Allow: '+asset+'$');
    }
    for(const host of ['app.mindful-path.me','mindful-path.me','mindful-path-production-7704.up.railway.app','info.mindful-path.me.evil.test']){
      expect(handlePublicInformation({url:'/tour?lang=he',headers:{host,'x-forwarded-host':'info.mindful-path.me'},method:'GET'},{})).toBe(false);
    }
  });
});

describe('Invitation-only access and public Premium examples', () => {
  const invitation = { en: /invitation/i, he: /הזמנה|מוזמנים/, es: /invitación/i, fr: /invitation/i, de: /Einladung/, it: /invito/i, pt: /convite/i };
  it.each(INFORMATION_LANGUAGES)('preserves private access and the pre-launch offer in %s', lang => {
    for (const path of ['/', '/app', '/start', '/faq', '/about', '/features', '/tour', '/knowledge/cbt-basics']) {
      const main = renderPublicInformation(path, lang).split('<main')[1].split('</main>')[0];
      expect(main).toMatch(invitation[lang]);
      expect(main).not.toMatch(/create-account option|sign in or create|create an account|\/register\b/i);
    }
    const offer = getCommercialCopy(lang);
    for (const path of ['/', '/faq', '/pricing', '/refunds', '/terms']) {
      const html = renderPublicInformation(path, lang);
      expect(html).not.toMatch(/paddle|creem\.io|checkout\.stripe\.com/i);
      expect(html).toContain(escape(offer.refund));
      expect(offer.refund).toContain('14');
    }
    expect(COMMERCIAL_OFFER.monthlyUsd).toBe(9.99);
    expect(COMMERCIAL_OFFER.firstPurchaseRefundDays).toBe(14);
  });

  it.each(INFORMATION_LANGUAGES)('keeps pricing samples on the public tour across hosts in %s', lang => {
    const hosts = [new URL(PUBLIC_DISCOVERY_ORIGIN).host, 'app.mindful-path.me', new URL(PUBLIC_INFORMATION_ORIGIN).host];
    for (const host of hosts) {
      const req = { method: 'GET', url: `/pricing?lang=${lang}`, headers: { host } };
      const res = {
        writeHead(status) { this.status = status; },
        end(body) { this.html = String(body); },
      };
      expect(handlePublicInformation(req, res)).toBe(true);
      expect(res.status).toBe(200);
      expect(res.html).toContain(`href="${PUBLIC_DISCOVERY_ORIGIN}/tour?lang=${lang}#premium-example"`);
      expect(res.html).not.toMatch(/href="\/tour[^"]*#premium-example"/);
    }
  });

  it.each(INFORMATION_LANGUAGES)('offers a static and accessible sample in %s', lang => {
    for (const path of ['/', '/app']) {
      const html = renderPublicInformation(path, lang);
      expect(html).toContain(`href="/tour?lang=${lang}#premium-example"`);
    }
    const tour = renderPublicInformation('/tour', lang);
    expect(tour.match(/id="premium-example"/g)).toHaveLength(1);
    const sample = tour.split('id="premium-example"')[1].split('</section>')[0];
    expect(sample).toContain('Premium');
    expect(sample).toContain(`href="/pricing?lang=${lang}"`);
    expect(sample.match(/<polyline /g)).toHaveLength(2);
    expect(sample.match(/<th scope="row">/g)).toHaveLength(7);
    expect(sample.match(/<td><bdi>[1-5]\/5<\/bdi><\/td>/g)).toHaveLength(14);
    expect(sample.match(/class="report-bar"/g)).toHaveLength(4);
    expect(sample).not.toMatch(/https?:|<img|<video|<input|<script|<form|<iframe|\/api\/|undefined/);
  });
});
