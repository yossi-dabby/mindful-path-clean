// Review only explicit, same-day Hebrew work schedules. Never invent a plan
// or rewrite quoted times. Carry numeric constraints across one exchange only.
const clock = /(?:^|[^\d])([01]?\d|2[0-3])[:.]([0-5]\d)\s*[-–—־]\s*([01]?\d|2[0-3])[:.]([0-5]\d)(?!\d)/u;
const asMinutes = (hour, minute) => Number(hour) * 60 + Number(minute);
function span(line) {
  const match = clock.exec(line);
  if (!match) return null;
  return { start: asMinutes(match[1], match[2]), end: asMinutes(match[3], match[4]) };
}

export function workdayLimits(previous, request) {
  if (previous?.role !== 'assistant' || typeof previous.content !== 'string' ||
      typeof request !== 'string' || !/(?:דוגמ|לוח|לו.?ז|תכני?ת|יום עבודה)/u.test(request) ||
      /(?:במקום|שנה את|לשנות|להתעלם|תוותר|ללא התחשבות)/u.test(request)) return null;
  const text = previous.content.replaceAll('*', '');
  // Keep the range next to an explicit single focus session. An unrelated
  // estimate elsewhere in the same answer is not a constraint on the plan.
  const normalized = text.replace(/בין (\d{1,3})\s+ל[־–—-]?\s*(\d{1,3})(?=\s+דקות)/gu, '$1–$2');
  const focus = /חלון (?:ה)?ריכוז (?:אחד|יחיד) (?:ביום )?(?:של |במשך )?(\d{1,3})\s*(?:[-–—־]|עד)\s*(\d{1,3})\s+דקות/u.exec(normalized)
    || /חלון אחד (?:של )?(\d{1,3})\s*(?:[-–—־]|עד)\s*(\d{1,3})\s+דקות לעבודה עמוקה/u.exec(normalized)
    || /(?:להקדיש לריכוז|לעבוד בריכוז|עבודה מרוכזת|עבודה עמוקה) פעם אחת (?:ביום )?(?:במשך |של )?(\d{1,3})\s*(?:[-–—־]|עד)\s*(\d{1,3})\s+דקות/u.exec(normalized);
  return {
    focus: focus && Number(focus[1]) > 0 && Number(focus[1]) <= Number(focus[2])
      ? [Number(focus[1]), Number(focus[2])] : null,
    singleBatch: /משימות (?:ה)?קטנות[^\n.]{0,100}[בל](?:חלון|פרק) (?:זמן )?(?:אחד|יחיד)(?:[\s,.]|$)/u.test(text),
  };
}

// A copied schedule in the request can contain many intervals. Only a
// separate heading or explicit day request can establish bounds.
function declaredDay(text) {
  if (typeof text !== 'string') return null;
  for (const line of text.replaceAll('*', '').split('\n')) {
    const match = clock.exec(line);
    if (!match) continue;
    if (/^\s*(?:(?:[-•–]|\d+[.)])\s*)?\d{1,2}[:.]/u.test(line)) break;
    const label = line.slice(0, match.index + 1).trim();
    if (/(?:יום (?:ה)?עבודה|שעות (?:ה)?עבודה|יום של|לוח|לו.?ז|היום|טווח היום|תכני?ת)/u.test(label) &&
        !/(?:פגיש|הפסק|משימ|חלון|שיחת|ריכוז|עבודה עמוקה)/u.test(label) &&
        !clock.test(line.slice(match.index + match[0].length))) return span(line);
  }
  return null;
}

export function reviewWorkday(text, limits, request) {
  if (typeof text !== 'string' || !/[:.]/u.test(text) || !/[א-ת]/u.test(text) ||
    !/(?:עבודה|פגישות|משימות)/u.test(text) || /~~~|^\s*>/mu.test(text) || text.includes(String.fromCharCode(96))) return [];
  const lines = text.replaceAll('*', '').split('\n');
  const slots = [];
  let malformed = false;
  const header = [];
  for (const line of lines) {
    const times = span(line);
    const row = /^\s*(?:(?:[-•–]|\d+[.)]\s)\s*)?\d{1,2}[:.]\S*\s*[-–—־]/u.test(line);
    if (!row) {
      if (!slots.length) header.push(line);
    } else if (times && times.end >= times.start) {
      slots.push({ ...times, line });
    } else {
      malformed = true;
    }
  }
  // Never calculate totals or gaps from a partially recognized timetable.
  if (malformed && slots.length) return ['clock'];
  if (slots.length < 2) return [];
  const heading = header.join(' ');
  const day = declaredDay(request) || declaredDay(header.join('\n'));
  const issues = [];
  if (day && day.end > day.start &&
    (slots[0].start !== day.start || slots.at(-1).end !== day.end)) issues.push('bounds');
  if (slots.some((slot, i) => i && slot.start > slots[i - 1].end)) issues.push('gap');
  if (slots.some((slot, i) => slot.start === slot.end || (i && slot.start < slots[i - 1].end))) issues.push('overlap');
  if (/(?:8|שמונה)\s+שעות/u.test(heading) &&
    slots.reduce((n, slot) => n + slot.end - slot.start, 0) !== 480) issues.push('duration');
  if (limits?.focus) {
    const focus = slots.filter(slot => /עבודה עמוקה|עבודה מרוכזת|עבודה בריכוז|חלון (?:ה)?ריכוז|המשך עבודה מרוכזת/u.test(slot.line));
    const [min, max] = limits.focus;
    if (focus.length > 1 || focus.some(slot => slot.end - slot.start < min || slot.end - slot.start > max)) issues.push('focus');
  }
  if (limits?.singleBatch && slots.filter(slot => /משימות (?:ה)?קטנות|מקובץ|מיילים,?\s*טלפונים/u.test(slot.line)).length > 1) issues.push('batch');
  return issues;
}
