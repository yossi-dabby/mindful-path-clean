// Only pixels leave the browser. Canvas re-encoding discards EXIF (including
// location), comments and the source filename's path. Keep text legible.
export async function encodePhoto(source, width, height, type = 'image/jpeg', name = 'photo.jpg') {
  if (!width || !height || width * height > 64000000) throw new Error('invalid');
  const ratio = Math.min(1, 2560 / Math.max(width, height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width * ratio));
  canvas.height = Math.max(1, Math.round(height * ratio));
  canvas.getContext('2d').drawImage(source, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise(resolve => canvas.toBlob(resolve, type, 0.91));
  if (!blob?.size) throw new Error('invalid');
  const ext = { 'image/jpeg':'jpg', 'image/png':'png', 'image/webp':'webp' }[blob.type];
  if (!ext) throw new Error('invalid');
  const output = blob.type === type && name.includes('.') ? name : name.replace(/\.[^.]*$/, '') + '.' + ext;
  return new File([blob], output, {type:blob.type});
}

export async function cleanPhoto(file, limit) {
  if (!file.type.startsWith('image/')) return file;
  if (!file.size || file.size > 24 * 1024 * 1024) throw new Error('tooLarge');
  const bitmap = await createImageBitmap(file, {imageOrientation:'from-image'});
  try {
    // Animated GIFs are kept as animations. Remove optional metadata sub-blocks.
    if (file.type === 'image/gif') return await cleanGif(file);
    let result = await encodePhoto(bitmap, bitmap.width, bitmap.height, file.type, file.name);
    if (result.size > limit && file.type !== 'image/jpeg') {
      result = await encodePhoto(bitmap, bitmap.width, bitmap.height, 'image/jpeg', file.name.replace(/\.[^.]+$/, '.jpg'));
    }
    if (result.size > limit) throw new Error('tooLarge');
    return result;
  } finally { bitmap.close(); }
}

async function cleanGif(file) {
  const b = new Uint8Array(await file.arrayBuffer());
  const palette = flags => flags & 128 ? 6 << (flags & 7) : 0;
  let i = 13 + palette(b[10]);
  const blocks = [b.slice(0, i)];
  while (i < b.length) {
    const start = i;
    const kind = b[i++];
    if (kind === 59) return new File([...blocks, b.slice(start,i)], file.name, {type:file.type});
    let keep = true;
    if (kind === 44) i += 10 + palette(b[i+8]);
    else if (kind === 33) {
      const label = b[i++];
      keep = label === 249 || (label === 255 && String.fromCharCode(...b.slice(i+1,i+12)) === 'NETSCAPE2.0');
    } else throw new Error('invalid');
    while (i < b.length && b[i]) i += 1 + b[i];
    i++;
    if (keep) blocks.push(b.slice(start,i));
  }
  throw new Error('invalid');
}
