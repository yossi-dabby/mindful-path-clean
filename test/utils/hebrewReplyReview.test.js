import { expect, it } from 'vitest';
import { normalizeAssistantMarkdown as normalize } from '../../src/components/utils/normalizeAssistantMarkdown.js';
import { reviewWorkday, workdayLimits } from '../../src/lib/workdayReview.js';
import { chatUiByLanguage } from '../../src/components/i18n/chatUiTranslations.js';

it('preserves a UTF-8 JSON response split inside each multibyte Hebrew letter through storage and display', async () => {
  const content = 'שאלה אחת שהיום קל לבדוק.';
  const bytes = new TextEncoder().encode(JSON.stringify({ content }));
  for (let i = 1; i < bytes.length; i++) {
    if ((bytes[i] & 192) !== 128) continue;
    const stream = new ReadableStream({
      start(controller) {
        controller.enqueue(bytes.slice(0, i));
        controller.enqueue(bytes.slice(i));
        controller.close();
      },
    });
    const received = await new Response(stream).json();
    expect(received.content).toBe(content);
    const restored = JSON.parse(JSON.stringify(received));
    expect(normalize(restored.content)).toBe(content);
  }
});

it('limits Hebrew fixes to verified words in ordinary assistant prose', () => {
  expect(normalize('אחת שה\uFFFDיום חשובה.')).toBe('אחת שהיום חשובה.');
  expect(normalize('זאת ההקלה המיידית הזו היא שלומדת אותך.')).toContain('ההקלה המיידית הזו מלמדת אותך.');
  expect(normalize('1. לבחור בוקר אחד יעד מרכזי ליום.')).toBe('1. בכל בוקר לבחור יעד מרכזי אחד ליום.');
  expect(normalize('זה דימיון. מה היא úאומרת?')).toBe('זה דמיון. מה היא אומרת?');
  for (const value of ['כת\uFFFDה', '״שה\uFFFDיום״', 'Davidשה\uFFFDיום', 'דוגמה "שה\uFFFDיום"', '[שה\uFFFDיום](https://example.org)', '> שה\uFFFDיום']) {
    expect(normalize(value)).toBe(value);
  }
});

it('checks declared bounds, coverage, overlap and eight-hour totals separately', () => {
  expect(reviewWorkday('יום עבודה של 8 שעות, 09:00–17:00\n08:50–14:45 עבודה\n15:00–17:00 סגירה')).toEqual(['bounds', 'gap', 'duration']);
  expect(reviewWorkday('09:00–12:00 עבודה\n11:55–17:00 פגישות')).toEqual(['overlap']);
  expect(reviewWorkday('יום עבודה של שמונה שעות\n09:00–14:45 עבודה\n14:45–15:00 הפסקה\n15:00–17:00 משימות')).toEqual([]);
  expect(reviewWorkday('One call at 09:00–10:00.')).toEqual([]);
});

it('checks only an explicit prior recommendation and accepts the corrected workday', () => {
  const prior = { role: 'assistant', content: 'לקבוע חלון אחד של 25–45 דקות לעבודה עמוקה.\nלקבץ משימות קטנות לחלון זמן אחד.' };
  const limits = workdayLimits(prior, 'תן דוגמה ליום עבודה');
  const plan = 'יום של 8 שעות\n- 9:00–10:30 עבודה עמוקה\n- 10:30–12:00 המשך עבודה מרוכזת\n- 12:00–13:00 חלון מקובץ\n- 13:00–14:30 עבודה עמוקה שנייה\n- 14:30–17:00 חלון מקובץ שני';
  expect(reviewWorkday(plan, limits)).toEqual(['focus', 'batch']);
  expect(reviewWorkday(plan, workdayLimits(prior, 'שנה את התכנית'))).toEqual([]);
  expect(reviewWorkday('יום של שמונה שעות\n09:00–09:40 עבודה עמוקה\n09:40–11:00 הפסקה\n11:00–12:00 משימות קטנות\n12:00–17:00 פגישות', limits)).toEqual([]);
});

it('provides every review message in every supported locale', () => {
  expect(new Set(Object.values(chatUiByLanguage).map(item => item.chat.review.bounds)).size).toBe(7);
  for (const lang of ['en', 'he', 'es', 'fr', 'de', 'it', 'pt']) {
    for (const code of ['bounds', 'overlap', 'gap', 'duration', 'focus', 'batch', 'clock', 'encoding']) {
      expect(chatUiByLanguage[lang].chat.review[code]).toBeTruthy();
    }
  }
});

it('repairs ordinary Hebrew next to protected links, code and quotations', () => {
  const keep = '[שה�יום](https://example.org) ״היא úאומרת״ \x60שה�יום\x60 André Jesús כת�ה';
  expect(normalize('היא úאומרת שה�יום יש פגישה. ' + keep)).toBe('היא אומרת שהיום יש פגישה. ' + keep);
});

it('recognizes the alternate one-window recommendation without inferring gaps from a malformed time', () => {
  const prior = { role: 'assistant', content: 'כדאי לעבוד בריכוז פעם אחת במשך 25 עד 45 דקות, ואת כל המשימות הקטנות לאסוף לפרק זמן יחיד ביום.' };
  const limits = workdayLimits(prior, 'תן דוגמה ללוח יום עבודה');
  const schedule = 'יום עבודה של שמונה שעות 09:00–17:00\n09:00–10:00 עבודה עמוקה\n10:00–10:30 משימות קטנות\n10.30–11:00 פגישות\n11:00–11:30 משימות קטנות\n11:30–17:00 פגישות';
  expect(reviewWorkday(schedule, limits)).toEqual(['focus', 'batch']);
  expect(reviewWorkday(schedule)).toEqual([]);
  expect(reviewWorkday(schedule.replace('10.30', '10:77'), limits)).toEqual(['clock']);
});

it('recognizes an explicit one-session range with a Hebrew maqaf and rejects unrelated estimates', () => {
  const content = 'אני מציע להקדיש לריכוז פעם אחת ביום בין 25 ל־45 דקות, ולאסוף את כל המשימות הקטנות לפרק זמן יחיד.';
  const limits = text => workdayLimits({ role: 'assistant', content: text }, 'העתק את לוח יום העבודה שלי');
  const plan = 'יום עבודה שמונה שעות 09:00–17:00\n09:00–10:00 עבודה עמוקה\n10:00–10:30 משימות קטנות\n10:30–11:00 פגישות\n11:00–11:30 משימות קטנות\n11:30–17:00 פגישות והפסקות';
  for (const separator of ['ל־', 'ל-', 'ל', 'ל–', 'ל ']) {
    expect(reviewWorkday(plan, limits(content.replace('ל־', separator)))).toEqual(['focus', 'batch']);
  }
  expect(limits(content.replace('פעם אחת', 'פעמיים')).focus).toBeNull();
  expect(limits(content.replace('לריכוז', 'לקריאה')).focus).toBeNull();
  expect(limits(content.replace('25 ל־45', '45 ל־25')).focus).toBeNull();
  expect(reviewWorkday('09:00–09:40 עבודה עמוקה\n09:40–10:00 משימות קטנות\n10:00–17:00 פגישות', limits(content))).toEqual([]);
});
