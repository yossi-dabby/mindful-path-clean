import { test, expect } from '@playwright/test';
import { mockApi } from '../helpers/ui';

// Repeat real SPA navigation with synthetic records. No live backend or paid
// API calls. This is a short Chromium stress run, not a native battery test.
test('final acceptance: repeated navigation with populated synthetic records',async({page})=>{
  test.setTimeout(105000);
  const allowed=new URL(String(process.env.PLAYWRIGHT_TEST_BASE_URL||'http://127.0.0.1:5173')).origin;
  // Explicitly intercept only off-origin requests; local mocks retain priority.
  await page.route(url => (url.protocol === 'http:' || url.protocol === 'https:') && url.origin !== allowed, route => route.abort());
  await mockApi(page);
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.name));
  const date='2026-12-03';
  const db:Record<string,any[]>={
    Goal:Array.from({length:80},(_,i)=>({id:'synthetic-goal-'+i,created_by:'test@example.com',title:'Synthetic goal '+i,category:'behavioral',status:'active',progress:i%100,target_date:'2027-01-01',created_date:date+'T10:00:00Z'})),
    ThoughtJournal:Array.from({length:100},(_,i)=>({id:'synthetic-journal-'+i,created_by:'test@example.com',situation:'Synthetic entry '+i,automatic_thoughts:'Synthetic text only',entry_type:'thought_record',emotion_intensity:5,outcome_emotion_intensity:3,created_date:date+'T10:00:00Z'})),
    MoodEntry:Array.from({length:120},(_,i)=>({id:'synthetic-mood-'+i,created_by:'test@example.com',date:new Date(Date.parse(date+'T12:00:00Z')-Math.floor(i/4)*86400000).toISOString().slice(0,10),mood:'good',energy_level:'moderate',created_date:date+'T10:00:00Z'})),
    DailyFlow:[],
  };
  let reads=0;
  await page.route(/\/api\/apps\/[^/]+\/entities\/(Goal|ThoughtJournal|MoodEntry|DailyFlow)(?:[/?]|$)/,route=>{
    if(route.request().method()!=='GET')return route.fulfill({status:405,json:{}});
    const u=new URL(route.request().url()),type=u.pathname.split('/entities/')[1].split('/')[0];
    reads++;
    const q=JSON.parse(u.searchParams.get('q')||'{}');
    const rows=db[type].filter(row=>Object.entries(q).every(([k,v])=>typeof v==='object'&&v!==null||row[k]===v));
    return route.fulfill({json:rows.slice(Number(u.searchParams.get('skip')||0),Number(u.searchParams.get('skip')||0)+Number(u.searchParams.get('limit')||1000))});
  });
  await page.addInitScript(()=>{localStorage.setItem('language','en');(window as any).__TEST_APP_ID__='test-app-id';(window as any).__DISABLE_ANALYTICS__=true;});
  await page.clock.install({time:new Date('2026-12-03T12:00:00Z')});
  await page.goto('/Home');
  await expect(page.getByTestId('daily-path')).toBeVisible({timeout:20000});
  const cdp=await page.context().newCDPSession(page);
  await cdp.send('Performance.enable');
  async function metrics(){
    await cdp.send('HeapProfiler.collectGarbage');
    const m=await cdp.send('Performance.getMetrics');
    const pick=(n:string)=>m.metrics.find(v=>v.name===n)?.value??0;
    return {heap:pick('JSHeapUsedSize'),nodes:pick('Nodes'),documents:pick('Documents'),listeners:pick('JSEventListeners')};
  }
  const routes=[['/Goals','goals-page'],['/Journal','journal-page'],['/Progress','progress-page'],['/Settings','settings-hero'],['/Chat','chat-root'],['/Home','daily-path']];
  const times:number[]=[];
  async function cycle(){
    for(const [path,id] of routes){
      const start=performance.now();
      await page.evaluate(path=>{history.pushState({},'',path);window.dispatchEvent(new PopStateEvent('popstate'));},path);
      await expect(page.getByTestId(id)).toBeVisible({timeout:15000});
      times.push(performance.now()-start);
    }
  }
  // Warm lazy chunks and query caches before comparing heap measurements.
  await cycle();await cycle();
  const before=await metrics();
  for(let i=0;i<6;i++)await cycle();
  await page.clock.fastForward(30*60*1000);
  await expect(page.getByTestId('daily-path')).toBeVisible();
  const after=await metrics();
  const measured=times.slice(12).sort((a,b)=>a-b);
  console.log('FINAL_STRESS_METRICS '+JSON.stringify({records:300,visits:times.length,postWarmVisits:measured.length,medianMs:Math.round(measured[Math.floor(measured.length/2)]),p95Ms:Math.round(measured[Math.ceil(measured.length*0.95)-1]),before,after,reads,errors,simulatedMinutes:30}));
  expect(errors).toEqual([]);
  expect(measured.length).toBe(36);
  // Catch very large unbounded retention, not a proof that no small leak exists.
  expect(after.heap).toBeLessThan(before.heap+64*1024*1024);
  expect(after.nodes).toBeLessThan(before.nodes+15000);
  await cdp.detach();
});
