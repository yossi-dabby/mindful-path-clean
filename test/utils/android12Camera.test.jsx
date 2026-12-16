// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { it, vi, expect, beforeEach, afterEach } from 'vitest';
import MediaPicker from '../../src/components/media/MediaPicker.jsx';
vi.mock('react-i18next', () => ({useTranslation:()=>({i18n:{ language:'he' }})}));
let root, host, stop, select, get;
const click = async id => act(async () => host.querySelector('[data-testid="'+id+'"]').click());
beforeEach(async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);
  host=document.createElement('div'); document.body.appendChild(host);
  root=createRoot(host);
  stop=vi.fn(); select=vi.fn();
  get=vi.fn(async()=>({getTracks:()=>[{stop}]}));
  Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:{getUserMedia:get}});
  HTMLDialogElement.prototype.showModal=function(){ this.open=true; };
  vi.spyOn(HTMLMediaElement.prototype,'play').mockResolvedValue(undefined);
  vi.spyOn(HTMLVideoElement.prototype,'videoWidth','get').mockReturnValue(640);
  vi.spyOn(HTMLVideoElement.prototype,'videoHeight','get').mockReturnValue(480);
  vi.spyOn(HTMLCanvasElement.prototype,'getContext').mockReturnValue({ drawImage:vi.fn() });
  vi.spyOn(HTMLCanvasElement.prototype,'toBlob').mockImplementation(cb=>cb(new Blob(['test'],{type:'image/jpeg'})));
  URL.createObjectURL=vi.fn(()=>'blob:preview'); URL.revokeObjectURL=vi.fn();
  await act(async()=>root.render(<MediaPicker onSelect={select}/>));
  await click('media-menu');
  expect(get).not.toHaveBeenCalled();
});
afterEach(async()=>{
  await act(async()=>root.unmount()); host.remove();
  vi.restoreAllMocks(); vi.unstubAllGlobals();
  delete navigator.mediaDevices;
});
it('only delivers one photo after explicit acceptance and releases both cameras', async()=>{
  await click('open-camera'); await click('camera-switch');
  expect(get.mock.calls.map(([o])=>[o.audio,o.video.facingMode.ideal])).toEqual([[false,'environment'],[false,'user']]);
  await click('camera-capture');
  expect(stop).toHaveBeenCalledTimes(2);
  expect(select).not.toHaveBeenCalled();
  await click('camera-accept');
  expect(select).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({name:'photo.jpg',type:'image/jpeg'}));
  expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:preview');
});
it('cancels a pending permission request without keeping the stream',async()=>{
  let resolve;
  get.mockImplementationOnce(()=>new Promise(r=>{resolve=r;}));
  await click('open-camera'); await click('media-cancel');
  await act(async()=>resolve({getTracks:()=>[{stop}]}));
  expect(stop).toHaveBeenCalledOnce();
  expect(select).not.toHaveBeenCalled();
});
it('keeps the gallery and cancel available after denial',async()=>{
  get.mockRejectedValueOnce(new Error('denied')); await click('open-camera');
  expect(host.querySelector('[role=alert]').textContent).toContain('המצלמה');
  await act(async()=>document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'})));
  expect(host.querySelector('dialog')).toBeNull();
  expect(select).not.toHaveBeenCalled();
});
it('releases the camera immediately if image encoding fails, even before closing', async () => {
  HTMLCanvasElement.prototype.toBlob.mockImplementationOnce(cb=>cb(null));
  await click('open-camera');
  await click('camera-capture');
  expect(stop).toHaveBeenCalledOnce();
  expect(select).not.toHaveBeenCalled();
  expect(host.querySelector('[role=alert]')).toBeTruthy();
  expect(host.querySelector('[data-testid="media-cancel"]')).toBeTruthy();
});
