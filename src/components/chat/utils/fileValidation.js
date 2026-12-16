export const MAX_CHAT_ATTACHMENT_BYTES = 10 * 1024 * 1024;

const ALLOWED_EXTENSIONS = new Set(['png', 'jpg', 'jpeg', 'gif', 'webp', 'pdf', 'doc', 'docx', 'txt', 'csv']);
const ALLOWED_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/gif',
  'image/webp',
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain',
  'text/csv',
  'application/csv',
]);

function getExtension(name = '') {
  const match = String(name).toLowerCase().match(/\.([a-z0-9]+)$/);
  return match?.[1] || '';
}

export function validateChatAttachment(file) {
  if (!file) return { valid: false, reason: 'missing' };
  if (Number(file.size) > MAX_CHAT_ATTACHMENT_BYTES) {
    return { valid: false, reason: 'too_large' };
  }

  const mimeType = String(file.type || '').toLowerCase();
  const extension = getExtension(file.name);
  const supported = ALLOWED_MIME_TYPES.has(mimeType) || ALLOWED_EXTENSIONS.has(extension);
  if (!supported) return { valid: false, reason: 'unsupported' };

  return { valid: true, reason: null };
}

// Bound the read to the file header. This is a routing check only. The private
// attachment service still validates the complete upload and its ownership.
const typedExtensions = {
  png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg',
  gif: 'image/gif', webp: 'image/webp', pdf: 'application/pdf',
};

export async function inspectChatAttachment(file, compress = false) {
  const validation = validateChatAttachment(file);
  if (!validation.valid && !(compress && validation.reason === 'too_large' &&
    file.type?.startsWith('image/') && file.size <= 24 * 1024 * 1024)) return validation;
  const extension = getExtension(file.name);
  const byName = Object.hasOwn(typedExtensions, extension) ? typedExtensions[extension] : '';
  const mime = file.type?.toLowerCase();
  const byType = mime && mime !== 'application/octet-stream' ? mime : '';
  let signature;
  try {
    const header = String.fromCharCode(...new Uint8Array(await file.slice(0, 16).arrayBuffer()));
    if (header.startsWith('%PDF-')) signature = 'application/pdf';
    else if (header.startsWith('\x89PNG\r\n\x1a\n')) signature = 'image/png';
    else if (header.startsWith('\xff\xd8\xff')) signature = 'image/jpeg';
    else if (/^GIF8[79]a/.test(header)) signature = 'image/gif';
    else if (header.startsWith('RIFF') && header.slice(8, 12) === 'WEBP') signature = 'image/webp';
  } catch {
    return { valid: false, reason: 'unreadable' };
  }
  if (signature || byName || byType.startsWith('image/') || byType === 'application/pdf') {
    if (!signature || (extension && byName !== signature) || (byType && byType !== signature)) {
      return { valid: false, reason: 'mismatch' };
    }
    if (mime !== signature) file = new File([file], file.name, { type: signature, lastModified: file.lastModified });
  }
  return { valid:true, file };
}

// Validate the source before re-encoding. A disguised image must never become
// a valid document just because the browser can decode it.
export async function prepareAttachment(file, limit = MAX_CHAT_ATTACHMENT_BYTES) {
  if (!file?.size) return {valid:false, reason:'unreadable'};
  if (file.type?.startsWith('audio/')) {
    try {
      const { readAudio } = await import('../../../lib/audioImport.js');
      return { valid:true, file:await readAudio(file, limit) };
    } catch (e) { return { valid:false, reason:e.message === 'tooLarge' ? 'too_large':'mismatch' }; }
  }
  const inspected = await inspectChatAttachment(file, true);
  if (!inspected.valid) return inspected;
  if (!inspected.file.type.startsWith('image/')) return inspected;
  try {
    const { cleanPhoto } = await import('../../../lib/photoDraft.js');
    const photo = await cleanPhoto(inspected.file,limit);
    if (photo.size > limit) return {valid:false, reason:'too_large'};
    return inspectChatAttachment(photo);
  } catch (err) {
    return {valid:false, reason:err.message === 'tooLarge' ? 'too_large' : 'unreadable'};
  }
}
