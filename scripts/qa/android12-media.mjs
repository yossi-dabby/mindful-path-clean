// Run from the repository root with Playwright Chromium installed.
// Only generated fixtures and loopback requests. No account or uploads.
import { readFileSync } from 'node:fs';
import { build } from 'esbuild';
import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
const output = await build({ bundle:true, write:false, define:{'process.env.NODE_ENV':'"production"'},
  stdin:{ resolveDir:process.cwd(), loader:'jsx', contents:`
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { initReactI18next } from 'react-i18next';
    import i18n from 'i18next';
    import MediaPicker from './src/components/media/MediaPicker.jsx';
    import { prepareAttachment } from './src/components/chat/utils/fileValidation.js';
    i18n.use(initReactI18next).init({lng:'he',resources:{he:{translation:{}}}});
    window.files = [];
    window.transcriptions=0;
    window.drafts=[];
    window.streams = [];
    window.prepare = prepareAttachment;
    const get = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    navigator.mediaDevices.getUserMedia = async options => {
      if(window.denyCamera) throw Error('denied');
      const stream = await get(options);
      window.streams.push(stream);
      return stream;
    };
    createRoot(document.getElementById('root')).render(<MediaPicker transcribe={async (file, language) => { window.language=language; window.transcriptions++; return 'QA speech'; }}
      onText={text=>window.drafts.push(text)} onSelect={async file => {
      const result = await prepareAttachment(file);
      window.files.push([result.valid, result.file?.type, result.file?.size]);
    }}/>);
  `} });
const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined,
  args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
try {
  const page=await browser.newPage({viewport:{width:390,height:844}});
  const errors=[];
  page.on('pageerror', error=>errors.push(error.message));
  page.setDefaultTimeout(5500);
  await page.route('**/*', route => route.request().url()==='http://localhost/' ?
    route.fulfill({contentType:'text/html',body:'<html dir="rtl"><body><textarea>draft</textarea><div id="root"></div></body></html>'}) : route.abort());
  await page.goto('http://localhost/');
  await page.addScriptTag({content:output.outputFiles[0].text});
  const click = id=>page.getByTestId(id).click();
  async function start() { await click('media-menu'); await click('open-camera'); }
  await start();
  await click('camera-switch');
  await click('camera-capture');
  await page.getByText('צילום חוזר',{exact:true}).click();
  await page.setViewportSize({width:844,height:390});
  await click('camera-capture');
  await click('camera-accept');
  await page.waitForFunction(()=>window.files.length===1);
  const files = await page.evaluate(()=>window.files);
  assert.ok(files[0][0] && files[0][1]==='image/jpeg' && files[0][2]>0);
  await start();
  await page.waitForFunction(()=>document.querySelector('video')?.videoWidth>0);
  await click('media-cancel');
  await page.waitForFunction(()=>window.streams.every(s=>s.getTracks().every(t=>t.readyState==='ended')));
  await page.evaluate(()=>{window.denyCamera=true;});
  await start();
  await page.getByRole('alert').waitFor();
  await page.keyboard.press('Escape');
  await page.getByTestId('media-dialog').waitFor({state:'detached'});
  assert.equal(await page.locator('textarea').inputValue(),'draft');
  assert.equal(await page.evaluate(()=>window.files.length),1);
  const check=await page.evaluate(async()=>{
    const c=document.createElement('canvas'); c.width=3000;c.height=1200;
    const png=await new Promise(done=>c.toBlob(done,'image/jpeg'));
    const marker=new TextEncoder().encode('GPS-TEST');
    const tagged = new File([png.slice(0,2),new Uint8Array([255,225,0,marker.length+2]),marker,png.slice(2)], 'test.jpg',{type:'image/jpeg'});
    const {file}=await window.prepare(tagged);
    const bmp=await createImageBitmap(file);
    const fake=await window.prepare(new File([png],'fake.pdf',{type:'application/pdf'}));
    return [bmp.width,bmp.height,(await file.text()).includes('GPS-TEST'),fake.valid];
  });
  assert.deepEqual(check,[2560,1024,false,false]);
  // A locally generated PCM wave. Never request real microphone input here.
  const pcm = Buffer.alloc(32044);
  pcm.write('RIFF'); pcm.writeUInt32LE(32036,4); pcm.write('WAVEfmt ',8);
  pcm.writeUInt32LE(16,16); pcm.writeUInt16LE(1,20); pcm.writeUInt16LE(1,22);
  pcm.writeUInt32LE(16000,24); pcm.writeUInt32LE(32000,28);
  pcm.writeUInt16LE(2,32); pcm.writeUInt16LE(16,34);
  pcm.write('data',36); pcm.writeUInt32LE(32000,40);
  const audio = page.getByTestId('media-audio-input');
  const pick = () => audio.setInputFiles({name:'sample.wav',mimeType:'audio/wav',buffer:pcm});
  await pick();
  await page.getByTestId('draft-player').waitFor();
  await click('media-cancel');
  assert.equal(await page.evaluate(()=>window.transcriptions),0);
  await pick();
  assert.equal(await page.getByTestId('speech-language').inputValue(),'he');
  await click('transcribe-audio');
  await page.locator('dialog textarea').waitFor();
  assert.equal(await page.evaluate(()=>window.language),'he');
  await page.locator('dialog textarea').fill('edited');
  await click('transcript-only');
  assert.deepEqual(await page.evaluate(()=>[window.transcriptions,window.drafts,window.files.length]),[1,['edited'],1]);
  await pick();
  await click('confirm-audio');
  await page.waitForFunction(()=>window.files.length===2);
  assert.deepEqual(await page.evaluate(()=>window.files[1]),[true,'audio/wav',32044]);
  await audio.setInputFiles({name:'wrong.mp3',mimeType:'audio/mpeg',buffer:pcm});
  await page.getByRole('alert').waitFor();
  await click('media-cancel');
  assert.equal(await page.evaluate(()=>window.transcriptions),1);
  const webm=Buffer.from(JSON.parse(readFileSync('scripts/qa/audio-tones.json','utf8')).webm,'base64');
  await audio.setInputFiles({name:'tone.webm',mimeType:'video/webm',buffer:webm});
  await page.waitForFunction(()=>document.querySelector('audio')?.duration > 0);
  await click('confirm-audio');
  await page.waitForFunction(()=>window.files.length===3);
  assert.deepEqual(await page.evaluate(()=>window.files[2]),[true,'audio/webm',webm.length]);
  await audio.setInputFiles({name:'video.webm',mimeType:'video/webm',buffer:Buffer.concat([webm,Buffer.from('V_VP9')])});
  await page.getByRole('alert').waitFor();
  await click('media-cancel');
  assert.equal(await page.evaluate(()=>window.files.length),3);
  assert.deepEqual(errors,[]);
  console.log('PASS simulated audio playback UI, cancel, opt-in transcription, text-only draft, WAV attachment, mismatch');
  console.log('PASS simulated camera • switch, capture, retake, landscape, confirm, cancel, denial, tracks released, single selection, resized, metadata removed, spoof rejected');
} finally { await browser.close(); }
