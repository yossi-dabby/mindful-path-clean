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
  // The bundled font is loaded on export only. No remote fonts or OCR service.
  const [{ default: url }, { default: license }] = await Promise.all([
    import('../../../content/hebrew-forms/original-v02/fonts/DejaVuSans.ttf?inline'),
    import('../../../content/hebrew-forms/original-v02/fonts/LICENSE.txt?raw'),
  ]);
  pdf.addFileToVFS('DejaVuSans.ttf', url.split(',')[1]);
  pdf.addFont('DejaVuSans.ttf', 'DejaVuSans', 'normal');
  pdf.setFont('DejaVuSans', 'normal');
  pdf.addMetadata(license.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;'));
  const pageHeight = pdf.internal.pageSize.getHeight();
  for (const line of visibleLines(container)) {
    const baseline = (line.top + line.height * 0.8) * mmPerPx;
    const page = Math.min(pdf.getNumberOfPages(), 1 + Math.floor(baseline / pageHeight));
    pdf.setPage(page);
    pdf.setFontSize(line.size * mmPerPx * pdf.internal.scaleFactor);
    const width = pdf.getTextWidth(line.text);
    if (!width) continue;
    pdf.text(line.text, line.left * mmPerPx, baseline - (page - 1) * pageHeight, {
      renderingMode: 'invisible',
      horizontalScale: (line.right - line.left) * mmPerPx / width,
      isInputVisual: false, isOutputVisual: true, isInputRtl: line.rtl, isOutputRtl: false,
    });
  }
}
