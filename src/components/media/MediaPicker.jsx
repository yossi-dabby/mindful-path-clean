import React, { useEffect, useRef, useState } from 'react';
import AudioDraft from './AudioDraft.jsx';
import { audioAccept } from '../../lib/audioImport.js';
import { Camera, FileText, Image as Photo, Mic, Paperclip, RefreshCw, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { mediaLabel } from '../../lib/mediaCopy.js';
import { encodePhoto } from '../../lib/photoDraft.js';

const row = 'flex items-center justify-center gap-2 min-h-11 rounded-xl border border-border px-3 text-sm text-foreground bg-card hover:bg-secondary';
function CameraView({ label, choose, gallery }) {
  const video = useRef(null);
  const [front, setFront] = useState(false);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(false);
  const [photo, setPhoto] = useState(null);
  const busy = useRef(false);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => { alive.current = false; };
  }, []);
  useEffect(() => {
    if (error) return;
    if (photo) return () => URL.revokeObjectURL(photo.url);
    let current = true;
    let stream;
    const stop = () => stream?.getTracks().forEach(track => track.stop());
    setReady(false);
    async function start() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: false, video:{ facingMode:{ideal:front ? 'user' : 'environment'}, width:{ideal:2560}, height:{ideal:1920} },
        });
        if (!current || !video.current) { stop(); return; }
        video.current.srcObject = stream;
        await video.current.play();
        if (current) setReady(true);
      } catch {
        if (current) setError(true); // Cleanup stops the stream even if encoding or play fails.
      }
    }
    void start();
    return () => { current = false; stop(); };
  }, [front, photo, error]);
  const capture = async () => {
    if (busy.current || !ready) return;
    busy.current = true;
    const v = video.current;
    try {
      const file = await encodePhoto(v,v.videoWidth,v.videoHeight);
      if (alive.current) setPhoto({ file, url:URL.createObjectURL(file) });
    } catch { if (alive.current) setError(true); }
    finally { busy.current = false; }
  };
  if (error) return <>
    <p role="alert">{label('cameraError')}</p>
    <button type="button" className={row} onClick={gallery}>{label('gallery')}</button>
  </>;
  return photo ? <>
    <img src={photo.url} alt={label('camera')} className="mx-auto max-h-[55dvh] object-contain" />
    <button type="button" data-testid="camera-accept" className={row} onClick={() => choose(photo.file)}>{label('usePhoto')}</button>
    <button type="button" className={row} onClick={() => setPhoto(null)}>{label('retryPhoto')}</button>
  </> : <>
    <video ref={video} muted playsInline className="w-full max-h-[50dvh] rounded-xl bg-black" />
    <div className="flex flex-wrap justify-center gap-2">
      <button type="button" data-testid="camera-capture" disabled={!ready} className={row} onClick={capture}><Camera size={18}/>{label('camera')}</button>
      <button type="button" data-testid="camera-switch" className={row} onClick={() => setFront(!front)}><RefreshCw size={16}/>{label('switchCamera')}</button>
    </div>
  </>;
}

