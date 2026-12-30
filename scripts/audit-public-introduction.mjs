import { PUBLIC_DISCOVERY_ORIGIN } from '../server/public-seo.mjs';
import { chromium } from 'playwright';
import { createAppServer } from '../server/index.mjs';
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
const target=await createAppServer({verifyAdmin:async()=>({status:401})});
target.prependListener('request',req=>{req.headers.host=new URL(PUBLIC_DISCOVERY_ORIGIN).hostname});
await new Promise(resolve=>target.listen(0,'127.0.0.1',resolve));
const origin='http://127.0.0.1:'+target.address().port;
const browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
const locales=['en','he','es','fr','de','it','pt'];
const widths=[320,390,768,1440];
const dir=process.env.INTRO_AUDIT_OUTPUT_DIR || '/tmp/mp-phase3-visual';
await mkdir(dir,{recursive:true});
const results=[];

const films = [
  { id:'what-is-mindful-path', seconds:62.5, cues:[11,13,14,15,13,12,16], seek:31.23 },
  { id:'thought-journal', seconds:75, cues:[11,15,16,16,15,15,17], seek:39.23 },
  { id:'friend', seconds:62.5, cues:[11,13,13,12,13,13,16], seek:33.23 },
  { id:'app-tour', seconds:75.834, cues:[10,15,15,15,15,15,16], seek:37.23 },
  { id:'watch', seconds:87.5, cues:[15,18,17,16,18,17,20], seek:43.23 },
];

