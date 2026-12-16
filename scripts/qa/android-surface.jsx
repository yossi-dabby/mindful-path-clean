// Mounted only by the diagnostic instrumentation APK, with local fixture data.
import React from 'react';
import { createRoot } from 'react-dom/client';
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import MediaPicker from '../../src/components/media/MediaPicker.jsx';
import { prepareAttachment } from '../../src/components/chat/utils/fileValidation.js';
import { createChatDraftSession } from '../../src/lib/chatDraftSession.js';
import { normalizeAudio } from '../../src/lib/audioImport.js';
import ConnectionNotice from '../../src/components/media/ConnectionNotice.jsx';
import { reviewWorkday } from '../../src/lib/workdayReview.js';
import { inConversation } from '../../src/lib/conversationScope.js';
i18n.use(initReactI18next).init({lng:'he',resources:{he:{translation:{}}}});
const qa = window.mpQA = {selected:0,transcribed:0,inserted:false,streams:[]};
const get = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
navigator.mediaDevices.getUserMedia = async opts=>{
  const stream=await get(opts);
  qa.streams.push(stream);
  return stream;
};
const store=createChatDraftSession();
store.setOwner('test');
const draft=store.forUser('test');
draft.write('one','בדיקה מקומית');
qa.isolated = !draft.read('two') && !inConversation({id:'two'},'one') &&
  !reviewWorkday('09:00–10:00 א\n10:00–11:00 ב',null,'העתק את לוח יום העבודה\n09:00–10:00 א\n10:00–11:00 ב').length;
const surface=document.createElement('main');
surface.dir='rtl';
surface.style.cssText='position:fixed;inset:0;z-index:2147483647;background:white;color:black;overflow:auto;padding:30px';
document.body.appendChild(surface);
qa.id=name=>surface.querySelector('[data-testid="'+name+'"]');
qa.click=name=>qa.id(name)?.click();
qa.text=()=>qa.id('fixture-text')?.value===draft.read('one');
qa.released=()=>qa.streams.length>0 && qa.streams.every(stream=>stream.getTracks().every(t=>t.readyState==='ended'));
qa.decode=async b64=>{
  try {
    const sample=new File([Uint8Array.from(atob(b64),c=>c.charCodeAt(0))],'tone.amr',{type:'audio/amr'});
    const wav=await normalizeAudio(sample);
    qa.amr=wav.size>44 && wav.type==='audio/wav';
  } catch { qa.amr=false; }
};
createRoot(surface).render(<>
  <textarea data-testid="fixture-text" defaultValue={draft.read('one')}/>
  <ConnectionNotice/>
  <MediaPicker onSelect={async raw=>{
    const r=await prepareAttachment(raw);
    if (r.valid) { qa.selected++; qa.last=r.file.type; }
  }} transcribe={async()=>{qa.transcribed++; return 'בדיקה';}}
    onText={value=>{qa.inserted=value==='בדיקה';}}/>
</>);
