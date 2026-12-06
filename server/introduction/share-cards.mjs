// Exact public share asset allowlist. All graphics are generated from approved brand art and original UI illustrations.
import { INFORMATION_LANGUAGES } from '../../src/lib/publicLegalUrls.js';
import { KNOWLEDGE_ARTICLES } from './knowledge/catalog.mjs';

export const SHARE_WIDTH=1200;
export const SHARE_HEIGHT=630;
export const SHARE_PREFIX='/art/share/v1/';
export const SHARE_TOPICS=Object.freeze(['features','tour','knowledge','faq','start']);
const articleSlugs=Object.freeze(KNOWLEDGE_ARTICLES.map(a=>a.slug));
export const SHARE_ASSETS=Object.freeze([
 ...INFORMATION_LANGUAGES.map(lang=>SHARE_PREFIX+'home-'+lang+'.jpg'),
 ...SHARE_TOPICS.map(topic=>SHARE_PREFIX+topic+'.jpg'),
 ...articleSlugs.map(slug=>SHARE_PREFIX+'article-'+slug+'.jpg'),
]);
export function shareImagePath(pathname,language='en'){
 const lang=INFORMATION_LANGUAGES.includes(language)?language:'en';
 const slug=pathname.startsWith('/knowledge/')?pathname.slice('/knowledge/'.length):null;
 if(slug&&articleSlugs.includes(slug))return SHARE_PREFIX+'article-'+slug+'.jpg';
 const topic=pathname.slice(1);
 if(SHARE_TOPICS.includes(topic))return SHARE_PREFIX+topic+'.jpg';
 return SHARE_PREFIX+'home-'+lang+'.jpg';
}
