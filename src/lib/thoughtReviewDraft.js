// No searches, writes or model calls. Only the member's own text can supply
// literal answers. Avoid combining different incidents, revisions or files.
const labels = {
  situation: /^(?:מצב|מה קרה|situation)\s*[:–—-]\s*/iu,
  automatic_thoughts: /^(?:מחשבה אוטומטית|automatic thought)\s*[:–—-]\s*|^(?:חשבתי|i thought)\s+(?:[:–—-]\s*)?/iu,
  evidence_for: /^(?:בעד(?: המחשבה)?|ראיה תומכת|ראיות תומכות|ראיות בעד(?: המחשבה)?|evidence for(?: the thought)?|supporting evidence)\s*[:–—-]\s*/iu,
  evidence_against: /^(?:נגד(?: המחשבה)?|נגדה|ראיה סותרת|ראיות סותרות|ראיות נגד(?: המחשבה)?|evidence against(?: the thought)?|contradicting evidence)\s*[:–—-]\s*/iu,
  balanced_thought: /^(?:מחשבה מאוזנת|מחשבה חלופית|balanced thought|alternative thought)\s*[:–—-]\s*/iu,
  feelings: /^(?:הרגשתי|i felt)\s+/iu,
  practice: /^(?:הסכמתי לתרגל|i agreed to practi[cs]e)\s+/iu,
  criterion: /^(?:אדע שסיימתי כש|i(?:’ll|'ll| will) know (?:i(?:’m|'m| am) done|i(?:’ve|'ve| have) finished) when )/iu,
};
const valid = text => Boolean(text && text.length <= 300 && /[a-zא-ת]/iu.test(text) && !/[<>]|[:–—]|\s-\s/u.test(text));
const literalThought = /^(?:חשבתי|i thought)\s+[^:–—-]/iu;
const decline = /^(?:לא הסכמתי לתרגל|לא אתרגל|ביטלתי את התרגול|i (?:did not|didn['’]t) agree to practi[cs]e|i (?:will not|won['’]t|decided not to) practi[cs]e|i cancell?ed (?:the |my )?practice)(?:\s|[.,!?]|$)/iu;
const withdrawal = /^(?:התחרטתי|חזרתי בי|i changed my mind)(?:[.!]?)$/iu;

function answerBlocks(source) {
  const blocks = [];
  let current = '';
  // Retain the original punctuation and whitespace between sentences. Only a
  // new field or decision ends a prose answer, not every full stop.
  const parts = source.split(/((?<=[.!?])\s+|[\r\n;]+)/u);
  for (let i = 0; i < parts.length; i += 2) {
    const part = parts[i].trim();
    if (!part) continue;
    const startsField = Object.values(labels).some(label => label.test(part));
    if (current && (startsField || decline.test(part) || withdrawal.test(part) ||
      labels.practice.test(current) || labels.feelings.test(current) || decline.test(current) || withdrawal.test(current))) {
      blocks.push(current);
      current = '';
    }
    current += (current ? parts[i - 1] : '') + part;
  }
  if (current) blocks.push(current);
  return blocks.map(block => block.replace(/\.$/u, ''));
}

function singleAnswer(clauses, label) {
  const hits = clauses.filter(part => label.test(part));
  if (hits.length !== 1) return hits.length ? null : undefined;
  const answer = hits[0].replace(label, '').trim();
  return valid(answer) ? answer : undefined;
}

function practice(answer, criterion) {
  const match = answer?.match(/^(.+?)\s+(?:במשך|למשך|for)\s+(\d{1,3})\s+(?:דקות|minutes?)$/iu);
  if (!match || !Number(match[2]) || !valid(match[1])) return null;
  const task = /^[א-ת]/u.test(answer) ? 'לתרגל ' + match[1] : 'Practice ' + match[1];
  return { task, duration_minutes: Number(match[2]), user_committed: true, success_criteria: criterion || null };
}

function readFeeling(answer) {
  const match = answer?.match(/^(חרדה|anxiety|anxious)\s+(\d{1,2})(?:\s+(?:מתוך|out of)\s+|\s*\/\s*)10(?:\s+(?:וגם|and(?: also)?)\s+(.+))?$/iu);
  if (!match || Number(match[2]) > 10 || (match[3] && !/^[\p{L} ]{1,32}$/u.test(match[3]))) return null;
  return { emotions: [match[1], match[3]].filter(Boolean), emotion_ratings: { anxiety: Number(match[2]) } };
}

export function thoughtReviewDraft(record, messages, locale) {
  if (!['he', 'en'].includes(locale) || !Array.isArray(messages)) return record;
  const members = messages.filter(turn => turn?.role === 'user');
  if (members.length !== 1) return record;
  const [member] = members;
  if (typeof member.content !== 'string' || member.metadata?.attachment || member.attachment || member.file_urls?.length) return record;
  const source = member.content.trim();
  if (locale === 'en' && /[א-ת]/u.test(source)) return record;
  const clauses = answerBlocks(source);
  const answers = Object.fromEntries(Object.entries(labels).map(([key, label]) => [key, singleAnswer(clauses, label)]));
  const thoughtIndex = clauses.findIndex(part => labels.automatic_thoughts.test(part));
  const explicit = answers.automatic_thoughts && (answers.feelings || answers.evidence_for || answers.evidence_against || answers.balanced_thought);
  const first = clauses[0];
  const context = answers.situation || (explicit && thoughtIndex === 1 && valid(first) &&
    !Object.values(labels).some(label => label.test(first)) ? first : '');
  if (!record?.situation?.trim() && !(explicit && context)) return record;

  const draft = { ...record };
  if (context) draft.situation = context;
  if (answers.automatic_thoughts !== undefined) {
    const original = clauses[thoughtIndex];
    draft.automatic_thoughts = answers.automatic_thoughts && literalThought.test(original)
      ? original : answers.automatic_thoughts || '';
  }
  for (const key of ['evidence_for', 'evidence_against', 'balanced_thought']) {
    if (answers[key] && (explicit || !draft[key]?.trim?.())) draft[key] = answers[key];
    if (explicit && answers[key] === null) draft[key] = '';
  }
  const feelings = readFeeling(answers.feelings);
  if (feelings) Object.assign(draft, feelings);
  const task = practice(answers.practice, answers.criterion);
  const agreedAt = clauses.findIndex(part => labels.practice.test(part));
  const revoked = clauses.some((part, index) => index > agreedAt && (decline.test(part) ||
    (agreedAt >= 0 && withdrawal.test(part) &&
      (index === agreedAt + 1 || labels.criterion.test(clauses[index - 1])))));
  if (revoked || answers.practice === null) draft.homework = [];
  else if (task) draft.homework = [task];

  // Outside a structured narrative, retain only a matching leading reference.
  const prefix = source.match(/^([A-Z]{2,8}(?:[-_][A-Za-z0-9]{1,12}|\d{2,10})?)\s+([א-ת]+\s+[א-ת]+)(?=\s|[.,!?]|$)/u);
  if (prefix && draft.situation.trimStart().startsWith(prefix[2]) &&
      !draft.situation.toUpperCase().includes(prefix[1].toUpperCase())) {
    draft.situation = prefix[1] + ' ' + draft.situation.trimStart();
  }
  return draft;
}
