import { it, expect, vi } from 'vitest';
import { audioSignature, readAudio, normalizeAudio, transcriptDraft } from '../../src/lib/audioImport.js';
import { audioSignature as server, matchesAudio } from '../../base44/functions/uploadAttachment/handler.js';
import { prepareAttachment } from '../../src/components/chat/utils/fileValidation.js';
import { locales, mediaCopy } from '../../src/lib/mediaCopy.js';
const formats = [
  ['wav','audio/wav','RIFF0000WAVEfmt '],['opus','audio/ogg','OggS0000OpusHead'],
  ['ogg','audio/ogg','OggS0000vorbis'],['webm','audio/webm','\x1a\x45\xdf\xa3webmA_OPUS'],
  ['m4a','audio/mp4','0000ftypM4A soun'],['mp3','audio/mpeg','ID3'],
  ['aac','audio/aac','\xff\xf1'],['flac','audio/flac','fLaC'],['amr','audio/amr','#!AMR\n'],
];
it.each(formats)('checks %s content instead of trusting the extension',async(ext,type,header)=>{
  const bytes=Buffer.from(header+'0'.repeat(32),'binary');
  const file=new File([bytes],'test.'+ext);
  expect(audioSignature(bytes)).toBe(type);
  expect(server(bytes)).toBe(type);
  expect((await readAudio(file,100)).type).toBe(type);
  expect(matchesAudio(bytes,type)).toBe(true);
  expect(matchesAudio(bytes,'audio/invalid')).toBe(false);
  await expect(readAudio(file,4)).rejects.toThrow('tooLarge');
  await expect(readAudio(new File([bytes],'note.pdf',{type}),100)).rejects.toThrow();
  await expect(readAudio(new File(['%PDF-1.7'+'x'.repeat(100)],file.name,{type}),200)).rejects.toThrow();
});
it('keeps video out of audio attachments and rejects truncated headers',async()=>{
  for(const [file,type,header] of [['a.m4a','audio/mp4','0000ftypM4A sounvide\0'],['a.webm','audio/webm','\x1a\x45\xdf\xa3webmA_OPUSV_VP9'],['a.mp3','audio/mpeg','ID3']]){
    const bytes=Buffer.from(header,'binary');
    expect(matchesAudio(bytes,type)).toBe(false);
    expect((await prepareAttachment(new File([bytes],file,{ type }))).valid).toBe(false);
  }
});
it('normalizes a locally decoded recording to a bounded mono WAV',async()=>{
  vi.stubGlobal('OfflineAudioContext',class { async decodeAudioData(){return { numberOfChannels:1,length:1600,sampleRate:16000,getChannelData:()=>new Float32Array(1600) };} });
  try {
    for (const [ext,type,header] of formats.slice(-3)) {
      const file=new File([Buffer.from(header+'0'.repeat(32),'binary')],'test.'+ext,{type});
      const wav=await normalizeAudio(file);
      expect(wav.type).toBe('audio/wav');
      expect(wav.name).toBe('test.wav');
      expect((await prepareAttachment(wav)).valid).toBe(true);
      await expect(normalizeAudio(file,100)).rejects.toThrow('tooLarge');
    }
  } finally { vi.unstubAllGlobals(); }
});
it('uses the edited text and explicit question and has all seven localizations',()=>{
  expect(transcriptDraft(' שלום ','סיכום','מה עוד?')).toBe('סיכום\n\nשלום\n\nמה עוד?');
  for (const labels of Object.values(mediaCopy)) {
    expect(labels).toHaveLength(locales.length);
    expect(labels.every(l=>l.trim())).toBe(true);
  }
});
it('accepts all nine generated codec fixtures on the client and checks the actual headers on the server',async()=>{
  const {readFileSync}=await import('node:fs');
  const data=JSON.parse(readFileSync('scripts/qa/audio-tones.json','utf8'));
  data.amr=readFileSync('scripts/qa/tone-amr.txt','utf8').trim();
  expect(Object.keys(data)).toHaveLength(9);
  for(const [ext,type] of formats){
    const bytes=Buffer.from(data[ext],'base64');
    const file=await readAudio(new File([bytes],'tone.'+ext),10485760);
    expect(file.type).toBe(type);
    expect(matchesAudio(bytes,type)).toBe(true);
  }
});

it('accepts audio WebM from a video/webm file picker without accepting video tracks',async()=>{
  const {readFileSync}=await import('node:fs');
  const bytes=Buffer.from(JSON.parse(readFileSync('scripts/qa/audio-tones.json','utf8')).webm,'base64');
  const picked = extra => new File([bytes,extra],'note.webm',{type:'video/webm'});
  const result=await normalizeAudio(picked(''));
  expect(result.type).toBe('audio/webm');
  expect((await prepareAttachment(result)).valid).toBe(true);
  for (const codec of ['V_VP8','V_VP9','V_AV1','V_MPEG4/ISO/AVC'])
    await expect(normalizeAudio(picked(codec))).rejects.toThrow('invalid');
  await expect(readAudio(new File([bytes],'note.mp3',{type:'video/webm'}),1e6)).rejects.toThrow('invalid');
});
it('reports an unsupported decoder on the web separately from invalid file headers', async()=>{
  const { readFileSync }=await import('node:fs');
  const bytes=Buffer.from(readFileSync('scripts/qa/tone-amr.txt','utf8').trim(),'base64');
  vi.stubGlobal('OfflineAudioContext',class { async decodeAudioData(){ throw Error('no decoder'); }});
  try {
    await expect(normalizeAudio(new File([bytes],'note.amr',{type:'audio/amr'}))).rejects.toThrow('noDecoder');
    await expect(normalizeAudio(new File(['not audio'],'note.amr',{type:'audio/amr'}))).rejects.toThrow('invalid');
  } finally { vi.unstubAllGlobals(); }
});
