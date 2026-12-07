import { chromium } from 'playwright';
import { createAppServer } from '../server/index.mjs';
import { DISCOVERY_PATHS, discoveryLanguages, PUBLIC_DISCOVERY_ORIGIN } from '../server/public-seo.mjs';
import { createRequire } from 'node:module';
import { mkdir, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
const require=createRequire(import.meta.url);
const axePath=process.env.AXE_CORE_PATH || require.resolve('axe-core/axe.min.js');
const output=process.env.INTRO_AUDIT_OUTPUT_DIR || '/tmp/mp-5c-accessibility';
await mkdir(output,{recursive:true});
const server=await createAppServer({verifyAdmin:async()=>({status:401})});
server.prependListener('request',req=>{req.headers.host=new URL(PUBLIC_DISCOVERY_ORIGIN).hostname});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
const tags=['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa','best-practice'];
const auditPaths=process.env.A11Y_PATHS?process.env.A11Y_PATHS.split(','):DISCOVERY_PATHS;
const cases=auditPaths.flatMap(path=>discoveryLanguages(path).filter(lang=>!process.env.A11Y_SAMPLE||['en','he'].includes(lang)).map(lang=>({path,lang,width:1440})));
if(!process.env.A11Y_SAMPLE)cases.push(...DISCOVERY_PATHS.map(path=>({path,lang:'he',width:320})));
else if(!process.env.A11Y_PATHS)cases.push(...['/','/tour','/faq','/start','/privacy','/knowledge/cbt-basics'].map(path=>({path,lang:'he',width:320})));
const results=[];
async function worker(){
 const context=await browser.newContext({viewport:{width:1440,height:1000},bypassCSP:true,reducedMotion:'reduce'});
 const external=[],writes=[];
 await context.route('**/*',r=>{const req=r.request();if(!req.url().startsWith(origin+'/')){external.push(req.url());return r.abort()}if(!['GET','HEAD'].includes(req.method())){writes.push(req.method());return r.abort()}return r.continue()});
 const page=await context.newPage();
 while(cases.length){
  const c=cases.shift();
  await page.setViewportSize({width:c.width,height:c.width===320?844:1000});
  const res=await page.goto(origin+c.path+'?lang='+c.lang,{waitUntil:'load',timeout:20000});
  assert.equal(res.status(),200);
  await page.addScriptTag({path:axePath});
  // Expand native disclosures only in this local audit so hidden content is also evaluated.
  // Remove exclusive grouping in the test DOM, never in the shipped markup.
  await page.evaluate(()=>{for(const d of document.querySelectorAll('main details')){d.removeAttribute('name');d.open=true;}});
  const result=await page.evaluate(async tags=>{
    const r=await window.axe.run(document,{runOnly:{type:'tag',values:tags},resultTypes:['violations','incomplete','passes']});
    return {violations:r.violations.map(v=>({id:v.id,impact:v.impact,tags:v.tags,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary,html:n.html.slice(0,250)}))})),incomplete:r.incomplete.map(v=>({id:v.id,count:v.nodes.length,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary,html:n.html.slice(0,200),checks:[...n.any,...n.all,...n.none].map(ch=>({id:ch.id,message:ch.message,data:ch.data}))}))})),passed:r.passes.length};
  },tags);
  // Evaluate the actual opened locale menu separately; underlying page content
  // intentionally covered by the user-opened menu is not a contrast failure.
  const menu=page.locator('.locale');
  if(await menu.count()){
    await menu.locator('summary').press('Enter');
    assert.equal(await menu.getAttribute('open'),'');
    const menuResult=await page.evaluate(async tags=>{
      const r=await window.axe.run(document.querySelector('.locale'),{runOnly:{type:'tag',values:tags}});
      return {violations:r.violations.map(v=>({id:v.id,impact:v.impact,tags:v.tags,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary,html:n.html.slice(0,250)}))})),incomplete:r.incomplete.map(v=>({id:v.id,count:v.nodes.length,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary,html:n.html.slice(0,200),checks:[...n.any,...n.all,...n.none].map(ch=>({id:ch.id,message:ch.message,data:ch.data}))}))})),passed:r.passes.length};
    },tags);
    result.violations.push(...menuResult.violations);
    result.incomplete.push(...menuResult.incomplete);
    const menuRect=await menu.locator('.locale-menu').boundingBox();
    assert.ok(menuRect&&menuRect.x>=-1&&menuRect.x+menuRect.width<=c.width+1,c.path+' '+c.lang+' locale menu width');
    await menu.locator('summary').press('Enter');
    assert.equal(await menu.getAttribute('open'),null);
  }
  // Axe cannot classify symbol-only text and single-digit SVG axis labels.
  // Measure these specific unresolved nodes against their actual solid backdrop.
  // Do not suppress other incomplete results; they remain explicit review items.
  const candidates=result.incomplete.flatMap(v=>v.nodes.map(n=>({rule:v.id,target:n.target,keys:n.checks.map(ch=>ch.data?.messageKey)})));
  const contrast=await page.evaluate(candidates=>{
    const rgba=value=>{
      const m=value.match(/^rgba?\(([^)]+)\)$/);
      if(!m)return null;
      const parts=m[1].split(/[ ,/]+/).map(Number);
      return [parts[0],parts[1],parts[2],parts[3]??1];
    };
    const combine=(fg,bg)=>fg.slice(0,3).map((v,i)=>v*fg[3]+bg[i]*(1-fg[3])).concat(1);
    const luminance=rgb=>rgb.slice(0,3).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;}).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0);
    return candidates.map(n=>{
      const e=n.target.length===1?document.querySelector(n.target[0]):null;
      const kind=e?.matches('.arrow[aria-hidden=true]')?'decorative-arrow':e?.matches('.tour-chart svg text')?'chart-axis':null;
      if(n.rule!=='color-contrast'||!kind||!n.keys.every(k=>['nonBmp','shortTextContent'].includes(k)))return {...n,review:true};
      const fg=rgba(kind==='chart-axis'?getComputedStyle(e).fill:getComputedStyle(e).color);
      let bg=[255,255,255,1],layers=[];
      for(let current=e;current;current=current.parentElement){
        const style=getComputedStyle(current),color=rgba(style.backgroundColor);
        if(style.backgroundImage!=='none')return {...n,kind,review:true};
        if(color&&color[3]>0){layers.push(color);if(color[3]===1)break;}
      }
      if(!fg||!layers.length)return {...n,kind,review:true};
      for(const layer of layers.reverse())bg=combine(layer,bg);
      const front=combine(fg,bg),l1=luminance(front),l2=luminance(bg);
      const ratio=(Math.max(l1,l2)+.05)/(Math.min(l1,l2)+.05);
      return {kind,target:n.target,ratio,pass:ratio>=(kind==='chart-axis'?4.5:3)};
    });
  },candidates);
  results.push({...c,...result,contrast});
 }
 assert.deepEqual(external,[]);assert.deepEqual(writes,[]);
 await context.close();
}
try{
 await Promise.all(Array.from({length:3},()=>worker()));
 const rules={};
 for(const r of results)for(const v of r.violations){
  const x=rules[v.id]??={cases:0,nodes:0,samples:[]};x.cases++;x.nodes+=v.nodes.length;
  if(x.samples.length<4)x.samples.push({path:r.path,lang:r.lang,width:r.width,nodes:v.nodes.slice(0,5)});
 }
 const incomplete={};for(const r of results)for(const v of r.incomplete)incomplete[v.id]=(incomplete[v.id]||0)+v.count;
 const reviews=results.flatMap(r=>r.contrast.map(v=>({...v,path:r.path,lang:r.lang,width:r.width})));
 const measured=reviews.filter(r=>typeof r.ratio==='number');
 const summary={cases:results.length,failed:results.filter(r=>r.violations.length).length,rules,incomplete,contrast:{measured:measured.length,minRatio:Math.min(...measured.map(v=>v.ratio)),failed:measured.filter(v=>!v.pass),unresolved:reviews.filter(v=>v.review)}};
 await writeFile(output+'/axe-results.json',JSON.stringify({summary,results},null,2));
 console.log(JSON.stringify(summary,null,2));
 if(!process.env.A11Y_REPORT_ONLY){
   assert.equal(summary.failed,0,'Accessibility violations detected');
   assert.deepEqual(summary.contrast.failed,[],'Insufficient contrast in supplementary measurements');
   assert.deepEqual(summary.contrast.unresolved,[],'New manual contrast review required');
 }
}finally{await browser.close();server.closeAllConnections();await new Promise(r=>server.close(r))}
