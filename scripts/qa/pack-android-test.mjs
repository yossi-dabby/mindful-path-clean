// Build into androidTest assets only. The normal release build never imports this.
import { build } from 'esbuild';
import fs from 'node:fs';
const out='android/app/build/generated/qa-assets';
fs.mkdirSync(out,{recursive:true});
await build({ entryPoints:['scripts/qa/android-surface.jsx'], bundle:true, minify:true, platform:'browser',
  define:{'process.env.NODE_ENV':'"production"'}, outfile:out+'/surface.js' });
await build({ entryPoints:['scripts/qa/android-reminder.js'], bundle:true, minify:true, platform:'browser',
  outfile:out+'/reminder.js' });
const bytes = Buffer.from(fs.readFileSync('scripts/qa/tone-amr.txt','utf8').trim(),'base64');
if (!bytes.subarray(0,6).equals(Buffer.from('#!AMR\n'))) throw Error('Invalid probe');
fs.writeFileSync(out+'/tone.amr',bytes);

// Short generated 523 Hz tones. Only the test APK receives these fixtures.
const tones=JSON.parse(fs.readFileSync('scripts/qa/audio-tones.json','utf8'));
for (const ext of ['mp3','m4a','ogg','opus','aac','flac','webm','wav']) {
  fs.writeFileSync(out+'/tone.'+ext, Buffer.from(tones[ext],'base64'));
}
