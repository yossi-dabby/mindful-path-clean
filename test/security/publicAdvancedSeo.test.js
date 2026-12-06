import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { JSDOM } from 'jsdom';
import { renderPublicInformation } from '../../server/public-information.mjs';
import { DISCOVERY_PATHS, discoveryLanguages, discoveryUrl, PUBLIC_DISCOVERY_ORIGIN, renderDiscoveryRobots, isPublicDiscoveryAsset } from '../../server/public-seo.mjs';
import { SHARE_ASSETS, SHARE_WIDTH, SHARE_HEIGHT, shareImagePath } from '../../server/introduction/share-cards.mjs';
import { KNOWLEDGE_ARTICLES, getArticle } from '../../server/introduction/knowledge/catalog.mjs';
import { INFORMATION_LANGUAGES } from '../../src/lib/publicLegalUrls.js';
import { LEGAL_CONTACT_EMAIL } from '../../src/components/legal/legalContent.js';
import { BUSINESS_NAME } from '../../src/components/legal/businessDetails.js';
const schema='https://schema.org/';
const doc=(path,lang)=>new JSDOM(renderPublicInformation(path,lang));
const attribute=(root,selector,name)=>root.querySelector(selector)?.getAttribute(name);
function jpegSize(bytes){
  expect(bytes.subarray(0,2).toString('hex')).toBe('ffd8');
  let i=2;
  while(i<bytes.length){
    if(bytes[i++]!==0xff)throw new Error('Invalid JPEG marker');
    while(bytes[i]===0xff)i++;
    const marker=bytes[i++];
    if(marker===0xd9||marker===0xda)break;
    if(marker===0xd8||marker===1||(marker>=0xd0&&marker<=0xd7))continue;
    const len=bytes.readUInt16BE(i);
    if([0xc0,0xc1,0xc2].includes(marker))return {height:bytes.readUInt16BE(i+3),width:bytes.readUInt16BE(i+5)};
    if(len<2)throw new Error('Invalid JPEG segment');
    i+=len;
  }
  throw new Error('Missing JPEG size');
}
describe('Advanced discovery: actual share artwork and truthful script-free microdata',()=>{
  it('publishes twenty unique, correctly sized share images within the budget',()=>{
    expect(SHARE_ASSETS).toHaveLength(20);
    const digests=new Set();
    let total=0;
    for(const path of SHARE_ASSETS){
      expect(isPublicDiscoveryAsset(path)).toBe(true);
      const bytes=readFileSync(new URL('../../public'+path,import.meta.url));
      expect(jpegSize(bytes)).toEqual({width:SHARE_WIDTH,height:SHARE_HEIGHT});
      expect(bytes.length).toBeLessThan(125000);
      total+=bytes.length;
      digests.add(createHash('sha256').update(bytes).digest('hex'));
      expect(renderDiscoveryRobots('info.mindful-path.me')).toContain('Allow: '+path+'$\n');
      expect(renderDiscoveryRobots('mindful-path-production-7704.up.railway.app')).not.toContain('Allow: '+path+'$');
    }
    expect(digests.size).toBe(20);
    expect(total).toBeLessThan(1600000);
    expect(isPublicDiscoveryAsset('/art/share/v1/unknown.jpg')).toBe(false);
    expect(shareImagePath('/','__proto__')).toBe(shareImagePath('/','en'));
  });
  it.each(INFORMATION_LANGUAGES)('has unique, descriptive metadata and correct share images in %s',lang=>{
    const titles=new Set(),descriptions=new Set();
    for(const path of DISCOVERY_PATHS){
      if(!discoveryLanguages(path).includes(lang))continue;
      const dom=doc(path,lang),d=dom.window.document;
      try{
        expect(d.title.trim().length).toBeGreaterThan(12);
        // Editorial targets, not a claim of a fixed Google character limit.
        expect(d.title.length).toBeLessThanOrEqual(82);
        const desc=attribute(d,'meta[name="description"]','content');
        expect(desc.length).toBeGreaterThan(30);
        expect(desc.length).toBeLessThanOrEqual(180);
        expect(titles.has(d.title)).toBe(false);
        expect(descriptions.has(desc)).toBe(false);
        titles.add(d.title);descriptions.add(desc);
        const image=PUBLIC_DISCOVERY_ORIGIN+shareImagePath(path,lang);
        expect(SHARE_ASSETS).toContain(shareImagePath(path,lang));
        expect(attribute(d,'meta[property="og:image"]','content')).toBe(image);
        expect(attribute(d,'meta[property="og:image:width"]','content')).toBe('1200');
        expect(attribute(d,'meta[property="og:image:height"]','content')).toBe('630');
        expect(attribute(d,'meta[property="og:image:type"]','content')).toBe('image/jpeg');
        expect(attribute(d,'meta[name="twitter:card"]','content')).toBe('summary_large_image');
        expect(attribute(d,'meta[name="twitter:image"]','content')).toBe(image);
        expect(attribute(d,'meta[name="twitter:image:alt"]','content')).toBe(attribute(d,'meta[property="og:image:alt"]','content'));
        const socialLocale=attribute(d,'meta[property="og:locale"]','content');
        expect(socialLocale).toMatch(new RegExp('^'+lang+'_[A-Z]{2}$'));
        const alternate=[...d.querySelectorAll('meta[property="og:locale:alternate"]')].map(e=>e.content);
        expect(new Set(alternate).size).toBe(6);
        expect(alternate).not.toContain(socialLocale);
        expect(attribute(d,'meta[name="robots"]','content')).toBe('max-image-preview:large');
        expect(d.querySelectorAll('script,form,input,textarea').length).toBe(0);
        expect(d.querySelector('[itemtype="'+schema+'FAQPage"],[itemtype="'+schema+'Review"],[itemprop="aggregateRating"],[itemtype="'+schema+'MedicalWebPage"],[itemtype="'+schema+'Offer"]')).toBeNull();
      }finally{dom.window.close();}
    }
  });
  it.each(INFORMATION_LANGUAGES)('publishes an accurate WebSite and Organization graph in %s',lang=>{
    const dom=doc('/',lang),d=dom.window.document;
    try{
      const site=d.querySelector('body[itemscope][itemtype="'+schema+'WebSite"]');
      expect(site).toBeTruthy();
      expect(attribute(site,':scope > meta[itemprop="name"]','content')).toBe('Mindful Path');
      expect(attribute(site,':scope > link[itemprop="url"]','href')).toBe(discoveryUrl('/','en'));
      const publisher=site.querySelector('footer[itemscope][itemprop="publisher"][itemtype="'+schema+'Organization"]');
      expect(publisher).toBeTruthy();
      expect(attribute(publisher,'meta[itemprop="legalName"]','content')).toBe(BUSINESS_NAME);
      expect(publisher.textContent).toContain(BUSINESS_NAME);
      expect(attribute(publisher,'meta[itemprop="email"]','content')).toBe(LEGAL_CONTACT_EMAIL);
      expect(attribute(publisher,'link[itemprop="logo"]','href')).toBe(PUBLIC_DISCOVERY_ORIGIN+'/icons/icon-512.png');
      expect(publisher.querySelector('a[href="mailto:'+LEGAL_CONTACT_EMAIL+'"]')).toBeTruthy();
      expect(publisher.querySelector('[itemprop="sameAs"]')).toBeNull();
    }finally{dom.window.close();}
  });
  it.each(INFORMATION_LANGUAGES)('describes the real eight localized articles without inventing authorship or publication dates in %s',lang=>{
    for(const item of KNOWLEDGE_ARTICLES){
      const path='/knowledge/'+item.slug,a=getArticle(path,lang),dom=doc(path,lang),d=dom.window.document;
      try{
        const article=d.querySelector('article[itemscope][itemtype="'+schema+'Article"]');
        expect(article).toBeTruthy();
        expect(article.querySelector('h1[itemprop="headline"]').textContent).toBe(a.title);
        expect(article.querySelector('p[itemprop="description"]').textContent).toBe(a.description);
        expect(attribute(article,'meta[itemprop="inLanguage"]','content')).toBe(lang);
        expect(attribute(article,'link[itemprop="mainEntityOfPage"]','href')).toBe(discoveryUrl(path,lang));
        expect(attribute(article,'img[itemprop="image"]','src')).toBe(shareImagePath(path,lang));
        expect(article.querySelector('[itemprop="articleBody"]').textContent).toContain(a.lead);
        for(const [,body] of a.sections)expect(article.querySelector('[itemprop="articleBody"]').textContent).toContain(body);
        expect(article.querySelector('[itemprop="publisher"][itemtype="'+schema+'Organization"] [itemprop="name"]').textContent).toBe('Mindful Path');
        expect(article.querySelector('[itemprop="author"],[itemprop="reviewedBy"],[itemprop="datePublished"],[itemprop="dateModified"]')).toBeNull();
        const crumb=article.querySelector('nav[itemscope][itemtype="'+schema+'BreadcrumbList"]');
        expect(crumb.getAttribute('aria-label')).toBeTruthy();
        const items=[...crumb.querySelectorAll('[itemprop="itemListElement"][itemscope]')];
        expect(items).toHaveLength(2);
        for(let i=0;i<items.length;i++){
          expect(attribute(items[i],'meta[itemprop="position"]','content')).toBe(String(i+1));
          expect(attribute(items[i],'a[itemprop="item"]','href')).toBe((i===0?'/':'/knowledge')+'?lang='+lang);
          expect(items[i].querySelector('[itemprop="name"]').textContent.trim()).toBeTruthy();
        }
      }finally{dom.window.close();}
    }
  });
});
