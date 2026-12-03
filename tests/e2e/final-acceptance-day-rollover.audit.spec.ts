import { test, expect } from '@playwright/test';
import { mockApi } from '../helpers/ui';

const sampleDay='2026-12-03';
for(const scenario of [
  {zone:'Asia/Jerusalem',before:'2026-12-03T21:58:00Z'},
  {zone:'America/Los_Angeles',before:'2026-12-04T07:58:00Z'},
]) test.describe(scenario.zone,()=>{
  test.use({timezoneId:scenario.zone});
  test('open Home refreshes daily data at local midnight without reloading',async({page})=>{
    test.setTimeout(60000);
    await mockApi(page);
    const reads:Record<string,string[]>={MoodEntry:[],DailyFlow:[]};
    await page.route(/\/api\/apps\/[^/]+\/entities\/(MoodEntry|DailyFlow)(?:[/?]|$)/,async route=>{
      const url=new URL(route.request().url());
      const entity=url.pathname.split('/entities/')[1];
      const query=JSON.parse(url.searchParams.get('q')||'{}');
      if(route.request().method()!=='GET')return route.fulfill({status:405,json:{}});
      if(query.date)reads[entity].push(query.date);
      const rows=query.date===sampleDay?[entity==='MoodEntry'?{id:'m',date:sampleDay,mood:'good',created_by:'test@example.com'}:{id:'f',date:sampleDay,check_in_completed:true,exercise_completed:false,created_by:'test@example.com'}]:[];
      return route.fulfill({json:rows});
    });
    await page.addInitScript(()=>{localStorage.setItem('language','en');(window as any).__TEST_APP_ID__='test-app-id';(window as any).__DISABLE_ANALYTICS__=true;});
    await page.clock.install({time:new Date(scenario.before)});
    await page.goto('/Home');
    await expect(page.getByTestId('daily-path-checkin').locator('.lucide-check')).toBeVisible({timeout:20000});
    expect(reads.MoodEntry).toContain(sampleDay);expect(reads.DailyFlow).toContain(sampleDay);
    await page.evaluate(()=>{(window as any).__midnightMarker='same-document'});
    await page.clock.fastForward(130000);
    await expect.poll(()=>reads.MoodEntry.includes('2026-12-04'),{timeout:12000}).toBe(true);
    await expect.poll(()=>reads.DailyFlow.includes('2026-12-04'),{timeout:12000}).toBe(true);
    await expect(page.getByTestId('daily-path-checkin').locator('.lucide-check')).toHaveCount(0);
    expect(await page.evaluate(()=>(window as any).__midnightMarker)).toBe('same-document');
  });
});
