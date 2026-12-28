// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import CreemTestRenewal from '../../src/components/subscription/CreemTestRenewal.jsx';
import { creemTestCall } from '../../src/components/subscription/creemTest.js';

vi.mock('../../src/components/subscription/creemTest.js',()=>({creemTestCall:vi.fn()}));
let root, box;
beforeEach(()=>{
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);
  box=document.createElement('div');
  document.body.appendChild(box);
  root=createRoot(box);
});
afterEach(()=>{
  act(()=>root.unmount());
  box.remove();
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});
const buttons=()=>[...box.querySelectorAll('button')];
const click=async n=>{ await act(async()=>buttons()[n].click()); };
const render=(props={},locale='he')=>{
  const membership={enabled:true,active:true,state:'active',refresh:vi.fn(),
    expiresAt:new Date(Date.now()+86400000).toISOString(),...props};
  act(()=>root.render(React.createElement(CreemTestRenewal,{membership,locale})));
  return membership;
};

it.each(['en','he','es','fr','de','it','pt'])('confirms only after a second explicit action in %s', async locale=>{
  const {refresh}=render({},locale);
  expect(buttons()).toHaveLength(1);
  await click(0);
  expect(buttons()).toHaveLength(2);
  expect(box.querySelector('time').dateTime).toBeTruthy();
  await click(0);
  expect(creemTestCall).not.toHaveBeenCalled();
  await click(0);
  await click(1);
  expect(creemTestCall).toHaveBeenCalledExactlyOnceWith('scheduleCancellation');
  expect(refresh).toHaveBeenCalledOnce();
  expect(buttons()).toHaveLength(0);
  expect(box.querySelector('time')).toBeNull();
  render({state:'scheduled_cancel'},locale);
  expect(box.querySelector('time')).toBeTruthy();
  expect(buttons()).toHaveLength(0);
  expect(box.querySelector('a').href).toBe('mailto:contact@mindful-path.me');
});
it('gives no false confirmation after a failed request and no controls when disabled or revoked',async()=>{
  const {refresh}=render();
  creemTestCall.mockRejectedValueOnce(Error('unavailable'));
  await click(0);await click(1);
  expect(refresh).toHaveBeenCalledOnce();
  expect(box.textContent).toContain('הביטול טרם אושר');
  render({state:'cancel_pending'});
  expect(buttons()).toHaveLength(0);
  render({active:false,unavailable:true});
  expect(box.textContent).toContain('לא ניתן לבדוק');
  render({enabled:false});
  expect(box.textContent).toBe('');
  render({active:false});
  expect(box.textContent).toBe('');
});

it.each(['en','he','es','fr','de','it','pt'])('keeps renewal controls hidden during verification in %s',locale=>{
  render({active:false,checking:true},locale);
  expect(box.querySelector('[role="status"]').textContent).toContain('Creem');
  expect(box.querySelector('time')).toBeNull();
  expect(buttons()).toHaveLength(0);
  expect(creemTestCall).not.toHaveBeenCalled();
});
