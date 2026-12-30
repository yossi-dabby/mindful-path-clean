import { describe, expect, it } from 'vitest';
import { getTrustCopy, TRUST_PATHS } from '../../server/introduction/trust-copy.mjs';
import { getFaqEntries } from '../../server/introduction/trust.mjs';
import { getIntroductionCopy } from '../../server/introduction/copy.mjs';
import { renderPublicInformation, handlePublicInformation } from '../../server/public-information.mjs';
import { discoveryUrl, renderDiscoveryRobots, DISCOVERY_PATHS } from '../../server/public-seo.mjs';
import { getLegalCopy, LEGAL_CONTACT_EMAIL } from '../../src/components/legal/legalContent.js';
import { getCommercialCopy, COMMERCIAL_OFFER } from '../../src/components/legal/commercialContent.js';
import { stage6UiCopy } from '../../src/components/i18n/stage6UiTranslations.js';
import { INFORMATION_LANGUAGES } from '../../src/lib/publicLegalUrls.js';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const expectedIds=['what','age','care','try','account','seven-days','languages','ai','data','export','delete','premium','price','refund','support'];
const entry=lang=>'https://app.mindful-path.me/signin?lang='+lang;
describe('Public FAQ and account bridge: all locales, source fidelity and public boundaries',()=>{
 it.each(INFORMATION_LANGUAGES)('renders complete FAQ and account choices in %s',lang=>{
  const t=getTrustCopy(lang),c=getIntroductionCopy(lang),legal=getLegalCopy(lang),ui=stage6UiCopy[lang],commerce=getCommercialCopy(lang);
  for(const v of Object.values(t))if(typeof v==='string')expect(v.trim()).not.toBe('');
  const entries=getFaqEntries(c,lang,legal,ui,commerce,COMMERCIAL_OFFER);
  expect(entries.map(q=>q.id)).toEqual(expectedIds);
  expect(new Set(entries.map(q=>q.question)).size).toBe(15);
  const lookup=id=>entries.find(q=>q.id===id);
  expect(lookup('delete').paragraphs.slice(-3)).toEqual(legal.providerLimits.paragraphs);
  expect(lookup('premium').paragraphs).toEqual([commerce.included,commerce.limits]);
  expect(lookup('price').paragraphs[0]).toBe(commerce.availability);
  expect(lookup('price').paragraphs[1]).toContain(new Intl.NumberFormat(lang,{minimumFractionDigits:2,maximumFractionDigits:2}).format(COMMERCIAL_OFFER.monthlyUsd)+' USD');
  expect(lookup('refund').paragraphs).toEqual([commerce.renew,commerce.refund,commerce.renewalRefund,commerce.stores,commerce.accessEnd]);
  expect(lookup('care').paragraphs).toEqual([ui.about_limits,t.emergency]);
  const faq=renderPublicInformation('/faq',lang),start=renderPublicInformation('/start',lang),home=renderPublicInformation('/',lang);
  for(const [path,html] of [['/faq',faq],['/start',start]]){
   expect(html.match(/<h1\b/g)).toHaveLength(1);
   expect(html).toContain('<html lang="'+lang+'" dir="'+(lang==='he'?'rtl':'ltr')+'">');
   expect(html).toContain('rel="canonical" href="'+discoveryUrl(path,lang)+'"');
   expect(html.match(/<link rel="alternate" hreflang=/g)).toHaveLength(8);
   expect(html).toContain('href="'+entry(lang)+'"');
   expect(html).toContain('href="/privacy?lang='+lang+'"');
   expect(html).toContain('href="mailto:'+LEGAL_CONTACT_EMAIL+'"');
   expect(html).not.toMatch(/<script|<form|<input|<textarea|<iframe|onclick=|undefined|\/api\/|buy\.paddle\.com|checkout\.stripe\.com/i);
  }
  expect(faq.match(/data-faq=/g)).toHaveLength(15);
  expect(home.match(/data-faq=/g)).toHaveLength(4);
  for(const q of entries){
   expect(q.question.trim().length).toBeGreaterThan(5);
   expect(q.paragraphs.every(p=>typeof p==='string'&&p.trim().length>5)).toBe(true);
   expect(faq).toContain('id="faq-'+q.id+'" data-faq="'+q.id+'"');
   expect(faq).toContain(esc(q.question));
   for(const p of q.paragraphs)expect(faq).toContain(esc(p));
   for(const l of q.links){
    expect(l.label.trim()).not.toBe('');
    const url=new URL(l.href,'https://info.mindful-path.me');
    expect(DISCOVERY_PATHS).toContain(url.pathname);
    expect(url.searchParams.get('lang')).toBe(lang);
    expect(faq).toContain('href="'+esc(l.href)+'"');
    if(url.hash)expect(renderPublicInformation(url.pathname,lang)).toContain('id="'+url.hash.slice(1)+'"');
   }
  }
  expect(start.match(/data-start=/g)).toHaveLength(3);
  for(const id of ['explore','new','existing'])expect(start).toContain('data-start="'+id+'"');
  for(const text of [t.newText,t.existingText,t.beforeText,t.emergency,commerce.availability,c.adult,c.rightsText])expect(start).toContain(esc(text));
  expect(start).toContain('href="/tour?lang='+lang+'"');
  expect(start).toContain('href="/knowledge?lang='+lang+'"');
  expect(start).toContain('href="/account-deletion?lang='+lang+'"');
  expect(home).toContain('href="/faq?lang='+lang+'"');
  expect(home).toContain('href="/start?lang='+lang+'"');
  expect(start).not.toContain('https://app.mindful-path.me/register');
 });
 it('never renders FAQ or onboarding on app or lookalike hosts',()=>{
  for(const host of ['mindful-path.me','app.mindful-path.me','mindful-path-production-7704.up.railway.app','info.mindful-path.me.evil.test'])for(const path of TRUST_PATHS){
   expect(handlePublicInformation({url:path,method:'GET',headers:{host,'x-forwarded-host':'info.mindful-path.me'}},{})).toBe(false);
   expect(renderDiscoveryRobots(host)).not.toContain('Allow: '+path+'$');
  }
 });
});
