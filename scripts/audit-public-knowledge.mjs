import { PUBLIC_DISCOVERY_ORIGIN } from '../server/public-seo.mjs';
import { chromium } from 'playwright';
import { createAppServer } from '../server/index.mjs';
import { KNOWLEDGE_ARTICLES, getArticle, ARTICLE_LANGUAGES } from '../server/introduction/knowledge/catalog.mjs';
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
const server=await createAppServer({verifyAdmin:async()=>({status:401})});
server.prependListener('request',req=>{req.headers.host=new URL(PUBLIC_DISCOVERY_ORIGIN).hostname});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
const out=process.env.INTRO_AUDIT_OUTPUT_DIR || '/tmp/mp-knowledge-visual';
await mkdir(out,{recursive:true});
const results=[];

// Fragment navigation can complete after the input action resolves, particularly
// under CI load. Wait for the real destination, not a fixed sleep or a retry.
async function followLink(page, locator, destination, context, keyboard=false) {
 const expected=new URL(destination,origin).href;
 try {
  assert.equal(await locator.count(),1);
  await Promise.all([
   page.waitForURL(url=>url.href===expected,{waitUntil:'domcontentloaded',timeout:10000}),
   keyboard?locator.press('Enter'):locator.click()
  ]);
  assert.equal(page.url(),expected);
 }catch(error){
  throw new Error(context+' navigation failed: expected '+expected+', actual '+page.url(),{cause:error});
 }
}
try{
 for(const lang of ARTICLE_LANGUAGES) for(const width of [320,390,768,1440]){
  const context=await browser.newContext({viewport:{width,height:width<700?844:1000},deviceScaleFactor:1,javaScriptEnabled:false,reducedMotion:'reduce'});
  const external=[],nonReads=[],errors=[];
  await context.route('**/*',r=>{
   const req=r.request();
   if(!req.url().startsWith(origin+'/')){external.push(req.url());return r.abort();}
   if(!['GET','HEAD'].includes(req.method())){nonReads.push(req.method());return r.abort();}
   return r.continue();
  });
  const page=await context.newPage();
  page.on('pageerror',e=>errors.push(e.message));
  for(const item of KNOWLEDGE_ARTICLES){
   const path='/knowledge/'+item.slug,article=getArticle(path,lang);
   const response=await page.goto(origin+path+'?lang='+lang,{waitUntil:'load',timeout:20000});
   assert.equal(response.status(),200);
   assert.equal(await page.locator('h1').count(),1);
   assert.equal(await page.locator('h1').innerText(),article.title);
   assert.equal(await page.locator('html').getAttribute('lang'),lang);
   assert.equal(await page.locator('html').getAttribute('dir'),lang==='he'?'rtl':'ltr');
   assert.equal(await page.locator('.article-toc a').count(),7);
   const cover=page.locator('img.article-cover[itemprop="image"]');
   assert.equal(await cover.count(),1);
   await cover.evaluate(e=>e.decode());
   const coverSize=await cover.evaluate(e=>({width:e.naturalWidth,height:e.naturalHeight}));
   assert.deepEqual(coverSize,{width:1200,height:630});
   const coverBounds=await cover.boundingBox();
   assert.ok(coverBounds&&coverBounds.x>=-1&&coverBounds.x+coverBounds.width<=width+1,'Article image overflow');
   assert.equal(await page.locator('.article-breadcrumb [itemprop="itemListElement"]').count(),2);
   assert.equal(await page.locator('.article-sources li a').count(),article.sources.length);
   assert.equal(await page.locator('script,form,input,textarea').count(),0);
   const result=await page.evaluate(()=>{
     const visible=e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&getComputedStyle(e).visibility!=='hidden'};
     const bad=[...document.querySelectorAll('main h1,main h2,main h3,main p,main article,main aside,main nav,main li,header nav,header .actions')].filter(visible).filter(e=>e.getBoundingClientRect().left< -2||e.getBoundingClientRect().right>innerWidth+2||e.scrollWidth>e.clientWidth+3).map(e=>({tag:e.tagName,text:e.textContent.slice(0,65)}));
     return {overflow:document.documentElement.scrollWidth>innerWidth+1,bad,bodyHeight:document.documentElement.scrollHeight};
   });
   assert.equal(result.overflow,false,lang+' '+width+' '+item.slug+' document overflow');
   assert.deepEqual(result.bad,[],lang+' '+width+' '+item.slug+' content overflow');
   const storage=await page.evaluate(()=>({local:Object.entries(localStorage),session:Object.entries(sessionStorage),cookies:document.cookie}));
   const caseName=lang+' '+width+' '+item.slug;
   // Verify same-article language switching and actual translated content.
   const menu=page.locator('.locale summary');
   await menu.press('Enter');
   assert.equal(await page.locator('.locale').getAttribute('open'),'');
   assert.equal(await page.locator('.locale-menu a').count(),ARTICLE_LANGUAGES.length);
   const menuBounds=await page.locator('.locale-menu').boundingBox();
   assert.ok(menuBounds && menuBounds.x>=-1 && menuBounds.x+menuBounds.width<=width+1,caseName+' article language menu outside viewport');
   for(const code of ARTICLE_LANGUAGES){
     assert.equal(await page.locator('.locale-menu a[lang="'+code+'"]').getAttribute('href'),path+'?lang='+code);
   }
   const other=ARTICLE_LANGUAGES[(ARTICLE_LANGUAGES.indexOf(lang)+1)%ARTICLE_LANGUAGES.length];
   if(item.slug==='cbt-basics'){
     await followLink(page,page.locator('.locale-menu a[lang="'+other+'"]'),path+'?lang='+other,caseName);
     assert.equal(await page.locator('html').getAttribute('lang'),other);
     assert.equal(await page.locator('h1').innerText(),getArticle(path,other).title);
     await page.goto(origin+path+'?lang='+lang,{waitUntil:'load'});
   }else{
     await menu.press('Enter');
     assert.equal(await page.locator('.locale').getAttribute('open'),null);
   }
   const toc=page.locator('.article-toc a[href="#part-3"]');
   await followLink(page,toc,path+'?lang='+lang+'#part-3',caseName,true);
   assert.equal(await page.locator('#part-3').count(),1);
   await followLink(page,page.locator('.article-toc a[href="#article-sources"]'),path+'?lang='+lang+'#article-sources',caseName);
   assert.equal(await page.locator('#article-sources').count(),1);
   assert.deepEqual(await page.evaluate(()=>({local:Object.entries(localStorage),session:Object.entries(sessionStorage),cookies:document.cookie})),storage);
   for(const source of article.sources)assert.equal(await page.locator('.article-sources a[href="'+source.url+'"]').count(),1);
   if(item.slug==='cbt-basics'&&[390,1440].includes(width)){
     await page.goto(origin+path+'?lang='+lang,{waitUntil:'load'});
     await page.screenshot({path:out+'/'+lang+'-'+width+'-article.jpg',type:'jpeg',quality:70,animations:'disabled'});
     await page.locator('#article-example').scrollIntoViewIfNeeded();
     await page.screenshot({path:out+'/'+lang+'-'+width+'-article-example.jpg',type:'jpeg',quality:70,animations:'disabled'});
   }
   const featureUrl='/features?lang='+lang+'#'+item.feature;
   await followLink(page,page.locator('.article-tool a[href="'+featureUrl+'"]'),featureUrl,caseName);
   assert.equal(await page.locator('#'+item.feature).count(),1);
   if(item.demo){
     await page.goto(origin+path+'?lang='+lang,{waitUntil:'load'});
     const demoUrl='/tour?lang='+lang+'#'+item.demo;
     await followLink(page,page.locator('.article-tool a[href="'+demoUrl+'"]'),demoUrl,caseName);
     assert.equal(await page.locator('#'+item.demo).count(),1);
   }
   results.push({lang,width,path,...result,bad:undefined});
  }
  assert.deepEqual(external,[]);assert.deepEqual(nonReads,[]);assert.deepEqual(errors,[]);
  await context.close();
 }
 await writeFile(out+'/knowledge-article-results.json',JSON.stringify(results,null,2));
 console.log(JSON.stringify({cases:results.length,articles:KNOWLEDGE_ARTICLES.length,languages:ARTICLE_LANGUAGES,widths:[320,390,768,1440],external:0,nonReads:0}));
}finally{await browser.close();server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
