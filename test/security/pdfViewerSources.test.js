import { describe, expect, it, vi } from 'vitest';
import { getFormOpenUrl, resolvePdfViewerFileParam } from '../../src/components/chat/utils/formFileUrls.js';
import { resolveWorksheetFileUrl } from '../../src/components/chat/utils/worksheetFileResolver.js';

const reference = 'mp-private:1234567890abcdef12345678';
describe('PDF viewer source policy', () => {
  it.each(['/forms/he/טופס לדוגמה.pdf', '/forms/en/form.pdf#page=1', reference])('preserves a generated link for %s', source => {
    const link = new URL(getFormOpenUrl(source), 'https://app.example.test');
    expect(link.pathname).toBe('/pdf-viewer');
    const ref = resolvePdfViewerFileParam(link.searchParams.get('file'));
    expect(ref).toBe(source.startsWith('/') ? encodeURI(source) : source);
  });
  it.each(['', '/other/document.pdf','https://files.example.test/forms/sample.pdf',
    'https://files.example.test/sample.pdf', '//files.example.test/forms/sample.pdf',
    '/forms/catalog?filename=sample.pdf', '/forms/manual.txt', 'mp-private:invalid', '/private/sample.pdf',
    '/forms/../other/file.pdf', '12345678-1234-1234-1234-123456789012'])('rejects unsupported input %s', source => {
    expect(resolvePdfViewerFileParam(source)).toBeNull();
  });

  it('resolves a private reference through the owned-file service on every use', async () => {
    const ref = resolvePdfViewerFileParam(reference);
    const invoke = vi.fn()
      .mockResolvedValueOnce({data:{file_ref:reference,file_url:'https://files.example.test/one.pdf'}})
      .mockRejectedValueOnce(new Error('no longer accessible'));
    const options = { functions:{ invoke } };
    await expect(resolveWorksheetFileUrl(ref, options)).resolves.toMatchObject({url:'https://files.example.test/one.pdf'});
    await expect(resolveWorksheetFileUrl(ref, options)).rejects.toThrow('no longer accessible');
    expect(invoke).toHaveBeenCalledTimes(2);
    expect(invoke).toHaveBeenCalledWith('uploadAttachment', {action:'resolve',file_ref:reference});
  });
});
