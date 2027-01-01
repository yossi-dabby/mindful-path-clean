import { journalStructure } from './journalPdfStructure';
import { journalFont, license } from './journalFont';

// Keep the original canvas as the visual layer. The text layer is derived only
// from the sanitized, visible export, never from the source record or metadata.
function blockType(el) {
  const header = el.closest('header');
  if (header) return header.firstElementChild === el ? 'title' : 'subtitle';
  if (el.closest('footer')) return 'footer';
  return el.closest('section')?.firstElementChild === el ? 'label' : 'body';
}

function visibleLines(container) {
  const origin = container.getBoundingClientRect();
  const nodes = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  const lines = [];
  for (let node = nodes.nextNode(); node; node = nodes.nextNode()) {
    if (!node.data.trim()) continue;
    const style = getComputedStyle(node.parentElement);
    if (style.visibility !== 'visible') continue;
    const block = { type: blockType(node.parentElement) };
    let line;
    // Measuring whole words keeps mixed-direction runs in logical order.
    for (const word of node.data.matchAll(/\S+/gu)) {
      range.setStart(node, word.index);
      range.setEnd(node, word.index + word[0].length);
      const rect = range.getBoundingClientRect();
      if (!rect.width || !rect.height) continue;
      const top = rect.top - origin.top;
      if (!line || Math.abs(line.top - top) > 1) {
        line = {
          block, top, left: rect.left - origin.left, right: rect.right - origin.left,
          height: rect.height, size: parseFloat(style.fontSize), text: word[0],
          rtl: style.direction === 'rtl',
        };
        lines.push(line);
      } else {
        line.text += ' ' + word[0];
        line.left = Math.min(line.left, rect.left - origin.left);
        line.right = Math.max(line.right, rect.right - origin.left);
      }
    }
  }
  return lines;
}

