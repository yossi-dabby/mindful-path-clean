import { audioBufferToMonoWavBlob } from '../utils/androidAudioTranscoder.js';
export const audioAccept = 'audio/*,.mp3,.m4a,.wav,.ogg,.opus,.aac,.webm,.flac,.amr';
const formats = {mp3:'audio/mpeg',m4a:'audio/mp4',mp4:'audio/mp4',wav:'audio/wav',ogg:'audio/ogg',opus:'audio/ogg',aac:'audio/aac',webm:'audio/webm',flac:'audio/flac',amr:'audio/amr'};
// Chromium can label an audio-only WebM as video/webm. Keep the signature,
// extension and audio/video track checks below before normalizing this type.
const aliases = {'video/webm':'audio/webm','audio/mp3':'audio/mpeg','audio/x-m4a':'audio/mp4','audio/m4a':'audio/mp4','audio/x-wav':'audio/wav','audio/opus':'audio/ogg','application/ogg':'audio/ogg','audio/x-flac':'audio/flac','audio/x-aac':'audio/aac','audio/amr-wb':'audio/amr','audio/3gpp':'audio/amr'};

export function audioSignature(b) {
  if (b.length < 16) return null;
  const text = new TextDecoder('latin1').decode(b);
  if (text.startsWith('RIFF') && text.startsWith('WAVE',8)) return 'audio/wav';
  if (text.startsWith('OggS') && /OpusHead|vorbis/.test(text)) return 'audio/ogg';
  if (text.startsWith('fLaC')) return 'audio/flac';
  if (/^#!AMR(?:-WB)?\n/.test(text)) return 'audio/amr';
  if (text.startsWith('ftyp',4)) return 'audio/mp4';
  if (b[0]===26 && b[1]===69 && b[2]===223 && b[3]===163 && text.includes('webm')) return 'audio/webm';
  if (b[0]===255 && (b[1]&246)===240) return 'audio/aac';
  if (text.startsWith('ID3') || (b[0]===255 && (b[1]&230)===226)) return 'audio/mpeg';
  return null;
}
export async function readAudio(file, limit) {
  if (!file?.size) throw new Error('invalid');
  if (file.size>limit) throw new Error('tooLarge');
  const ext = file.name.toLowerCase().split('.').pop();
  const detected = audioSignature(new Uint8Array(await file.slice(0,65536).arrayBuffer()));
  const mime = file.type.toLowerCase().split(';')[0];
  if (!detected || !Object.hasOwn(formats,ext) || formats[ext]!==detected ||
    (mime && mime!=='application/octet-stream' && (aliases[mime]||mime)!==detected)) throw new Error('invalid');
  if (['audio/mp4','audio/webm'].includes(detected)) {
    const body = new TextDecoder('latin1').decode(await file.arrayBuffer());
    if (detected==='audio/mp4' ? (!body.includes('soun') || body.includes('vide\0')) :
      (!/A_(OPUS|VORBIS)/.test(body) || /V_(VP[89]|AV1|MPEG|THEORA|MS\/VFW)/.test(body))) throw new Error('invalid');
  }
  return new File([file],file.name,{type:detected});
}

async function decodeAndroid(file) {
  const { Capacitor, registerPlugin } = await import('@capacitor/core');
  if (Capacitor.getPlatform() !== 'android') throw new Error('noDecoder');
  const data = await new Promise((resolve,reject)=>{
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('invalid'));
    reader.onload = () => resolve(reader.result.split(',')[1]);
    reader.readAsDataURL(file);
  });
  const result = await registerPlugin('LocalAudio').decode({data});
  const pcm = new Int16Array(Uint8Array.from(atob(result.pcm), c=>c.charCodeAt(0)).buffer);
  return {length:pcm.length, sampleRate:result.rate, numberOfChannels:1, getChannelData:()=>Float32Array.from(pcm,n=>n/32768)};
}

export async function normalizeAudio(raw, limit = 10*1024*1024) {
  const file = await readAudio(raw,limit);
  // The existing private vault and transcription endpoint accept these directly.
  if (!['audio/flac','audio/amr','audio/aac'].includes(file.type)) return file;
  return speechWav(file, limit);
}

// Only prepare a WAV for an explicit transcription request. Preserve the
// validated original for playback, cancellation and optional attachment.
export function transcriptionInput(file, limit = 10*1024*1024) {
  return file.type === 'audio/mp4' ? speechWav(file, limit) : file;
}

async function speechWav(file, limit) {
  let decoded;
  try {
    const ctx = new OfflineAudioContext(1,1,16000);
    decoded = await ctx.decodeAudioData(await file.arrayBuffer());
  } catch {
    decoded = await decodeAndroid(file);
  }
  if (!decoded?.length) throw new Error('invalid');
  if (decoded.length*2+44>limit) throw new Error('tooLarge');
  return new File([audioBufferToMonoWavBlob(decoded)],file.name.replace(/\.[^.]+$/,'.wav'),{type:'audio/wav'});
}

// The user chooses whether to insert a transcript, attach audio or both.
// The normal composer still runs its consent and crisis checks on send.
export function transcriptDraft(text, instruction, question='') {
  return [instruction, text.trim(), question.trim()].filter(Boolean).join('\n\n');
}
