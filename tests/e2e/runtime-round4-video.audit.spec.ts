import { test, expect } from '@playwright/test';
import { mockApi } from '../helpers/ui';

test('video progress survives repeated and overlapping checkpoints in the real player', async ({ page }) => {
  test.setTimeout(90000);
  await mockApi(page);
  const rows: any[] = [];
  const writes: any[] = [];
  await page.route('**/entities/VideoProgress**', async route => {
    const method=route.request().method();
    if(method==='GET') return route.fulfill({json:rows});
    const data=route.request().postDataJSON();
    writes.push({method,data});
    if(method==='POST') {
      await new Promise(resolve=>setTimeout(resolve,300));
      const row={...data,id:'synthetic-progress',created_by:'test@example.com'};
      rows.push(row); return route.fulfill({json:row});
    }
    Object.assign(rows[0],data);return route.fulfill({json:rows[0]});
  });
  await page.route('**/synthetic-video.webm', route=>route.fulfill({status:200,contentType:'video/webm',body:''}));
  await page.addInitScript(()=>{
    localStorage.setItem('language','en');
    (window as any).__TEST_APP_ID__='test-app-id';
    (window as any).__DISABLE_ANALYTICS__=true;
  });
  await page.goto('/VideoPlayer?videoId=synthetic-video&videoUrl=%2Fsynthetic-video.webm');
  const video=page.locator('video');
  await expect(video).toBeVisible({timeout:20000});
  // Simulated media clock events: not a physical codec or Firebase playback test.
  await video.evaluate((element:any)=>{
    Object.defineProperty(element,'duration',{value:100,configurable:true});
    for(const time of [5,25,60,100]){
      Object.defineProperty(element,'currentTime',{value:time,configurable:true});
      element.dispatchEvent(new Event('timeupdate'));
    }
    element.dispatchEvent(new Event('ended'));
  });
  await expect.poll(()=>rows[0]?.progress,{timeout:15000}).toBe(100);
  expect(rows).toHaveLength(1);
  expect(writes.filter(w=>w.method==='POST')).toHaveLength(1);
  expect(rows[0].completed).toBe(true);
  const beforeReplay=writes.length;
  await page.reload();
  await expect(video).toBeVisible({timeout:20000});
  const read=page.waitForResponse(r=>r.url().includes('/entities/VideoProgress')&&r.request().method()==='GET');
  await video.evaluate((element:any)=>{
    Object.defineProperty(element,'duration',{value:100,configurable:true});
    Object.defineProperty(element,'currentTime',{value:10,configurable:true});
    element.dispatchEvent(new Event('timeupdate'));
  });
  await read;
  await expect(page.getByText('✓ Completed',{exact:true})).toBeVisible({timeout:10000});
  expect(rows[0]).toMatchObject({progress:100,completed:true});
  expect(writes).toHaveLength(beforeReplay);
  const paused=await video.evaluate((element:any)=>{
    let calls=0; element.pause=()=>{calls++};
    window.dispatchEvent(new CustomEvent('mindfulpath:native-app-state',{detail:{isActive:false}}));
    return calls;
  });
  expect(paused).toBe(1);
});