// Use the runner's branded Chrome for H.264/AAC playback. The bundled
// Chromium used by the script-free layout audit can lack proprietary codecs.
async function auditFilmPlayback() {
  const chrome = process.env.GITHUB_ACTIONS
    ? await chromium.launch({channel:'chrome',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']})
    : browser;
  try {
    for (const lang of locales) for (const width of [390,1440]) {
      const mobile = width === 390;
      const page = await chrome.newPage({
        viewport:{width,height:mobile?844:1000},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce',
      });
      try {
        await page.route('**/*', r => r.request().url().startsWith(origin+'/') ? r.continue() : r.abort());
        await page.goto(origin+'/?lang='+lang);
        for (const {id, seconds, cues:counts, seek} of films) {
          const cues = counts[['he','es','fr','de','it','pt','en'].indexOf(lang)];
          const player = page.locator('#'+id+' video');
          await player.scrollIntoViewIfNeeded();
          await player.evaluate((v,lang) => {
            if (lang === 'en') v.textTracks[0].mode = 'hidden';
            return v.play();
          },lang);
          await page.waitForFunction(({id,cues}) => {
            const v = document.getElementById(id).querySelector('video');
            return v.currentTime > 0.3 && v.textTracks[0].cues?.length === cues;
          }, {id,cues}, {timeout:12000});
          const track = await player.evaluate(v => {
            const t = v.textTracks[0];
            const subtitles = Array.from(t.cues, c => c.text).join(' ').replace(/\s+/g, ' ');
            const transcript = Array.from(v.parentElement.querySelectorAll('details p'), p => p.textContent).join(' ');
            return { language:t.language, mode:t.mode, matches:subtitles === transcript };
          });
          assert.equal(track.language, lang);
          assert.equal(track.matches, true);
          if (lang !== 'en') assert.equal(track.mode, 'showing');
          const info = await player.evaluate((v,seek) => {
            v.pause();
            const info = { width:v.videoWidth, height:v.videoHeight, duration:v.duration, rate:v.playbackRate, error:v.error?.code||0 };
            v.currentTime = seek;
            return info;
          }, seek);
          assert.deepEqual([info.width,info.height,info.rate,info.error],[1920,1080,1,0]);
          assert.ok(Math.abs(info.duration-seconds)<0.05, id+' duration at normal speed: '+info.duration);
          await page.waitForFunction(({id,seek}) => {
            const v = document.getElementById(id).querySelector('video');
            return !v.seeking && v.readyState >= 2 && Math.abs(v.currentTime-seek)<0.2 && v.textTracks[0].activeCues?.length === 1;
          }, {id,seek}, {timeout:10000});
          await player.screenshot({path:dir+'/'+lang+'-'+width+'-'+id+'-seek.jpg',type:'jpeg',quality:82});
          await player.evaluate(v => { v.currentTime = v.duration-0.8; return v.play(); });
          await page.waitForFunction(id => document.getElementById(id).querySelector('video').ended,id,{timeout:10000});
        }
      } finally { await page.close(); }
    }
  } finally { if (chrome !== browser) await chrome.close(); }
}
try {
 await auditFilmPlayback();
 for(const lang of locales) for(const width of widths) {
   const ctx=await browser.newContext({viewport:{width,height:width<700?844:1000},deviceScaleFactor:1,javaScriptEnabled:false,reducedMotion:'reduce'});
   const external=[],nonReads=[],errors=[],filmRequests=[];
   ctx.on('request', req => {
     if (new URL(req.url()).pathname.endsWith('.mp4')) filmRequests.push(req.url());
   });
   await ctx.route('**/*',route=>{
     const req=route.request();
     if(!req.url().startsWith(origin+'/')){external.push(req.url());return route.abort();}
     if(!['GET','HEAD'].includes(req.method())){nonReads.push(req.method());return route.abort();}
     return route.continue();
   });
   const page=await ctx.newPage();
   page.on('pageerror',e=>errors.push(e.message));
   for(const path of ['/','/features','/tour','/knowledge','/faq','/start','/app']){
     const res=await page.goto(origin+path+'?lang='+lang,{waitUntil:'load',timeout:20000});
     assert.equal(res.status(),200);
     assert.equal(await page.locator('h1').count(),1);
     assert.equal(await page.locator('[data-feature]').count(),['/','/features'].includes(path)?10:0);
     assert.equal(await page.locator('html').getAttribute('dir'),lang==='he'?'rtl':'ltr');
     assert.equal(await page.locator('html').getAttribute('lang'),lang);
     const geometry=await page.evaluate(()=>{
       const rect=e=>e.getBoundingClientRect();
       const visible=e=>{const r=rect(e);const s=getComputedStyle(e);return r.width>0&&r.height>0&&s.display!=='none'&&s.visibility!=='hidden'};
       const bad=[...document.querySelectorAll('main h1, main h2, main h3, main p, main article, main li, main figure, main summary, main table, header .actions, header nav')].filter(visible).filter(e=>rect(e).left<-2||rect(e).right>innerWidth+2||e.scrollWidth>e.clientWidth+3).map(e=>({tag:e.tagName,class:e.className,text:e.textContent.slice(0,60),w:e.clientWidth,sw:e.scrollWidth,l:rect(e).left,r:rect(e).right}));
       const img=[...document.images].filter(e=>e.getAttribute('loading')!=='lazy').map(e=>({src:e.getAttribute('src'),ok:e.complete&&e.naturalWidth>0}));
       const firstCta=rect(document.querySelector('.hero-buttons a'));
       return {overflow:document.documentElement.scrollWidth>innerWidth+1,bad,img,words:document.querySelector('main').innerText.trim().split(/\s+/).length,bodyWords:document.body.innerText.trim().split(/\s+/).length,height:document.documentElement.scrollHeight,ctaY:firstCta.top,ctaBottom:firstCta.bottom};
     });
     assert.equal(geometry.overflow,false,lang+' '+width+' '+path+' document overflow');
     assert.deepEqual(geometry.bad,[],lang+' '+width+' '+path+' text/box overflow '+JSON.stringify(geometry.bad));
     assert.ok(geometry.img.every(i=>i.ok),lang+' '+width+' '+path+' image load '+JSON.stringify(geometry.img));
     if(path==='/'){
       assert.equal(await page.locator('video').count(),films.length);
       assert.deepEqual(filmRequests,[], 'No video download before playback');
       assert.equal(await page.locator('.hero + #what-is-mindful-path video').count(),1);
       assert.equal(await page.locator('section:has(.purpose-grid) + #thought-journal video').count(),1);
       assert.equal(await page.locator('#tools .grid + #friend video').count(),1);
       assert.equal(await page.locator('#tools .compact-grid + #app-tour video').count(),1);
       assert.equal(await page.locator('#watch + section .start-teaser').count(),1);
       for (const {id} of films) {
         await page.locator('a[href="#'+id+'"]').click();
         await page.waitForURL(origin+'/?lang='+lang+'#'+id,{timeout:10000});
         const section=page.locator('#'+id);
         const player=section.locator('video');
         const box=await player.boundingBox();
         assert.ok(box && box.x>=0 && box.x+box.width<=width+1 && Math.abs(box.height-box.width*9/16)<1);
         assert.ok(await player.evaluate(v=>v.paused && v.controls && v.playsInline && !v.autoplay && v.preload==='none'));
         assert.equal(await player.getAttribute('aria-labelledby'),id+'-title');
         await page.screenshot({path:dir+'/'+lang+'-'+width+'-'+id+'.jpg',type:'jpeg',quality:78,animations:'disabled'});
         const summary=section.locator('summary');
         await summary.click();
         assert.ok(await section.locator('details p').first().isVisible());
         await summary.click();
         assert.deepEqual(filmRequests,[]);
       }
       await page.goto(origin+'/?lang='+lang,{waitUntil:'load'});
       assert.equal(await page.locator('[data-day]').count(),7);
       assert.equal(await page.locator('#faq-preview [data-faq]').count(),4);
       assert.equal(await page.locator('#faq-preview a[href="/faq?lang='+lang+'"]').count(),1);
       assert.equal(await page.locator('.start-teaser a[href="/start?lang='+lang+'"]').count(),1);
       assert.ok(geometry.ctaBottom<= (width<700?844:1000),lang+' '+width+' first CTA below fold');
       await Promise.all([page.waitForURL(origin+'/?lang='+lang+'#tools',{timeout:10000}),page.locator('.hero-buttons a[href="#tools"]').click()]);
       await Promise.all([page.waitForURL(origin+'/features?lang='+lang+'#journal',{timeout:10000}),page.locator('[data-feature="journal"] a.more').click()]);
       assert.equal(await page.locator('#journal').count(),1);
       await page.goto(origin+'/?lang='+lang,{waitUntil:'load'});
       await page.locator('#tour-preview a[href="/tour?lang='+lang+'"]').click();
       assert.ok(page.url().endsWith('/tour?lang='+lang));
       assert.equal(await page.locator('[data-demo]').count(),4);
       await page.goto(origin+'/?lang='+lang,{waitUntil:'load'});
       if(['en','he'].includes(lang)&&[390,1440].includes(width)){
         await page.screenshot({path:dir+'/'+lang+'-'+width+'-hero.jpg',type:'jpeg',quality:68,animations:'disabled'});
         await page.locator('#tools').scrollIntoViewIfNeeded();
         await page.screenshot({path:dir+'/'+lang+'-'+width+'-tools.jpg',type:'jpeg',quality:68,animations:'disabled'});
       }
     } else if(path==='/features'){
       assert.equal(await page.locator('.detail-index a').count(),10);
       await page.locator('.detail-index a[href="#analytics"]').click();
       assert.ok(page.url().endsWith('#analytics'));
       assert.equal(await page.locator('#analytics').count(),1);
       if(['en','he'].includes(lang)&&[390,1440].includes(width)){
         await page.goto(origin+'/features?lang='+lang,{waitUntil:'load'});
         await page.screenshot({path:dir+'/'+lang+'-'+width+'-features.jpg',type:'jpeg',quality:68,animations:'disabled'});
       }
     }
     if(path==='/tour'){
       assert.equal(await page.locator('[data-demo]').count(),4);
       assert.equal(await page.locator('[data-demo-step]').count(),15);
       assert.equal(await page.locator('.tour-screen-grid img').count(),4);
       assert.equal(await page.locator('form,input,textarea,script').count(),0);
       for (const img of await page.locator('.tour-screen-grid img').all()){
         await img.scrollIntoViewIfNeeded();
         await img.evaluate(e=>e.decode());
         assert.ok(await img.evaluate(e=>e.naturalWidth===390&&e.naturalHeight===844));
       }
       const storageBefore=await page.evaluate(()=>({local:Object.entries(localStorage),session:Object.entries(sessionStorage),cookies:document.cookie}));
       const toggle=async id=>{
         const d=page.locator('[data-demo-step="'+id+'"]');
         await d.locator('summary').focus();
         await page.keyboard.press('Enter');
         assert.equal(await d.getAttribute('open'),'');
         assert.ok(await d.locator('.demo-content').isVisible());
         return d;
       };
       for(const id of ['event','thought','perspective','week','fortnight','notice','breathing','return','day-1','day-2','day-3','day-4','day-5','day-6','day-7']){
         await toggle(id);
       }
       assert.equal(await page.locator('[data-demo-step="week"]').getAttribute('open'),null);
       assert.equal(await page.locator('[data-demo-step="fortnight"] tbody tr').count(),14);
       assert.equal(await page.locator('[data-demo-step="week"] tbody tr').count(),7);
       assert.equal(await page.locator('[data-demo-step="day-7"]').getAttribute('open'),'');
       const bad=await page.evaluate(()=>[...document.querySelectorAll('main h1, main h2, main h3, main p, main article, main li, main figure, main summary, main table')].filter(e=>e.getBoundingClientRect().width>0&&e.getBoundingClientRect().height>0).filter(e=>e.getBoundingClientRect().left < -2||e.getBoundingClientRect().right>innerWidth+2||e.scrollWidth>e.clientWidth+3).map(e=>({tag:e.tagName,text:e.textContent.slice(0,40)})));
       assert.deepEqual(bad,[],lang+' '+width+' tour open content overflow');
       assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
       assert.deepEqual(await page.evaluate(()=>({local:Object.entries(localStorage),session:Object.entries(sessionStorage),cookies:document.cookie})),storageBefore);
       if(['en','he'].includes(lang)&&[390,1440].includes(width)){
         await page.goto(origin+'/tour?lang='+lang,{waitUntil:'load'});
         await page.screenshot({path:dir+'/'+lang+'-'+width+'-tour.jpg',type:'jpeg',quality:68,animations:'disabled'});
         await page.locator('#screens').scrollIntoViewIfNeeded();
         await page.screenshot({path:dir+'/'+lang+'-'+width+'-screens.jpg',type:'jpeg',quality:68,animations:'disabled'});
         await toggle('week');
         await page.locator('#mood-demo').scrollIntoViewIfNeeded();
         await page.screenshot({path:dir+'/'+lang+'-'+width+'-demo.jpg',type:'jpeg',quality:68,animations:'disabled'});
       }
     }
     if(path==='/knowledge'){
       assert.equal(await page.locator('[data-article]').count(),8);
       const cards=page.locator('.knowledge-topic .knowledge-card');
       const readingLang=lang;
       const url=await cards.first().locator('a.article-read').first().getAttribute('href');
       assert.ok(url.endsWith('?lang='+readingLang));
       await cards.first().locator('a.article-read').first().click();
       assert.ok(page.url().endsWith(url));
       assert.equal(await page.locator('[data-knowledge-article]').count(),1);
       assert.equal(await page.locator('html').getAttribute('lang'),readingLang);
       assert.equal(await page.locator('.locale-menu a').count(),7);
       await page.locator('.article-header a[href="/knowledge?lang='+readingLang+'"]').click();
       assert.ok(page.url().endsWith('/knowledge?lang='+readingLang));
       if(['en','he'].includes(lang)&&[390,1440].includes(width)){
         await page.goto(origin+'/knowledge?lang='+lang,{waitUntil:'load'});
         await page.screenshot({path:dir+'/'+lang+'-'+width+'-knowledge.jpg',type:'jpeg',quality:68,animations:'disabled'});
         await page.locator('.knowledge-topic').first().scrollIntoViewIfNeeded();
         await page.screenshot({path:dir+'/'+lang+'-'+width+'-article-cards.jpg',type:'jpeg',quality:68,animations:'disabled'});
       }
     }
     if(path==='/faq'){
       assert.equal(await page.locator('[data-faq]').count(),15);
       assert.equal(await page.locator('form,input,textarea,script').count(),0);
       const storageBefore=await page.evaluate(()=>({local:Object.entries(localStorage),session:Object.entries(sessionStorage),cookies:document.cookie}));
       for(const item of await page.locator('[data-faq]').all()){
         const summary=item.locator('summary');
         assert.equal(await item.getAttribute('open'),null);
         await summary.press('Enter');
         assert.equal(await item.getAttribute('open'),'');
         assert.ok(await item.locator('.faq-answer').isVisible());
         const box=await item.boundingBox();
         assert.ok(box&&box.x>=-1&&box.x+box.width<=width+1,lang+' '+width+' FAQ overflow');
         assert.ok(await item.locator('.faq-answer').evaluate(e=>e.scrollWidth<=e.clientWidth+3));
         await summary.press('Enter');
         assert.equal(await item.getAttribute('open'),null);
       }
       assert.deepEqual(await page.evaluate(()=>({local:Object.entries(localStorage),session:Object.entries(sessionStorage),cookies:document.cookie})),storageBefore);
       await page.locator('[data-faq="delete"] summary').press('Enter');
       if(['en','he'].includes(lang)&&[390,1440].includes(width)){
         await page.goto(origin+'/faq?lang='+lang,{waitUntil:'load'});
         await page.screenshot({path:dir+'/'+lang+'-'+width+'-faq.jpg',type:'jpeg',quality:68,animations:'disabled'});
         await page.locator('[data-faq="delete"] summary').press('Enter');
         await page.locator('[data-faq="delete"]').scrollIntoViewIfNeeded();
         await page.screenshot({path:dir+'/'+lang+'-'+width+'-faq-privacy.jpg',type:'jpeg',quality:68,animations:'disabled'});
       }
       const destination=origin+'/account-deletion?lang='+lang;
       await Promise.all([page.waitForURL(u=>u.href===destination,{timeout:10000}),page.locator('[data-faq="delete"] a[href="/account-deletion?lang='+lang+'"]').click()]);
       assert.equal(await page.locator('html').getAttribute('lang'),lang);
       await page.goto(origin+'/faq?lang='+lang,{waitUntil:'load'});
       await Promise.all([page.waitForURL(origin+'/start?lang='+lang,{timeout:10000}),page.locator('.start-teaser a[href="/start?lang='+lang+'"]').click()]);
       assert.equal(await page.locator('[data-start]').count(),3);
     }
     if(path==='/app'){
       assert.equal(await page.locator('form,input,textarea,script,iframe,video,audio').count(),0);
       assert.equal(await page.locator('main .hero-buttons a').first().getAttribute('href'),'https://app.mindful-path.me/signin?lang='+lang);
       assert.equal(await page.locator('main a[href="/tour?lang='+lang+'"]').count(),1);
       assert.equal(await page.locator('main a[href="/pricing?lang='+lang+'"]').count(),1);
       if(['en','he'].includes(lang)&&[390,1440].includes(width)){
         await page.screenshot({path:dir+'/'+lang+'-'+width+'-app.jpg',type:'jpeg',quality:78,animations:'disabled'});
       }
     }
     if(path==='/start'){
       assert.equal(await page.locator('[data-start]').count(),3);
       assert.equal(await page.locator('form,input,textarea,script').count(),0);
       for(const id of ['new','existing']){
         assert.equal(await page.locator('[data-start="'+id+'"] a.btn').getAttribute('href'),'https://app.mindful-path.me/signin?lang='+lang);
       }
       if(['en','he'].includes(lang)&&[390,1440].includes(width)){
         await page.screenshot({path:dir+'/'+lang+'-'+width+'-start.jpg',type:'jpeg',quality:68,animations:'disabled'});
         await page.locator('#start-options').scrollIntoViewIfNeeded();
         await page.screenshot({path:dir+'/'+lang+'-'+width+'-start-choices.jpg',type:'jpeg',quality:68,animations:'disabled'});
       }
       await Promise.all([page.waitForURL(origin+'/tour?lang='+lang,{timeout:10000}),page.locator('[data-start="explore"] a[href="/tour?lang='+lang+'"]').click()]);
       assert.equal(await page.locator('[data-demo]').count(),4);
     }
     results.push({lang,width,path,...geometry,bad:undefined,img:undefined});
   }
   await page.goto(origin+'/?lang='+lang,{waitUntil:'load'});
   const summary=page.locator('.locale summary');
   await summary.focus();
   await page.keyboard.press('Enter');
   assert.equal(await page.locator('.locale').getAttribute('open'),'');
   assert.equal(await page.locator('.locale-menu a').count(),7);
   const menuBounds=await page.locator('.locale-menu').boundingBox();
   assert.ok(menuBounds && menuBounds.x >= -1 && menuBounds.x + menuBounds.width <= width+1, lang+' '+width+' locale menu outside viewport '+JSON.stringify(menuBounds));
   const other=lang==='he'?'en':'he';
   await page.locator('.locale-menu a[lang="'+other+'"]').click();
   assert.equal(await page.locator('html').getAttribute('lang'),other);
   assert.deepEqual(external,[]);
   assert.deepEqual(nonReads,[]);
   assert.deepEqual(errors,[]);
   await ctx.close();
 }
 await writeFile(dir+'/results.json',JSON.stringify(results,null,2));
 console.log(JSON.stringify({cases:results.length,locales:locales.length,widths,mainWords:results.filter(x=>x.width===1440&&['he','en'].includes(x.lang)).map(x=>({lang:x.lang,path:x.path,mainWords:x.words,bodyWords:x.bodyWords})),maxHeight:Math.max(...results.map(x=>x.height)),external:0,nonReads:0}));
} finally {await browser.close();target.closeAllConnections();await new Promise(r=>target.close(r))}
