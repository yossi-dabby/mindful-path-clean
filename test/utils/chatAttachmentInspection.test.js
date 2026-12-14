import { describe, expect, it } from 'vitest';
import { inspectChatAttachment } from '../../src/components/chat/utils/fileValidation.js';

describe('chat attachment routing', () => {
  const png = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
  const inspect = (data, name, type) => inspectChatAttachment(new File([data], name, { type }));
  it('classifies camera exports, genuine PDFs and generic files', async () => {
    expect((await inspect(png, 'photo.PNG', '')).file.type).toBe('image/png');
    expect((await inspect(png, 'camera', 'image/png')).file.type).toBe('image/png');
    expect((await inspect('%PDF-1.7', 'ok.pdf', 'application/pdf')).valid).toBe(true);
    expect((await inspect('notes', 'a.txt', 'text/plain')).valid).toBe(true);
  });
  it('rejects conflicting document and image declarations before an upload', async () => {
    for (const result of [
      await inspect(png, 'photo.pdf', 'application/pdf'),
      await inspect(png, 'photo.png', 'application/pdf'),
      await inspect('%PDF-1.7', 'photo.jpg', 'image/jpeg'),
      await inspect('', 'photo.jpg', 'image/jpeg'),
    ]) expect(result.valid).toBe(false);
  });
});
