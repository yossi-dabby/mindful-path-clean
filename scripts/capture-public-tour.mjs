// Capture the actual compiled application with entirely local synthetic API responses.
import { chromium } from 'playwright';
import { createAppServer } from '../server/index.mjs';
import { mkdir, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
const output=process.env.TOUR_CAPTURE_DIR || '/tmp/mp-tour-captures';
await mkdir(output,{recursive:true});
const server=await createAppServer({verifyAdmin:async()=>({status:401})});
await new Promise(resolve=>server.listen(5196,'127.0.0.1',resolve));
const origin='http://127.0.0.1:5196';
const browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
const report=[];
try {
 for (const lang of ['en','he']) {
  const he=lang==='he';
  const day=new Date().toISOString().slice(0,10);
  const user={id:'tour-fixture',email:'tour-fixture@example.invalid',full_name:he?'משתמש לדוגמה':'Sample user',role:'user',onboarding_completed:true,preferences:{language:lang},mp_adult_policy:'2026-11-11',mp_account_deletion_pending:false};
  const rows={
   ThoughtJournal:[{id:'tour-journal',entry_type:'cbt_standard',situation:he?'קיבלתי משוב על משימה.':'I received feedback on a task.',automatic_thoughts:he?'אולי לא עשיתי עבודה טובה.':'Maybe I did not do a good job.',emotions:['anxious'],emotion_intensity:5,cognitive_distortions:['all_or_nothing'],balanced_thought:he?'אפשר ללמוד מהמשוב ולהכיר גם במה שהצליח.':'I can learn from feedback and notice what went well.',created_by:user.email,created_date:day+'T12:00:00Z',tags:[]}],
   MoodEntry:Array.from({length:7},(_,i)=>({id:'tour-mood-'+i,created_by:user.email,date:new Date(Date.now()-i*86400000).toISOString().slice(0,10),mood:['okay','good','okay','good','excellent','low','good'][i],intensity:[5,6,4,7,6,3,5][i],energy_level:['moderate','high','low','moderate','high','moderate','low'][i],stress_level:[4,3,5,3,2,6,4][i],sleep_quality:'good',emotions:['calm'],activities:[]})),
   Goal:[{id:'tour-goal',created_by:user.email,title:he?'כמה דקות של התבוננות':'A few minutes of reflection',description:he?'לבחור זמן קצר בשגרה':'Choose a short moment in the day',status:'active',category:'behavioral',progress:35,created_date:day+'T12:00:00Z'}],
   StarterPath:[],
   ConsentRecord:[{id:'tour-consent',document:'ai_chat_terms_and_privacy',version:'2026-11-09',created_by:user.email}]
  };
  const ctx=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true,locale:he?'he-IL':'en-US',colorScheme:'light',reducedMotion:'reduce'});
  await ctx.addInitScript(lang=>{localStorage.setItem('language',lang);localStorage.setItem('i18nextLng',lang);localStorage.setItem('theme','light');window.__TEST_APP_ID__='test-app-id';window.__DISABLE_ANALYTICS__=true;},lang);
  const mocked=[],blocked=[],errors=[];
  await ctx.route('**/*',async route=>{
    const req=route.request(),url=new URL(req.url()),path=url.pathname,method=req.method();
    if(path.startsWith('/api/')){
      mocked.push({path:path.replace(/\/apps\/[^/]+\//,'/apps/test-app-id/'),method});
      if(path.includes('/entities/User/me')||path.endsWith('/auth/me')||path.endsWith('/auth/session'))return route.fulfill({json:user});
      if(path.includes('/functions/accountAccess'))return route.fulfill({json:{schema_version:1,user_id:user.id,policy_version:'2026-11-11',adult_status:'confirmed',eligible:true,forms_review_allowed:false}});
      if(path.includes('/public-settings/'))return route.fulfill({json:{id:'tour-settings',flags:{}}});
      if(path.includes('/analytics/')||path.includes('/app-logs/'))return route.fulfill({status:204,body:''});
      const entity=path.match(/\/entities\/([^/]+)/)?.[1];
      if(entity && method==='GET')return route.fulfill({json:rows[entity]||[]});
      if(path.includes('/agents/')&&method==='GET')return route.fulfill({json:[]});
      return route.fulfill({json:{success:true}});
    }
    if(url.origin!==origin||!['GET','HEAD'].includes(method)){blocked.push(url.origin);return route.abort()}
    return route.continue();
  });
  const page=await ctx.newPage();
  page.on('pageerror',e=>errors.push(e.message));
  for(const [id,path,marker] of [['home','/Home','[data-testid="open-daily-records"]'],['journal','/Journal','[data-testid="journal-page"]'],['mood','/MoodTracker','[data-testid="mood-tracker"]'],['path','/MyPath','a[href="/StarterPath"]']]){
    errors.length=0;
    await page.goto(origin+path,{waitUntil:'domcontentloaded',timeout:20000});
    await page.locator(marker).first().waitFor({state:'visible',timeout:20000});
    await page.waitForTimeout(650);
    assert.equal(new URL(page.url()).pathname,path);
    assert.equal(await page.locator('html').getAttribute('lang'),lang);
    const text=await page.locator('body').innerText();
    assert.ok(!/could not start|couldn.t load the app|לא הצלחנו להפעיל|sign in to continue/i.test(text));
    assert.ok(!text.includes('@example.invalid'));
    assert.deepEqual(errors,[]);
    if(id==='journal')assert.ok(text.includes(rows.ThoughtJournal[0].situation),'missing fixture journal');
    await page.screenshot({path:output+'/'+lang+'-'+id+'.jpg',type:'jpeg',quality:74,animations:'disabled',timeout:15000});
    report.push({lang,id,path,width:390,height:844,errors:[...errors],text:text.slice(0,1200)});
  }
  await ctx.close();
 }
 await writeFile(output+'/capture-report.json',JSON.stringify(report,null,2));
 console.log(JSON.stringify(report));
} finally {await browser.close();server.closeAllConnections();await new Promise(r=>server.close(r))}
