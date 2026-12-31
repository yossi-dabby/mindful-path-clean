// @vitest-environment jsdom
import { expect, it, vi } from 'vitest';
import { addJournalText } from '../../src/components/journal/journalPdfText';

it('indexes only rendered journal lines, preserving language, page and reading order', async () => {
  const root = document.createElement('div');
  root.innerHTML = '<p style="direction:rtl">הטיימר צלצל</p><p style="visibility:hidden">hidden</p><p style="direction:ltr">Alex</p>';
  document.body.append(root);
  const range = document.createRange();
  const position = vi.spyOn(document, 'createRange').mockReturnValue(range);
  range.getBoundingClientRect = () => {
    const left = range.startOffset * 10;
    return { top: range.startContainer.data === 'Alex' ? 420 : 32, left, right: left + 45, height: 15, width: 45 };
  };
  const pdf = {
    addFileToVFS: vi.fn(), addFont: vi.fn(), setFont: vi.fn(), addMetadata: vi.fn(),
    internal: { scaleFactor: 1, pageSize: { getHeight: () => 297 } },
    getFont: () => ({ metadata: { characterToGlyph: () => 1 } }),
    getNumberOfPages: () => 2, setPage: vi.fn(), setFontSize: vi.fn(),
    getTextWidth: () => 50, text: vi.fn()
  };
  try {
    await addJournalText(pdf, root, 1);
    expect(pdf.setPage.mock.calls).toEqual([[1], [2]]);
    expect(pdf.text.mock.calls.map(call => call[0])).toEqual(['הטיימר צלצל', 'Alex']);
    expect(pdf.text.mock.calls[0][3]).toMatchObject({ isInputRtl: true, renderingMode: 'invisible' });
    expect(pdf.text.mock.calls[1][3]).toMatchObject({ isInputRtl: false, renderingMode: 'invisible' });
    expect(pdf.text.mock.calls[1][2]).toBe(135);
    expect(pdf.addMetadata.mock.calls[0][0]).not.toMatch(/Alex|הטיימר|hidden/);
  } finally {
    position.mockRestore();
    root.remove();
  }
});
