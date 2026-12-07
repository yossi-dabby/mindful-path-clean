import { chromium } from 'playwright';
import { createAppServer } from '../server/index.mjs';
import { DISCOVERY_PATHS, discoveryLanguages, PUBLIC_DISCOVERY_ORIGIN } from '../server/public-seo.mjs';
import { mkdir, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
const output=process.env.INTRO_AUDIT_OUTPUT_DIR||'/tmp/mp-5c-accessibility';
await mkdir(output,{recursive:true});
const server=await createAppServer({verifyAdmin:async()=>({status:401})});
server.prependListener('request',req=>{req.headers.host=new URL(PUBLIC_DISCOVERY_ORIGIN).hostname});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
const failures=[],results=[];
function fail(c,issue,details){failures.push({...c,issue,details});}
const all=DISCOVERY_PATHS.flatMap(path=>discoveryLanguages(path).map(lang=>({path,lang})));
const cases=process.env.A11Y_SAMPLE?all.filter(c=>['en','he'].includes(c.lang)&&['/','/features','/tour','/knowledge','/knowledge/cbt-basics','/faq','/start','/privacy','/pricing'].includes(c.path)):all;
async function worker(){
 const ctx=await browser.newContext({viewport:{width:320,height:844},bypassCSP:true,reducedMotion:'reduce'});
 const external=[],writes=[];
 await ctx.route('**/*',r=>{const req=r.request();if(!req.url().startsWith(origin+'/')){external.push(req.url());return r.abort()}if(!['GET','HEAD'].includes(req.method())){writes.push(req.method());return r.abort()}return r.continue()});
 const page=await ctx.newPage();
 while(cases.length){
  const c=cases.shift(),url=origin+c.path+'?lang='+c.lang;
  await page.setViewportSize({width:320,height:844});
  await page.goto(url,{waitUntil:'load'});
  const before=await page.evaluate(()=>{
    const visible=e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&getComputedStyle(e).visibility!=='hidden'&&getComputedStyle(e).display!=='none'};
    return {main:document.querySelectorAll('main').length,h1:document.querySelectorAll('h1').length,lang:document.documentElement.lang,dir:document.documentElement.dir,nav:[...document.querySelectorAll('nav')].map(e=>e.getAttribute('aria-label')),overflow:document.documentElement.scrollWidth>innerWidth+1,links:[...document.querySelectorAll('a[href]')].map(a=>({href:a.getAttribute('href'),text:a.getAttribute('aria-label')||a.textContent.trim()})),headings:[...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].filter(visible).map(e=>({tag:e.tagName,text:e.textContent.trim()}))};
  });
  if(before.main!==1||before.h1!==1||before.lang!==c.lang||before.dir!==(c.lang==='he'?'rtl':'ltr'))fail(c,'document structure',before);
  if(before.overflow)fail(c,'320px document overflow',true);
  if(before.nav.some(n=>!n)||new Set(before.nav).size!==before.nav.length)fail(c,'navigation labels',before.nav);
  for(let i=1;i<before.headings.length;i++){
    if(Number(before.headings[i].tag[1])-Number(before.headings[i-1].tag[1])>1)fail(c,'heading order',before.headings.slice(i-1,i+1));
  }
  for(const l of before.links){
    if(!l.text)fail(c,'link lacks text',l.href);
    if(l.href.startsWith('#')&&!(await page.evaluate(id=>Boolean(document.getElementById(id)),l.href.slice(1))))fail(c,'missing local anchor',l.href);
    if(l.href.startsWith('/')&&!l.href.startsWith('//')){
      const dest=new URL(l.href,origin);
      if(!DISCOVERY_PATHS.includes(dest.pathname)||dest.searchParams.get('lang')!==c.lang&& !discoveryLanguages(dest.pathname).includes(dest.searchParams.get('lang')))fail(c,'invalid localized internal link',l.href);
    }
  }
  // Real keyboard activation of the skip link, not a direct focus() or synthetic click.
  await page.keyboard.press('Tab');
  const skip=await page.evaluate(()=>({href:document.activeElement?.getAttribute('href'),rect:document.activeElement?.getBoundingClientRect().toJSON()}));
  if(skip.href!=='#main'||skip.rect.y<0||skip.rect.bottom>844)fail(c,'skip link focus',skip);
  await Promise.all([page.waitForURL(url+'#main',{timeout:10000}),page.keyboard.press('Enter')]);
  if(await page.evaluate(()=>document.activeElement?.id)!=='main')fail(c,'skip link target not focused',await page.evaluate(()=>document.activeElement?.outerHTML.slice(0,150)));
  // Exercise all visible controls by Tab at desktop size. Closed disclosures are
  // exercised by the dedicated public-introduction tests.
  await page.setViewportSize({width:1440,height:1000});
  await page.goto(url,{waitUntil:'load'});
  const count=await page.evaluate(()=>[...document.querySelectorAll('a[href],summary')].filter(e=>e.getClientRects().length&&!e.closest('details:not([open]) .locale-menu')&&!(e.closest('details:not([open])')&&!e.matches('summary'))).length);
  let visited=0;
  for(let i=0;i<count;i++){
    await page.keyboard.press('Tab');
    const f=await page.evaluate(()=>{
      const e=document.activeElement,r=e?.getBoundingClientRect();
      if(!e||!r||e===document.body)return {body:true};
      const x=Math.max(0,Math.min(innerWidth-1,r.left+r.width/2));
      const ys=[r.top+2,r.top+r.height/2,r.bottom-2].filter(y=>y>=0&&y<innerHeight);
      const visible=ys.some(y=>{const n=document.elementFromPoint(x,y);return n&&(n===e||e.contains(n))});
      return {element:e.tagName,href:e.getAttribute('href'),text:e.textContent.trim().slice(0,90),visible,outline:getComputedStyle(e).outlineStyle,rect:r.toJSON()};
    });
    if(f.body){fail(c,'early keyboard cycle',i);break;}
    visited++;
    if(!f.visible)fail(c,'obscured keyboard focus',f);
    if(f.outline==='none')fail(c,'missing visible focus outline',f);
  }
  // Text-only enlargement: double each computed text size in the test DOM.
  // This is an additional stress test, not a substitute for native browser zoom.
  await page.setViewportSize({width:768,height:1000});
  await page.goto(url,{waitUntil:'load'});
  const enlarged=await page.evaluate(()=>{
    const elems=[...document.querySelectorAll('body,body *')].filter(e=>e instanceof HTMLElement);
    const fonts=elems.map(e=>[e,parseFloat(getComputedStyle(e).fontSize)]);
    for(const [e,size] of fonts)e.style.setProperty('font-size',(size*2)+'px','important');
    for(const d of document.querySelectorAll('main details')){d.removeAttribute('name');d.open=true;}
    const visible=e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&getComputedStyle(e).visibility!=='hidden'&&getComputedStyle(e).display!=='none'};
    const bad=[...document.querySelectorAll('main h1,main h2,main h3,main p,main li,main summary,main a,header a,header summary,footer a')].filter(visible).filter(e=>!e.closest('[aria-hidden=true]')&&e.getAttribute('href')!=='#main').filter(e=>{const r=e.getBoundingClientRect();return r.left<-2||r.right>innerWidth+2||e.scrollWidth>e.clientWidth+4||e.scrollHeight>e.clientHeight+4}).map(e=>({tag:e.tagName,class:e.className,text:e.textContent.trim().slice(0,70),w:e.clientWidth,sw:e.scrollWidth,h:e.clientHeight,sh:e.scrollHeight}));
    return {overflow:document.documentElement.scrollWidth>innerWidth+1,bad:bad.slice(0,15)};
  });
  if(enlarged.overflow||enlarged.bad.length)fail(c,'200% text stress',enlarged);
  // WCAG 1.4.12 spacing override, at the narrow viewport. This tests
  // content and controls under user spacing changes rather than changing copy.
  await page.setViewportSize({width:320,height:844});
  await page.goto(url,{waitUntil:'load'});
  const spaced=await page.evaluate(()=>{
    for(const e of document.querySelectorAll('body,body *'))if(e instanceof HTMLElement){
      e.style.setProperty('line-height','1.5','important');
      e.style.setProperty('letter-spacing','.12em','important');
      e.style.setProperty('word-spacing','.16em','important');
      if(e.matches('p'))e.style.setProperty('margin-block-end','2em','important');
    }
    for(const d of document.querySelectorAll('main details')){d.removeAttribute('name');d.open=true;}
    const bad=[...document.querySelectorAll('main h1,main h2,main h3,main p,main li,main summary,main a,header a,header summary,footer a')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&getComputedStyle(e).visibility!=='hidden'&&!e.closest('[aria-hidden=true]')&&e.getAttribute('href')!=='#main'}).filter(e=>{const r=e.getBoundingClientRect();return r.left<-2||r.right>innerWidth+2||e.scrollWidth>e.clientWidth+4||e.scrollHeight>e.clientHeight+4}).map(e=>({tag:e.tagName,class:e.className,text:e.textContent.trim().slice(0,70),w:e.clientWidth,sw:e.scrollWidth,h:e.clientHeight,sh:e.scrollHeight}));
    return {overflow:document.documentElement.scrollWidth>innerWidth+1,bad:bad.slice(0,15)};
  });
  if(spaced.overflow||spaced.bad.length)fail(c,'text spacing stress',spaced);
  results.push({...c,controls:visited,links:before.links.map(l=>l.href),ids:await page.locator('[id]').evaluateAll(es=>es.map(e=>e.id))});
 }
 assert.deepEqual(external,[]);assert.deepEqual(writes,[]);
 await ctx.close();
}
try{
 await Promise.all(Array.from({length:3},()=>worker()));
 const byUrl=new Map(results.map(c=>[c.path+'?lang='+c.lang,c]));
 let localLinks=0;
 for(const c of results)for(const href of c.links){
   const dest=new URL(href,PUBLIC_DISCOVERY_ORIGIN+c.path+'?lang='+c.lang);
   if(dest.origin!==PUBLIC_DISCOVERY_ORIGIN)continue;
   const target=byUrl.get(dest.pathname+dest.search);
   if(!target){if(!process.env.A11Y_SAMPLE)fail(c,'missing public link destination',href);continue;}
   localLinks++;
   if(dest.hash&&!target.ids.includes(decodeURIComponent(dest.hash.slice(1))))fail(c,'missing linked fragment',href);
 }
 const summary={cases:results.length,controls:results.reduce((n,r)=>n+r.controls,0),localLinks,failures:failures.length,byIssue:Object.fromEntries([...new Set(failures.map(f=>f.issue))].map(i=>[i,failures.filter(f=>f.issue===i).length]))};
 await writeFile(output+'/keyboard-reflow-results.json',JSON.stringify({summary,results,failures},null,2));
 console.log(JSON.stringify(summary));
 console.log(JSON.stringify(failures.slice(0,14),null,2));
 if(!process.env.A11Y_REPORT_ONLY)assert.equal(failures.length,0,'Keyboard/reflow checks failed');
}finally{await browser.close();server.closeAllConnections();await new Promise(r=>server.close(r))}
