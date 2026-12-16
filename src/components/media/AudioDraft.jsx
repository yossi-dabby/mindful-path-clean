import React, { useEffect, useRef, useState } from 'react';
import { locales } from '../../lib/mediaCopy.js';
import { normalizeAudio, transcriptDraft, transcriptionInput } from '../../lib/audioImport.js';

const button = 'min-h-11 rounded-xl border border-border p-2 text-sm bg-card hover:bg-secondary disabled:opacity-50';
const clock = s => Math.floor(s/60) + ':' + String(Math.floor(s%60)).padStart(2,'0');

// No remote work on select, record, seek or cancel. Only the explicit
// transcription button receives a callback capable of calling a provider.
const names = { en:'English', he:'עברית', es:'Español', fr:'Français', de:'Deutsch', it:'Italiano', pt:'Português' };

export default function AudioDraft({ raw, limit, label, finish, transcribe, journal, initialLanguage }) {
  const [spoken,setSpoken] = useState(()=>{
    const code = initialLanguage?.toLowerCase().split(/[-_]/)[0];
    return locales.includes(code) ? code : '';
  });
  const [source,setSource] = useState(raw);
  const [preview,setPreview] = useState(null);
  const [error,setError] = useState('');
  const [seconds,setSeconds] = useState(0);
  const [duration,setDuration] = useState(0);
  const [busy,setBusy] = useState(false);
  const [text,setText] = useState('');
  const [editing,setEditing] = useState(false);
  const [task,setTask] = useState('');
  const [question,setQuestion] = useState('');
  const [ready,setReady] = useState(false);
  const recording = useRef(null);
  const pending = useRef(false);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => { alive.current = false; };
  },[]);
  useEffect(() => {
    if (source) return;
    let current = true, stream, timer, size=0;
    const chunks = [];
    const release = () => {
      clearInterval(timer);
      stream?.getTracks().forEach(t=>t.stop());
    };
    const record = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio:true, video:false });
        if (!current) return release();
        const recorder = new MediaRecorder(stream);
        recording.current = recorder;
        recorder.ondataavailable = e => {
          if (!current || !e.data.size) return;
          size += e.data.size;
          if (size <= limit) chunks.push(e.data);
          else if (recorder.state !== 'inactive') recorder.stop();
        };
        recorder.onerror = () => { release(); if(current) setError('micError'); };
        recorder.onstop = () => {
          release();
          if (!current) return;
          if (size>limit || !size) return setError(size?'tooLarge':'invalid');
          const mime = (recorder.mimeType || chunks[0].type).split(';')[0];
          const ext = mime.includes('mp4') ? 'm4a' : mime.includes('ogg') ? 'ogg' : 'webm';
          setSource(new File(chunks,'voice.'+ext,{type:mime}));
        };
        recorder.start(500);
        setReady(true);
        timer = setInterval(()=>setSeconds(n=>n+1),1000);
      } catch { release(); if (current) setError('micError'); }
    };
    void record();
    return () => {
      current = false;
      if (recording.current?.state === 'recording') recording.current.stop();
      release();
    };
  },[source,limit]);
  useEffect(() => {
    if (!source) return;
    let current = true, url;
    normalizeAudio(source,limit).then(file=>{
      if (!current) return;
      url = URL.createObjectURL(file);
      setPreview({file,url});
    }).catch(e=>{if(current) setError(['tooLarge','noDecoder'].includes(e.message) ? e.message : 'invalid');});
    return ()=>{ current=false; if(url) URL.revokeObjectURL(url); };
  },[source,limit]);
  const run = async () => {
    if (pending.current || !preview || !transcribe) return;
    if (navigator.onLine === false) { setError('offline'); return; }
    pending.current = true;
    setError('');
    setBusy(true);
    try {
      const input = await transcriptionInput(preview.file, limit);
      if (!alive.current) return;
      const value = await transcribe(input, spoken || undefined);
      if (typeof value !== 'string' || !value.trim()) throw Error('empty');
      if (alive.current) { setEditing(true); setText(value.trim()); }
    } catch (e) { if(alive.current) setError(['tooLarge','noDecoder'].includes(e.message) ? e.message : 'failed'); }
    finally { pending.current=false; if(alive.current) setBusy(false); }
  };
  const done = withAudio => {
    if (pending.current || !preview) return;
    finish(withAudio ? preview.file : null,text.trim() ? transcriptDraft(text,task ? label(task) : '',question) : '');
  };
  if (error && !['failed','offline'].includes(error)) return <p role="alert">{label(error)}</p>;
  if (!source) return <button type="button" data-testid="stop-local-recording" className={button} disabled={!ready} onClick={()=>{
    if (recording.current?.state === 'recording') recording.current.stop();
  }}>{label('stop')} · {clock(seconds)}</button>;
  if (!preview) return <p role="status">{label('processingLocal')}</p>;
  return <>
    <p dir="auto" className="break-all text-sm">{preview.file.name} · {Math.ceil(preview.file.size/1024)} KB {duration || seconds ? ' · '+clock(duration || seconds) : ''}</p>
    <audio className="w-full" controls preload="metadata" src={preview.url} data-testid="draft-player"
      onError={()=>setError('invalid')} onDurationChange={e=>{if(Number.isFinite(e.target.duration)) setDuration(e.target.duration);}}/>
    {transcribe && <p className="text-sm">{label('disclosure')}</p>}
    {error && <p role="alert">{label(error)}</p>}
    {transcribe && !editing && <label className="flex flex-wrap items-center justify-between gap-2 text-sm">
      {label('spokenLanguage')}
      <select className="min-h-11 max-w-full rounded-xl border border-border bg-card p-2 text-foreground"
        data-testid="speech-language" value={spoken} disabled={busy} onChange={e=>setSpoken(e.target.value)}>
        <option value="">{label('automatic')}</option>
        {locales.map(code=><option key={code} lang={code} dir="auto" value={code}>{names[code]}</option>)}
      </select>
    </label>}
    {transcribe && !editing && <button type="button" className={button} data-testid="transcribe-audio" disabled={busy} onClick={run}>
      <span role="status">{label(busy?'processing':'transcribe')}</span></button>}
    {editing && <>
      <label>{label('transcript')}<textarea dir="auto" className="block w-full rounded-lg border bg-background p-2" rows={4}
        value={text} onChange={e=>setText(e.target.value)}/></label>
      {!journal && <><div className="flex flex-wrap gap-1">{['summary','tasks'].map(key=>
        <button type="button" key={key} className={button+' aria-pressed:bg-secondary'} aria-pressed={task===key}
          onClick={()=>setTask(task===key?'':key)}>{label(key)}</button>)}</div>
        <input className="min-h-11 rounded-lg border bg-background p-2" aria-label={label('question')} placeholder={label('question')} value={question} onChange={e=>setQuestion(e.target.value)}/></>}
      <button type="button" data-testid="transcript-only" className={button} disabled={!text.trim()} onClick={()=>done(false)}>{label('transcriptOnly')}</button>
    </>}
    <button type="button" data-testid="confirm-audio" disabled={busy} className={button} onClick={()=>done(true)}>{label(text.trim()?'attachAudio':journal?'uploadAudio':'save')}</button>
  </>;
}