// Key by conversation. Closing, backgrounding and changing sessions release
// camera tracks, including a permission response arriving after unmount.
export default function MediaPicker({ disabled, onSelect, documentInput, onRecord, journal = false, title, audioOnly = false, transcribe, onText }) {
  const { i18n } = useTranslation();
  const label = key => mediaLabel(i18n.language, key);
  const [mode, setMode] = useState('');
  const dialog = useRef(null);
  const gallery = useRef(null);
  const audio = useRef(null);
  const [raw,setRaw] = useState(null);
  const close = () => { setMode(''); setRaw(null); };
  const finish = (file,text) => {
    close();
    if (disabled) return;
    if (text) onText?.(text);
    if (file) onSelect(file);
  };
  const choose = file => { close(); if (file && !disabled) onSelect(file); };
  const open = target => { close(); target.current?.click(); };
  useEffect(() => {
    if (!mode) return;
    const el = dialog.current;
    if (!el.open) el.showModal();
    const hide = () => { if (document.hidden) close(); };
    const back = e => { if (e.key === 'Escape') { e.preventDefault(); close(); } };
    document.addEventListener('visibilitychange',hide);
    document.addEventListener('keydown',back);
    return () => {
      document.removeEventListener('visibilitychange',hide);
      document.removeEventListener('keydown',back);
    };
  }, [mode]);
  useEffect(() => { if (disabled) close(); },[disabled]);
  return <>
    <button type="button" aria-haspopup="dialog" data-testid={audioOnly ? 'journal-audio-menu' : 'media-menu'} disabled={disabled}
      onClick={() => setMode(journal && !audioOnly ? 'camera' : 'menu')} aria-label={title || label('attach')}
      className="flex min-h-11 min-w-11 flex-col items-center justify-center rounded-xl px-1 text-primary hover:bg-secondary disabled:opacity-50">
      {audioOnly ? <Mic size={20}/> : journal ? <Camera size={20}/> : <Paperclip size={20}/>}
      <span className="text-xs">{audioOnly ? label('audio') : journal ? label('camera') : label('attach')}</span>
    </button>
    {(!journal || audioOnly) && <input hidden ref={audio} id={audioOnly ? 'audio-upload' : undefined} type="file" accept={audioAccept}
      data-testid="media-audio-input" onChange={e=>{
        const f=e.target.files?.[0]; e.target.value='';
        if (f && !disabled) { setRaw(f); setMode('audio'); }
      }}/>}
    <input hidden ref={gallery} data-testid="media-gallery-input" type="file" accept="image/*"
      onChange={e => { const file = e.target.files?.[0]; e.target.value = ''; choose(file); }}/>
    {mode && <dialog ref={dialog} role="dialog" data-state="open" aria-label={label(mode === 'camera' ? 'camera':'attach')}
      onCancel={close} onClose={close} data-testid="media-dialog"
      className="m-auto max-h-[90dvh] w-[min(92vw,26rem)] overflow-auto rounded-2xl bg-background p-4 text-foreground shadow-xl backdrop:bg-black/60">
      <div className="grid gap-2">
        {mode === 'audio' ? <AudioDraft raw={raw} label={label} finish={finish} transcribe={transcribe}
          initialLanguage={i18n.resolvedLanguage || i18n.language} journal={journal} limit={(journal ? 5 : 10)*1024*1024}/> : mode === 'camera' ? <CameraView label={label} choose={choose} gallery={() => open(gallery)}/> : <>
          {/* QA13 fixtures — temporary branch-only picker for the embedded Test preview. */}
          {import.meta.env.DEV && documentInput && location.hostname === 'preview-sandbox--69504b725a07f5aa75aeaf7d--b-ed21565.base44.app' &&
            <div className="flex flex-wrap gap-1">{['sheet.jpg','agenda.pdf','speech.mp3'].map(name =>
             <button type="button" className="p-1 border" key={name} onClick={async()=>{
               const fixtures = import.meta.glob('./qa13files.local', { query: '?raw', import: 'default' });
               const samples = JSON.parse(await fixtures['./qa13files.local']());
               const type = {pdf:'application/pdf',jpg:'image/jpeg',mp3:'audio/mpeg',m4a:'audio/mp4'}[name.split('.').pop()];
               const file = new File([Uint8Array.from(atob(samples[name]), c=>c.charCodeAt(0))],name,{type});
               if (disabled) return;
               if (name==='sheet.jpg') {
                 const {prepareAttachment}=await import('../chat/utils/fileValidation.js');
                 const result=await prepareAttachment(file);
                 if(!result.valid)return;
                 const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await result.file.arrayBuffer())),b=>b.toString(16).padStart(2,'0')).join('');
                 const note=document.createElement('output');
                 note.textContent='Synthetic sample QA13 '+result.file.name+' '+digest;
                 document.body.append(note);
               }
               if (type.startsWith('audio/')) { setRaw(file); setMode('audio'); } else choose(file);
             }}>QA13 {name}</button>)}</div>}
          {!audioOnly && <><button type="button" className={row} data-testid="open-camera" onClick={() => setMode('camera')}><Camera size={18}/>{label('camera')}</button>
          <button type="button" className={row} data-testid="pick-gallery" onClick={() => open(gallery)}><Photo size={18}/>{label('gallery')}</button></>}
          {documentInput && <button type="button" className={row} onClick={() => open(documentInput)}><FileText size={18}/>{label('document')}</button>}
          <button type="button" className={row} data-testid="pick-audio" onClick={() => open(audio)}><FileText size={18}/>{label('audio')}</button>
          {onRecord !== false && <button type="button" data-testid="record-audio" className={row} onClick={() => {
            if (onRecord) { close(); onRecord(); }
            else { setRaw(null); setMode('audio'); }
          }}><Mic size={18}/>{label('record')}</button>}
        </>}
        <button type="button" className={row} data-testid="media-cancel" onClick={close}><X size={18}/>{label('cancel')}</button>
      </div>
    </dialog>}
  </>;
}
