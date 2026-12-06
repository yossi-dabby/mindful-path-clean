import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { KNOWLEDGE_ARTICLES, KNOWLEDGE_PATHS, ARTICLE_LANGUAGES, getArticle, getKnowledgeCards, getKnowledgeCopy, articleWords, articleMinutes } from '../../server/introduction/knowledge/catalog.mjs';
import { renderPublicInformation, handlePublicInformation } from '../../server/public-information.mjs';
import { discoveryLanguages, discoveryUrl, renderDiscoveryRobots } from '../../server/public-seo.mjs';
import { INFORMATION_LANGUAGES } from '../../src/lib/publicLegalUrls.js';

const escape = value => value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
describe('Public knowledge center: honest multilingual availability, original articles and evidence',()=>{
  it('publishes eight distinct full articles in all seven languages, with preserved source links',()=>{
    expect(KNOWLEDGE_ARTICLES).toHaveLength(8);
    expect(ARTICLE_LANGUAGES).toEqual(INFORMATION_LANGUAGES);
    expect(new Set(KNOWLEDGE_ARTICLES.map(a=>a.slug)).size).toBe(8);
    expect(KNOWLEDGE_PATHS).toHaveLength(9);
    for(const a of KNOWLEDGE_ARTICLES){
      for(const lang of ARTICLE_LANGUAGES){
        const article=getArticle('/knowledge/'+a.slug,lang);
        expect(article.language).toBe(lang);
        expect(a[lang]).toBeTruthy();
        expect(Object.keys(a[lang]).sort()).toEqual(Object.keys(a.en).sort());
        expect(article.sections).toHaveLength(5);
        for(const pair of article.sections){
          expect(pair).toHaveLength(2);
          expect(pair[0].trim().length).toBeGreaterThan(0);
          expect(pair[1].trim().length).toBeGreaterThan(180);
        }
        if(lang!=='en') {
          for(const field of ['title','description','lead','exampleTitle','example','takeaway']) expect(article[field]).not.toBe(a.en[field]);
          for(let i=0;i<5;i++)expect(article.sections[i][1]).not.toBe(a.en.sections[i][1]);
        }
        expect(article.sources).toEqual(getArticle('/knowledge/'+a.slug,'en').sources);
        expect(articleWords(article)).toBeGreaterThanOrEqual(lang==='en'?500:350);
        expect(articleMinutes(article)).toBeGreaterThanOrEqual(3);
        expect(article.sources.length).toBeGreaterThanOrEqual(2);
        for(const source of article.sources){
          const u=new URL(source.url);
          expect(u.protocol).toBe('https:');
          expect(['www.nhs.uk','www.nccih.nih.gov','tdr.who.int','www.who.int']).toContain(u.hostname);
          expect(u.search).toBe('');
        }
        expect(article.title.trim()).not.toBe('');
        expect(article.description.trim()).not.toBe('');
        expect(article.example.trim()).not.toBe('');
        expect(article.takeaway.trim()).not.toBe('');
        const html=renderPublicInformation('/knowledge/'+a.slug,lang);
        expect(html.match(/<h1\b/g)).toHaveLength(1);
        expect(html).toContain('data-knowledge-article="'+a.slug+'"');
        expect(html).toContain(escape(article.lead));
        expect(html).toContain(escape(getKnowledgeCopy(lang).editorialNote));
        expect(html).toContain(escape(getKnowledgeCopy(lang).sourceNote));
        expect(html).toContain('href="/features?lang='+lang+'#'+a.feature+'"');
        for(const [title,content] of article.sections){
          expect(html).toContain(escape(title));
          expect(html).toContain(escape(content));
        }
        for(const source of article.sources)expect(html).toContain('href="'+escape(source.url)+'"');
        if(a.demo)expect(html).toContain('href="/tour?lang='+lang+'#'+a.demo+'"');
        expect(html).not.toMatch(/<script|<form|<input|<iframe|undefined|clinically proven|100% private|buy\.paddle\.com/i);
        expect(discoveryLanguages('/knowledge/'+a.slug)).toEqual(ARTICLE_LANGUAGES);
        expect(html.match(/<link rel="alternate" hreflang=/g)).toHaveLength(8);
        expect(html).toContain('href="'+discoveryUrl('/knowledge/'+a.slug,lang)+'"');
      }
    }
  });
  it.each(INFORMATION_LANGUAGES)('localizes the full library and the actual article language in %s',lang=>{
    const k=getKnowledgeCopy(lang),cards=getKnowledgeCards(lang),html=renderPublicInformation('/knowledge',lang);
    for(const v of Object.values(k))expect(v.trim()).not.toBe('');
    expect(cards).toHaveLength(8);
    expect(html.match(/data-article=/g)).toHaveLength(8);
    expect(html.match(/<h1\b/g)).toHaveLength(1);
    expect(html).toContain('<html lang="'+lang+'" dir="'+(lang==='he'?'rtl':'ltr')+'">');
    expect(html).toContain(escape(k.editorialNote));
    expect(html).toContain(escape(k.lead));
    expect(html.match(/<link rel="alternate" hreflang=/g)).toHaveLength(8);
    expect(html).not.toContain('class="knowledge-translation"');
    for(const card of cards){
      expect(html).toContain(escape(card.title));
      expect(html).toContain(escape(card.description));
      expect(card.language).toBe(lang);
      expect(card.title).toBe(getArticle(card.path,lang).title);
      expect(html).toContain('href="'+card.path+'?lang='+lang+'"');
    }
    expect(renderPublicInformation('/',lang)).toContain('href="/knowledge?lang='+lang+'"');
    expect(html).not.toMatch(/<script|<form|<input|<iframe|undefined|buy\.paddle\.com/i);
  });
  it('keeps the full translations tied to the English source revision',()=>{
    const digests=JSON.parse(readFileSync(new URL('../../server/introduction/knowledge/translations/source-digests.json',import.meta.url),'utf8'));
    expect(Object.keys(digests).sort()).toEqual(KNOWLEDGE_ARTICLES.map(a=>a.slug).sort());
    for(const a of KNOWLEDGE_ARTICLES){
      expect(createHash('sha256').update(JSON.stringify(a.en)).digest('hex')).toBe(digests[a.slug]);
      const bodies=ARTICLE_LANGUAGES.map(lang=>JSON.stringify(a[lang]));
      expect(new Set(bodies).size).toBe(ARTICLE_LANGUAGES.length);
      for(const lang of ARTICLE_LANGUAGES){
        const translated=a[lang];
        expect(translated.sections).toHaveLength(a.en.sections.length);
        // Catch missing numeric example values; semantic review remains editorial.
        if(a.slug==='mood-tracking')expect(translated.sections[2][1]).toContain('3, 4, 3, 2, 4, 5');
        if(a.slug==='seven-day-start'&&lang!=='en'){
          for(const [index,days] of [[0,['1','2']],[1,['3']],[2,['4','5']],[3,['6','7']]]) {
            for(const day of days)expect(translated.sections[index][0]).toContain(day);
          }
        }
      }
    }
  });
  it('keeps knowledge routes limited to the information host, rejects unknown slugs and advertises no nonexistent language',()=>{
    for(const host of ['app.mindful-path.me','mindful-path.me','mindful-path-production-7704.up.railway.app','info.mindful-path.me.evil.test']){
      for(const path of KNOWLEDGE_PATHS){
        expect(handlePublicInformation({url:path,headers:{host,'x-forwarded-host':'info.mindful-path.me'},method:'GET'},{})).toBe(false);
        expect(renderDiscoveryRobots(host)).not.toContain('Allow: '+path+'$');
      }
    }
    const sitemap=readFileSync(new URL('../../public/sitemap.xml',import.meta.url),'utf8');
    for(const a of KNOWLEDGE_ARTICLES)for(const lang of INFORMATION_LANGUAGES)expect(sitemap).toContain('/knowledge/'+a.slug+'?lang='+lang+'</loc>');
    expect(getArticle('/knowledge/__proto__','en')).toBeNull();
  });
});