async function embedFont(pdf, lines) {
  // Hebrew and the six Latin-script UI languages must work even if the separate
  // full-font asset is missing or offline. Keep broader script coverage online.
  let font = journalFont;
  if (lines.some(line => /[^\u0020-\u017f\u0300-\u036f\u0590-\u05ff\u2000-\u206f\u20aa\u20ac\u2212\ufb1d-\ufb4f]/u.test(line.text))) {
    try {
      const { default: url } = await import('../../../content/hebrew-forms/original-v02/fonts/DejaVuSans.ttf?inline');
      if (url.startsWith('data:') && url.includes(';base64,')) font = url.split(',')[1];
    } catch {
      // Continue with the local subset. The canvas keeps every visible symbol.
    }
  }
  pdf.addFileToVFS('JournalSans.ttf', font);
  pdf.addFont('JournalSans.ttf', 'JournalSans', 'normal');
  pdf.setFont('JournalSans', 'normal');
  const glyphs = pdf.getFont().metadata;
  if (!glyphs?.characterToGlyph?.(0x05d0) || !glyphs.characterToGlyph(65)) {
    throw new Error('Journal font unavailable');
  }
  pdf.addMetadata(license.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;'));
  return glyphs;
}

// Prefer actual selectable text, independent of browser Range geometry and
// canvas resolution. Use only the typed, sanitized journal export layout.
export async function writeJournalPages(pdf, container) {
  const article = container.querySelector('article');
  if (!article) throw new Error('Unexpected journal layout');
  const blocks = [];
  const walker = document.createTreeWalker(article, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const el = node.parentElement;
    const style = getComputedStyle(el);
    if (!node.data.trim() || style.visibility !== 'visible' || !el.getClientRects().length) continue;
    const type = blockType(el);
    blocks.push({ type, text: node.data.trim(), rtl: style.direction === 'rtl' });
  }
  if (!blocks.length) throw new Error('Empty journal export');
  const glyphs = await embedFont(pdf, blocks);
  // Don't lose characters (for example emoji). Preserve the visual original
  // and add a search layer instead if the bundled typeface cannot print them.
  for (const block of blocks) {
    if (Array.from(block.text).some(c => !/\s/u.test(c) && (c.length > 1 || !glyphs.characterToGlyph(c.charCodeAt(0))))) {
      throw new Error('Use visual journal layout');
    }
  }
  const tags = journalStructure(pdf, article);
  const margin = 16;
  const width = pdf.internal.pageSize.getWidth() - margin * 2;
  const bottom = pdf.internal.pageSize.getHeight() - margin;
  let y = margin;
  const rtlPage = article.dir === 'rtl';
  const sizes = { title: 17, subtitle: 10, label: 11, body: 12, footer: 9 };
  for (const block of blocks) {
    const { type, text, rtl } = block;
    const size = sizes[type];
    const step = size * 1.5 / pdf.internal.scaleFactor;
    const header = type === 'title' || type === 'subtitle';
    const label = type === 'label';
    pdf.setFontSize(size);
    const rows = pdf.splitTextToSize(text, width - 10);
    if (label || type === 'footer') y += 4;
    for (const [index, row] of rows.entries()) {
      if (y + step + (label && index === rows.length - 1 ? 7 : 0) > bottom) {
        pdf.addPage();
        y = margin;
      }
      if (header || label) {
        pdf.setFillColor(header ? '#205c53' : '#e6f4f1');
        pdf.internal.write?.('/Artifact BMC');
        pdf.rect(margin, y, width, step + 0.1, 'F');
        pdf.internal.write?.('EMC');
      }
      pdf.setTextColor(header ? '#ffffff' : label ? '#16443c' : '#293a38');
      if (row) tags.mark(block, row, () => pdf.text(row, rtlPage ? margin + width - 5 : margin + 5, y + step * 0.73, {
        align: rtlPage ? 'right' : 'left',
        isInputVisual: false, isOutputVisual: true, isInputRtl: rtl, isOutputRtl: false,
      }));
      y += step;
    }
    if (label) y += 1;
  }
  tags.finish();
}

export async function addJournalText(pdf, container, mmPerPx) {
  const lines = visibleLines(container);
  const glyphs = await embedFont(pdf, lines);
  const tags = journalStructure(pdf, container.querySelector('article'));
  // In the visual fallback the existing page commands paint only the
  // flattened canvas. Exclude it from reading order once text is available.
  const canvases = pdf.internal.pages?.map(page => page?.length);
  const pageHeight = pdf.internal.pageSize.getHeight();
  let added = false;
  for (const line of lines) {
    // A missing glyph can stop jsPDF from encoding the rest of a line.
    const text = Array.from(line.text, char =>
      char.length === 1 && glyphs.characterToGlyph(char.charCodeAt(0)) ? char : ' '
    ).join('').replace(/ +/g, ' ').trim();
    if (!text) continue;
    const baseline = (line.top + line.height * 0.8) * mmPerPx;
    const page = Math.min(pdf.getNumberOfPages(), 1 + Math.floor(baseline / pageHeight));
    pdf.setPage(page);
    pdf.setFontSize(line.size * mmPerPx * pdf.internal.scaleFactor);
    const width = pdf.getTextWidth(text);
    if (!width) continue;
    tags.mark(line.block, line.text, () => pdf.text(text, line.left * mmPerPx, baseline - (page - 1) * pageHeight, {
      renderingMode: 'invisible',
      horizontalScale: (line.right - line.left) * mmPerPx / width,
      isInputVisual: false, isOutputVisual: true, isInputRtl: line.rtl, isOutputRtl: false,
    }));
    added = true;
  }
  if (!added) throw new Error('No journal text could be indexed');
  tags.finish();
  canvases?.forEach((length, index) => {
    if (!length || !index) return;
    pdf.internal.pages[index].splice(length, 0, 'EMC');
    pdf.internal.pages[index].unshift('/Artifact BMC');
  });
}
