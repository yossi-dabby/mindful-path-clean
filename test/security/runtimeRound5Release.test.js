import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';
import { createAppServer } from '../../server/index.mjs';
import { loadPilot } from '../../server/hebrew-pilot.mjs';

describe('release cache behavior through the actual HTTP server',()=>{
  let dir,server,origin;
  beforeAll(async()=>{
    dir=await mkdtemp(join(tmpdir(),'mp-r5-release-'));
    await mkdir(join(dir,'assets'));
    await writeFile(join(dir,'qa-findings-2026-12-30.html'),'PRIVATE TEST REPORT');
    await writeFile(join(dir,'index.html'),'<html>synthetic-app</html>');
    await writeFile(join(dir,'assets','index-NEW12345.js'),'export const synthetic=true;');
    server=await createAppServer({distRoot:dir,pilot:await loadPilot(),verifyAdmin:async()=>({status:403})});
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    origin='http://127.0.0.1:'+server.address().port;
  });
  afterAll(async()=>{
    if(server){server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
    if(dir)await rm(dir,{recursive:true,force:true});
  });
  it('keeps internal QA documents out of releases and denies stale copies before SPA fallback',async()=>{
    const { isQaReport } = await import('../../server/qa-reports.mjs');
    const { readdirSync } = await import('node:fs');
    expect(readdirSync('public', { recursive: true }).filter(isQaReport)).toEqual([]);
    for (const path of ['/qa-findings-2026-12-30.html','/qa-findings-2026-12-30',
      '/qa-report.html?v=1','/docs/QA_REPORT.htm','/qa-findings-2026-12-30.html?lang=he']) {
      const response=await fetch(origin+path);
      expect(response.status).toBe(404);
      expect(response.headers.get('cache-control')).toBe('no-store');
      expect(await response.text()).toBe('');
    }
  });
  it('requires revalidation for the app shell and deep routes',async()=>{
    for(const path of ['/','/Journal','/Settings']){
      const response=await fetch(origin+path);
      expect(response.status).toBe(200);
      expect(response.headers.get('cache-control')).toContain('no-cache');
    }
  });
  it('returns a 404 for an outdated missing bundle rather than a success HTML app shell',async()=>{
    const response=await fetch(origin+'/assets/index-OLD12345.js');
    expect(response.status).toBe(404);
    expect(await response.text()).not.toContain('synthetic-app');
  });
  it('still serves an existing JavaScript asset and security headers',async()=>{
    const response=await fetch(origin+'/assets/index-NEW12345.js');
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toMatch(/javascript/);
    expect(response.headers.get('x-content-type-options')).toBe('nosniff');
    expect(await response.text()).toContain('synthetic=true');
  });
});

describe('early startup diagnostics',()=>{
  const scripts=[...readFileSync('index.html','utf8').matchAll(/<script>([\s\S]*?)<\/script>/g)].map(match=>match[1]);
  function setup(){
    const windowHandlers={},documentHandlers={};
    const nodes=Object.fromEntries(['h1','[data-startup-message]','[data-startup-detail]','button'].map(key=>[key,{textContent:'',addEventListener:vi.fn()}]));
    const root={innerHTML:'',querySelector:key=>nodes[key]};
    const document={documentElement:{lang:'en',dir:'ltr',classList:{add:vi.fn()}},querySelector:()=>null,getElementById:()=>root,readyState:'complete',addEventListener:(name,fn)=>documentHandlers[name]=fn};
    const window={addEventListener:(name,fn)=>windowHandlers[name]=fn,clearTimeout:vi.fn(),setTimeout:vi.fn(),location:{reload:vi.fn()}};
    const console={error:vi.fn()};
    return {window,document,windowHandlers,documentHandlers,nodes,root,console,context:{window,document,console,Date,localStorage:{getItem:()=>{throw Error('blocked storage')}}}};
  }
  it('does not fail before mount when local storage access is denied',()=>{
    const h=setup();expect(()=>runInNewContext(scripts[0],h.context)).not.toThrow();
    expect(h.document.documentElement.lang).toBe('en');
  });
  it('ignores optional media resource errors and never records private stack/message/URL data',()=>{
    const h=setup();runInNewContext(scripts[1],h.context);
    h.windowHandlers.error({target:{tagName:'IMG',nodeType:1,src:'https://example.test/private?token=SECRET'}});
    expect(h.window.__MINDFUL_PATH_DIAGNOSTICS__.errors).toHaveLength(0);
    h.windowHandlers.unhandledrejection({reason:new Error('SYNTHETIC_PRIVATE_SECRET')});
    expect(h.window.__MINDFUL_PATH_DIAGNOSTICS__.errors[0].kind).toBe('unhandled_rejection');
    expect(JSON.stringify(h.window.__MINDFUL_PATH_DIAGNOSTICS__)).not.toContain('SYNTHETIC_PRIVATE_SECRET');
    expect(JSON.stringify(h.console.error.mock.calls)).not.toContain('SYNTHETIC_PRIVATE_SECRET');
    for(let i=0;i<100;i++)h.windowHandlers.error({target:h.window,message:'private'});
    expect(h.window.__MINDFUL_PATH_DIAGNOSTICS__.errors).toHaveLength(20);
    h.window.__MINDFUL_PATH_MARK_MOUNTED__();
    h.windowHandlers.unhandledrejection({reason:'after mount'});
    expect(h.console.error).toHaveBeenCalledTimes(1);
  });
  it.each(['en','he','es','fr','de','it','pt'])('shows a nonempty translated reload fallback in %s',locale=>{
    const h=setup();h.document.documentElement.lang=locale;runInNewContext(scripts[1],h.context);
    h.windowHandlers.error({target:{tagName:'SCRIPT',type:'module',src:'private'}});
    expect(h.nodes.h1.textContent).toBeTruthy();expect(h.nodes.button.textContent).toBeTruthy();
    expect(h.nodes['[data-startup-detail]'].textContent).toBe('Diagnostic code: resource_error');
    if(locale!=='en')expect(h.nodes.button.textContent).not.toBe('Reload');
  });
});
