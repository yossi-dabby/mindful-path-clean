// Reproducible, isolated brand-art composition. No external images, real users or AI calls.
// Run from the repo root with installed Playwright Chromium:
// node scripts/generate-public-share-art.mjs
import { chromium } from 'playwright';
import { readFile,mkdir,writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { getIntroductionCopy } from '../server/introduction/copy.mjs';
import { INFORMATION_LANGUAGES } from '../src/lib/publicLegalUrls.js';
import { KNOWLEDGE_ARTICLES } from '../server/introduction/knowledge/catalog.mjs';
import { KNOWLEDGE_ARTWORK } from '../server/introduction/knowledge/artwork.mjs';
import { SHARE_WIDTH,SHARE_HEIGHT,SHARE_TOPICS,SHARE_ASSETS,SHARE_PREFIX } from '../server/introduction/share-cards.mjs';
const dir='public'+SHARE_PREFIX;
await mkdir(dir,{recursive:true});
const uri=async (file,type)=>'data:'+type+';base64,'+(await readFile(file)).toString('base64');
const garden=await uri('public/art/botanical/garden-path-v2.webp','image/webp');
const logo=await uri('public/icons/icon-192.png','image/png');
const leaf=await uri('public/art/botanical/leaves.svg','image/svg+xml');
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const topics={
 features:'<rect x="24" y="25" width="58" height="48" rx="12"/><rect x="98" y="25" width="58" height="48" rx="12"/><rect x="24" y="87" width="58" height="48" rx="12"/><rect x="98" y="87" width="58" height="48" rx="12"/><path d="M38 49h30M53 34v30M111 57l14-15 14 11M41 112h25m48-9h29m-29 12h21"/>',
 tour:'<rect x="55" y="14" width="70" height="132" rx="14"/><path d="M78 26h24M67 42h46v25H67zM67 80h46M67 92h46M67 104h30"/><circle cx="90" cy="132" r="4"/>',
 knowledge:'<path d="M24 38c28-14 46-10 66 3v94c-22-16-40-18-66-5zM156 38c-28-14-46-10-66 3v94c22-16 40-18 66-5zM38 59c16-6 27-5 38 2M38 76c16-6 27-5 38 2M104 61c11-7 22-8 38-2M104 78c11-7 22-8 38-2"/>',
 faq:'<path d="M28 30h112v80H80l-30 25v-25H28z"/><path d="M72 54c3-19 39-20 39 2 0 12-20 15-20 27"/><circle cx="91" cy="96" r="2.5"/>',
 start:'<path d="M90 135V75M90 105C48 105 32 79 33 42c34 2 56 19 57 45M90 90c0-37 24-62 58-66 0 41-24 65-58 70"/><path d="M50 135h80"/>'
};
const css=`
*{box-sizing:border-box}html,body{margin:0;width:1200px;height:630px;overflow:hidden;font-family:Arial,"DejaVu Sans",sans-serif;color:#163b34;background:#f7f3e9}.card{height:630px;width:1200px;position:relative;overflow:hidden}.home{display:grid;grid-template-columns:58% 42%;background:#f7f3e9}.home-copy{padding:55px 50px 45px 64px;display:flex;flex-direction:column;position:relative;z-index:2;min-width:0}.brand{display:flex;align-items:center;gap:15px;font-size:33px;font-weight:750;letter-spacing:-1.3px;direction:ltr}.brand img{width:63px;height:63px;border-radius:17px;box-shadow:0 5px 18px #193b3820}.home-copy[dir=rtl]{padding:55px 64px 45px 50px}.home-copy[dir=rtl] .brand{justify-content:flex-end}.headlines{margin:auto 0;min-height:0}.rule{height:3px;background:#b9924a;width:62px;margin:24px 0}.home h1{font-family:Georgia,"Times New Roman",serif;font-size:57px;font-weight:500;line-height:1.12;letter-spacing:-1.4px;margin:0;overflow-wrap:anywhere}.home h1[dir=rtl]{font-family:Arial,"DejaVu Sans",sans-serif;font-weight:700}.home h1 span{display:block;color:#467363;margin-top:13px}.home .adult{font-size:19px;line-height:1.5;font-weight:500;color:#486358;max-width:520px;margin:0}.domain{font-size:20px;font-weight:700;letter-spacing:.02em;margin-top:22px;color:#28594b;direction:ltr;display:inline-block;align-self:flex-start}.home-copy[dir=rtl] .domain{align-self:flex-end}.garden{position:relative;overflow:hidden;background:#cbdccb}.garden>img{width:100%;height:100%;object-fit:cover;object-position:55% 50%}.garden:after{content:"";position:absolute;inset:25px;border:1px solid #fff9e5bc;border-radius:26px;pointer-events:none}.topic{background:radial-gradient(ellipse at 58% 20%,#eef2e7,#cddfce 70%,#bfd5c2);padding:42px 56px;display:flex;flex-direction:column;justify-content:space-between}.topic .garden-panel{position:absolute;inset:0 0 0 auto;width:42%;opacity:.66;overflow:hidden}.topic .garden-panel img{width:100%;height:100%;object-fit:cover;object-position:55% 70%}.topic .garden-panel:after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,#d5e4d4,transparent 44%)}.topic .brand{position:relative;font-size:27px;gap:12px;z-index:2}.topic .brand img{width:48px;height:48px;border-radius:13px}.topic .art-frame{position:absolute;left:245px;top:64px;width:710px;height:478px;display:grid;place-items:center;isolation:isolate}.topic .art-frame:before{content:"";position:absolute;width:420px;height:420px;border-radius:50%;border:1px solid #6c997e60;box-shadow:0 0 0 27px #f4f7ee60,0 0 0 53px #a4c5ab25;background:#f5f4e8e8;z-index:-1}.topic .art-frame svg{width:305px;height:271px;color:#31634f}.topic .leaf{position:absolute;left:35px;bottom:65px;width:200px;opacity:.40;transform:rotate(-8deg)}.topic .domain{position:relative;z-index:2;font-size:17px}.topic .corner{position:absolute;inset:16px;border:1px solid #6c997e65;border-radius:26px;pointer-events:none}
`;
const brand='<div class="brand"><img src="'+logo+'" alt=""><span>Mindful Path</span></div>';
const doc=(body,lang='en',dir='ltr')=>'<!doctype html><html lang="'+lang+'" dir="'+dir+'"><head><meta charset="utf-8"><style>'+css+'</style></head><body>'+body+'</body></html>';
const browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
const context=await browser.newContext({viewport:{width:SHARE_WIDTH,height:SHARE_HEIGHT},deviceScaleFactor:1,reducedMotion:'reduce'});
const attempted=[];
await context.route('**/*',route=>{if(route.request().url().startsWith('data:'))return route.continue();attempted.push(route.request().url());return route.abort()});
const page=await context.newPage();
const report=[];
try{
 async function capture(name,html){
  await page.setContent(html,{waitUntil:'load'});
  await page.evaluate(async()=>{await document.fonts.ready;for(const im of document.images)await im.decode();});
  const fit=await page.evaluate(()=>{
   const h=document.querySelector('h1'),wrap=document.querySelector('.headlines');
   if(h&&wrap){let size=57;while(size>36&&(h.scrollHeight>300||h.scrollWidth>h.clientWidth+1)){h.style.fontSize=(--size)+'px';}}
   return {width:document.documentElement.scrollWidth,height:document.documentElement.scrollHeight,clipped:[...document.querySelectorAll('.home-copy,.headlines,h1,.adult,.domain')].some(e=>e.scrollWidth>e.clientWidth+2||e.getBoundingClientRect().bottom>630||e.getBoundingClientRect().top<0),images:[...document.images].every(e=>e.complete&&e.naturalWidth>0)};
  });
  assert.equal(fit.width,SHARE_WIDTH);assert.equal(fit.height,SHARE_HEIGHT);assert.equal(fit.clipped,false,name);assert.ok(fit.images);
  const bytes=await page.screenshot({path:dir+name+'.jpg',type:'jpeg',quality:84,animations:'disabled'});
  assert.ok(bytes.length<125000,name+' share asset exceeds budget '+bytes.length);
  report.push({asset:SHARE_PREFIX+name+'.jpg',bytes:bytes.length});
 }
 for(const lang of INFORMATION_LANGUAGES){
  const c=getIntroductionCopy(lang),dir=lang==='he'?'rtl':'ltr';
  await capture('home-'+lang,doc('<div class="card home"><div class="home-copy" dir="'+dir+'">'+brand+'<div class="headlines"><div class="rule"></div><h1 dir="'+dir+'">'+esc(c.heroA)+'<span>'+esc(c.heroB)+'</span></h1></div><p class="adult">'+esc(c.adult)+'</p><span class="domain">info.mindful-path.me</span></div><div class="garden"><img src="'+garden+'" alt=""></div></div>',lang,dir));
 }
 const topicsAll=[...SHARE_TOPICS.map(slug=>({name:slug,art:topics[slug]})),...KNOWLEDGE_ARTICLES.map(a=>({name:'article-'+a.slug,art:KNOWLEDGE_ARTWORK[a.slug]}))];
 for(const item of topicsAll)await capture(item.name,doc('<div class="card topic"><div class="garden-panel"><img src="'+garden+'" alt=""></div><div class="corner"></div><img class="leaf" src="'+leaf+'" alt="">'+brand+'<div class="art-frame"><svg viewBox="0 0 180 160" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">'+item.art+'</svg></div><div class="domain">info.mindful-path.me</div></div>'));
 assert.deepEqual(attempted,[]);
 assert.deepEqual(report.map(r=>r.asset).sort(),[...SHARE_ASSETS].sort());
 console.log(JSON.stringify({assets:report.length,totalBytes:report.reduce((n,r)=>n+r.bytes,0),maxBytes:Math.max(...report.map(r=>r.bytes)),report},null,2));
}finally{await context.close();await browser.close()}
