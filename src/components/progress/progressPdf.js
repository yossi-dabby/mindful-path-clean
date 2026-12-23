import { jsPDF } from 'jspdf';
import { getAppFormattingLocale } from '../i18n/appLocale';

// Browser text shaping keeps both Hebrew and Latin diacritics intact offline.
// Rasterize just this summary, never a screenshot of the user's progress page.
export function progressPdf({ locale, copy, report, latest, rows }) {
  const canvas = document.createElement('canvas');
  canvas.width = 1240;
  canvas.height = 1754;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');
  const rtl = locale === 'he';
  const lang = getAppFormattingLocale(locale);
  const number = new Intl.NumberFormat(lang);
  const date = new Intl.DateTimeFormat(lang, { dateStyle: 'long' });
  const write = (text, y, size, color, bold = false, end = false) => {
    ctx.fillStyle = color;
    ctx.font = (bold ? 'bold ' : '') + size + 'px sans-serif';
    ctx.direction = end || !rtl ? 'ltr' : 'rtl';
    const right = rtl !== end;
    ctx.textAlign = right ? 'right' : 'left';
    ctx.fillText(text, right ? 1140 : 100, y, end ? 175 : 857);
  };
  const accent = '#086c66';
  const ink = '#183e3b';
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#e7f4ef';
  ctx.fillRect(0, 0, canvas.width, 305);
  write('Mindful Path', 95, 36, accent, true);
  write(report.title, 185, 62, ink, true);
  write(date.format(new Date()), 248, 30, ink);
  write(report.activity, 403, 36, accent, true);
  const row = ([name, value], y) => {
    ctx.fillStyle = '#dcece7';
    ctx.fillRect(100, y + 30, 1040, 2);
    write(name, y, 32, ink);
    write(value, y, 36, accent, true, true);
  };
  rows.forEach(([name, count], i) => row([name, number.format(count)], 490 + i * 91));
  if (latest) {
    write(copy.outcomeTitle, 1190, 36, accent, true);
    write(date.format(new Date(latest.recordedAt)), 1240, 29, ink);
    ['wellbeing', 'distress', 'functioning'].forEach((key, i) => {
      row([copy[key], number.format(latest[key]) + '/10'], 1326 + i * 85);
    });
  }
  ctx.font = '26px sans-serif';
  let line = '';
  let y = 1600;
  for (const word of copy.outcomeDisclaimer.split(' ')) {
    const next = (line + ' ' + word).trim();
    if (ctx.measureText(next).width > 850) {
      write(line, y, 26, ink);
      y += 36;
      line = word;
    } else line = next;
  }
  write(line, y, 26, ink);
  const pdf = new jsPDF({ unit: 'mm', format: 'a4' });
  pdf.addImage(canvas.toDataURL('image/png'), 'PNG', 0, 0, 210, 297, undefined, 'FAST');
  return pdf;
}
