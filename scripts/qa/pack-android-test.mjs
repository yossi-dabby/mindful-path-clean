// Build into androidTest assets only. The normal release build never imports this.
import { build } from 'esbuild';
import fs from 'node:fs';
const out='android/app/build/generated/qa-assets';
fs.mkdirSync(out,{recursive:true});
await build({ entryPoints:['scripts/qa/android-surface.jsx'], bundle:true, minify:true, platform:'browser',
  define:{'process.env.NODE_ENV':'"production"'}, outfile:out+'/surface.js' });
const bytes = Buffer.from(fs.readFileSync('scripts/qa/tone-amr.txt','utf8').trim(),'base64');
if (!bytes.subarray(0,6).equals(Buffer.from('#!AMR\n'))) throw Error('Invalid probe');
fs.writeFileSync(out+'/tone.amr',bytes);
