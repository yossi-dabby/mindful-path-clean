import { it, expect } from 'vitest';
import { jsPDF } from 'jspdf';
import { journalStructure } from '../../src/components/journal/journalPdfStructure.js';

it('maps wrapped content and independent page IDs on repeated PDF writes', async () => {
  const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const pdf = new jsPDF({ compress: true });
  const tags = journalStructure(pdf, { lang: 'he' });
  const body = { type: 'body' };
  const row = (block, text, y) => tags.mark(block, text, () => pdf.text(text, 20, y));
  row({ type: 'title' }, 'Journal', 10);
  row(body, 'First', 25);
  row(body, 'Second', 40);
  pdf.addPage();
  row({ type: 'label' }, 'Evidence', 10);
  row({ type: 'body' }, 'Example', 25);
  tags.finish();
  for (let pass = 0; pass < 2; pass++) {
    const doc = await getDocument({ data: new Uint8Array(pdf.output('arraybuffer')), isEvalSupported: false }).promise;
    try {
      expect(await doc.getMarkInfo()).toMatchObject({ Marked: true });
      expect((await doc.getMetadata()).info.Language).toBe('he');
      for (let i = 1; i <= 2; i++) {
        const page = await doc.getPage(i);
        const root = await page.getStructTree();
        const fields = root.children[0].children.filter(Boolean);
        expect(fields.map(item => item.role)).toEqual([i === 1 ? 'H1' : 'H2', 'P']);
        const refs = fields.flatMap(item => item.children.map(run => run.id));
        const { items } = await page.getTextContent({ includeMarkedContent: true });
        expect(refs).toEqual(items.filter(item => item.id).map(item => item.id));
        expect(refs.length).toBe(i === 1 ? 3 : 2);
      }
    } finally { await doc.destroy(); }
  }
});
