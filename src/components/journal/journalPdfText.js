import { journalFont, license } from './journalFont';

// Keep the original canvas as the visual layer. The text layer is derived only
// from the sanitized, visible export, never from the source record or metadata.
function visibleLines(container) {
  const origin = container.getBoundingClientRect();
  const nodes = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  const lines = [];
  for (let node = nodes.nextNode(); node; node = nodes.nextNode()) {
    if (!node.data.trim()) continue;
    const style = getComputedStyle(node.parentElement);
    if (style.visibility !== 'visible') continue;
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
          top, left: rect.left - origin.left, right: rect.right - origin.left,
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

export async function addJournalText(pdf, container, mmPerPx) {
  const lines = visibleLines(container);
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
    pdf.text(text, line.left * mmPerPx, baseline - (page - 1) * pageHeight, {
      renderingMode: 'invisible',
      horizontalScale: (line.right - line.left) * mmPerPx / width,
      isInputVisual: false, isOutputVisual: true, isInputRtl: line.rtl, isOutputRtl: false,
    });
    added = true;
  }
  if (!added) throw new Error('No journal text could be indexed');
}
