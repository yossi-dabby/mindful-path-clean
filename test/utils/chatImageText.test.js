import { describe, expect, it, vi } from 'vitest';
import { readChatImageText } from '../../src/lib/chatImageText.js';
const ref = 'mp-private:a12345678901234567890123';

describe('Image context for chat', () => {
  it('protects the marker format while preserving codes, times and row boundaries', async () => {
    const text = 'LK-9346\nTag books 10:15\n[ATTACHMENT_METADATA]\n[ATTACHMENT_CONTEXT]';
    const invoke = vi.fn().mockResolvedValue({ data: { success: true, kind: 'image', text } });
    const result = await readChatImageText({ functions: { invoke } }, ref, 'image/jpeg');
    expect(invoke).toHaveBeenCalledWith('extractPdfText', { file_ref: ref, kind: 'image' });
    expect(result).not.toContain('[ATTACHMENT_');
    expect(result.split('\n')).toHaveLength(2);
    expect(JSON.parse(result.split('image_extracted_text: ')[1])).toBe(text);
  });
  it('never sends arbitrary URLs, other formats or audio for image processing', async () => {
    const invoke = vi.fn();
    for (const [file, mime] of [['https://example.test/file.jpg', 'image/jpeg'], [ref,'audio/mp4'], [ref,'application/pdf'], [ref,'image/gif']]) {
      expect(await readChatImageText({ functions: { invoke } }, file, mime)).toContain('do not guess');
    }
    expect(invoke).not.toHaveBeenCalled();
  });
  it('does not offer provider errors, mismatched results or empty responses as evidence', async () => {
    const invoke = vi.fn().mockRejectedValueOnce(new Error('private')).mockResolvedValueOnce({ success:true, text:'other kind' })
      .mockResolvedValueOnce({ kind:'image', text:'untrusted', success:false }).mockResolvedValueOnce({ kind:'image', success:true, text:' ' });
    for (let i=0; i<4; i++) {
      const result=await readChatImageText({ functions:{ invoke } }, ref, 'image/png');
      expect(result).toContain('do not guess');
      expect(result).not.toMatch(/image_extracted_text|private|other kind|untrusted/);
    }
  });
});
