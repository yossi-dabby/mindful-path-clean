// No searches, writes or model calls. Only the member's own text can supply
// literal answers. Avoid combining different incidents, revisions or files.
const labels = {
  situation: /^(?:מצב|מה קרה|situation)\s*[:–—-]\s*/iu,
  automatic_thoughts: /^(?:מחשבה אוטומטית|automatic thought)\s*[:–—-]\s*|^(?:חשבתי|i thought)\s+(?:[:–—-]\s*)?/iu,
  evidence_for: /^(?:מה שתומך במחשבה (?:הוא ש|זה ש)|what supports (?:this|my) thought is (?:that )?)|^(?:בעד(?: המחשבה)?|ראיה תומכת|ראיות תומכות|ראיות בעד(?: המחשבה)?|evidence for(?: the thought)?|supporting evidence)\s*[:–—-]\s*/iu,
  evidence_against: /^(?:(?:מצד שני|on the other hand),\s+)|^(?:נגד(?: המחשבה)?|נגדה|ראיה סותרת|ראיות סותרות|ראיות נגד(?: המחשבה)?|evidence against(?: the thought)?|contradicting evidence)\s*[:–—-]\s*/iu,
  balanced_thought: /^(?:המחשבה המאוזנת שלי היא ש|my balanced thought is (?:that )?)|^(?:מחשבה מאוזנת|מחשבה חלופית|balanced thought|alternative thought)\s*[:–—-]\s*/iu,
  feelings: /^(?:הרגשתי|i felt)\s+/iu,
  intensity: /^(?:(?:תיקון|correction)[:,]\s*)?(?:(?:(?:בסך הכול|הייתי מדרג את|אם לדרג את) )?(?:עוצמת הרגש(?: הכללית| שלי)?|עוצמה (?:כללית|רגשית))(?: הייתה| היתה| היא|, אז)?|(?:i (?:would )?rate )?(?:the intensity of my emotions|(?:my |the )?(?:overall |general )?(?:emotion |emotional )?intensity)(?: was(?: a)?| is| at)?)(?=\s|[:–—])/iu,
  practice: /^(?:(?:הסכמתי|התחייבתי) לתרגל|i (?:agreed to|will) practi[cs]e)\s+/iu,
  criterion: /^(?:אדע שסיימתי כש|i(?:’ll|'ll| will) know (?:i(?:’m|'m| am) done|i(?:’ve|'ve| have) finished) when )/iu,
};
const valid = text => Boolean(text && text.length <= 300 && /[a-zא-ת]/iu.test(text) && !/[<>]|[:–—]|\s-\s/u.test(text));
const literalThought = /^(?:חשבתי|i thought)\s+[^:–—-]/iu;
const decline = /^(?:לא הסכמתי לתרגל|לא אתרגל|ביטלתי את התרגול|i (?:did not|didn['’]t) agree to practi[cs]e|i (?:will not|won['’]t|decided not to) practi[cs]e|i cancell?ed (?:the |my )?practice)(?:\s|[.,!?]|$)/iu;
// A short reversal is scoped to the immediately preceding decision.
// Cancelling a meeting or declining another activity is not a reversal.
const withdrawal = /^(?:(?:בעצם|למעשה|actually)[, ]+)?(?:התחרטתי|חזרתי בי|אני חוזר(?:ת)? בי|(?:אני מבטל(?:ת)?|ביטלתי) את ההתחייבות|לא אעשה (?:את זה|זאת)|לא|i changed my mind|i take (?:it|that) back|i (?:withdraw|withdrew) my commitment|i (?:decided against|cancelled|canceled) it|i retract that|i (?:will not|won['’]t)(?: do (?:it|that))?|never mind|no)(?:[.!]?)$/iu;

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

// A model suggestion is never evidence of the member's decision. Only a
// literal single action or the member's selection in review can set a flag.
function unconfirmed(record) {
  if (!Array.isArray(record?.homework)) return record;
  const homework = record.homework.map(item => {
    if (!item || typeof item !== 'object') return item;
    const task = { ...item, user_committed: false };
    delete task.completed;
    return task;
  });
  return { ...record, homework };
}

const performed = /^(?:ו?(?:כבר )?(?:ביצעתי|תרגלתי|השלמתי)\s+|(?:and )?i (?:already )?(?:did|completed|practi[cs]ed)\s+)/iu;

const uncertainAction = /(?:^|[^\p{L}])(?:אם|אולי|אבל|אלא|בתנאי|כשאוכל|לא|ללא|בלי|שום|אף|במשך|למשך|if|unless|provided|assuming|maybe|possibly|but|not|no|none|never|nothing|neither|zero|without|for)(?!\p{L})/iu;

function practice(answer, criterion, done = false) {
  if (!answer) return null;
  const timed = answer.match(/^(.+?)\s+(?:במשך|למשך|for)\s+(\d{1,3})\s+(?:דקות|minutes?)$/iu);
  const name = timed ? timed[1] : answer;
  if (!valid(name) || /[0-9?!,;.]/u.test(name) || uncertainAction.test(name)) return null;
  if (timed && !Number(timed[2])) return null;
  const duration = timed ? { duration_minutes: Number(timed[2]) } : {};
  if (done) return { task: name, ...duration, completed: true, user_committed: false };
  const task = /^[א-ת]/u.test(answer) ? 'לתרגל ' + name : 'Practice ' + name;
  return { task, ...duration, user_committed: true, success_criteria: criterion || null };
}

function completedPractice(source) {
  const actions = source.split(/[.,;!\n]+/u).map(part => part.trim()).filter(part => performed.test(part));
  if (actions.length !== 1) return null;
  const answer = actions[0].replace(performed, '');
  // "I did ..." alone can describe ordinary activities unrelated to practice.
  if (!/^(?:ו?(?:כבר )?תרגלתי|(?:and )?i (?:already )?practi[cs]ed)\s/iu.test(actions[0]) &&
      !/(?:^|\s)(?:תרגול|תרגיל|נשימה|נשימות|מדיטציה|הרפיה|breathing|practice|exercise|meditation)(?:\s|$)/iu.test(answer)) return null;
  return practice(answer, null, true);
}

function readFeeling(answer) {
  const match = answer?.match(/^(חרדה|anxiety|anxious)\s+(\d{1,2})(?:\s+(?:מתוך|out of)\s+|\s*\/\s*)10(?:\s+(?:וגם|and(?: also)?)\s+(.+))?$/iu);
  if (!match || Number(match[2]) > 10 || (match[3] && !/^[\p{L} ]{1,32}$/u.test(match[3]))) return null;
  return { emotions: [match[1], match[3]].filter(Boolean), emotion_ratings: { anxiety: Number(match[2]) } };
}

// Never infer the general score from a specific emotion or time spent.
const correction = /^(?:תיקון|correction)[:,]/iu;
function readIntensity(clauses) {
  const hits = clauses.filter(part => labels.intensity.test(part));
  if (clauses.some(part => withdrawal.test(part))) return;
  if (hits.length === 2 && correction.test(hits[1]) && readIntensity([hits[0]])) hits.shift();
  if (hits.length !== 1) return;
  const answer = hits[0].replace(labels.intensity, '').trim();
  const match = answer.match(/^(?:[:–—]\s*)?([1-9]|10)(?:\s*\/\s*10|\s+(?:מתוך|out of)\s+10)?$/iu);
  if (match) return Number(match[1]);
}

// A short exchange can end with one explicit rating or its correction.
// Neither a bare number nor a later incident can complete an earlier answer.
function followUpScore(turns) {
  if (turns.length > 3) return;
  const clauses = turns.map(text => answerBlocks(text));
  if (!clauses.every(parts => parts.length === 1)) return;
  const [first, second] = clauses.map(parts => parts[0]);
  const last = clauses.at(-1)[0];
  if (!labels.intensity.test(last)) return;
  const earlier = turns.length === 3 ? second : first;
  if (turns.length === 3 && (labels.intensity.test(first) ||
      !(readIntensity([second]) || readFeeling(second.replace(labels.feelings, ''))))) return;
  if (labels.intensity.test(earlier) && !(correction.test(last) && readIntensity([earlier]))) return;
  if (withdrawal.test(first) || /[?]|אירוע אחר|מקרה אחר|another (?:incident|event)|different (?:event|incident)/iu.test(first)) return;
  return readIntensity([last]);
}

// A member may supply each answer in its own message. Only join a
// labelled record with one scene and one answer per subsequent field.
// An unlabelled turn, a withdrawal or a second scene ends this path.
function splitRecord(texts) {
  if (texts.length > 10 || !labels.situation.test(texts[0])) return false;
  const used = new Set();
  for (const text of texts) {
    const parts = answerBlocks(text);
    if (parts.length !== 1 || /[.!?]\s/u.test(parts[0])) return false;
    const field = Object.keys(labels).find(key => labels[key].test(parts[0]));
    if (!field || used.has(field)) return false;
    used.add(field);
  }
  return used.has('automatic_thoughts');
}

// Only compare a single name in an otherwise identical short Hebrew scene.
// These conservative spellings are for comparison, never for writing a name.
const nameLetters = {
  b: 'ב', d: 'ד', f: 'פ', g: 'ג', h: 'ה', k: 'ק', l: 'ל', m: 'מ', n: 'נ',
  p: 'פ', r: 'ר', s: 'ס', t: 'ט', v: 'ב', w: 'ו', x: 'כס', y: 'י', z: 'ז',
  a: '', e: '', i: 'י', o: 'ו', u: 'ו',
};

function matchesHebrewScene(scene, situation) {
  if (!scene || !situation) return false;
  const parts = scene.split(' ');
  const index = parts.findIndex(word => /^[A-Z][a-z]{2,19}$/u.test(word));
  if (index < 0 || !parts.every((word, i) => i === index || /^[א-ת]+$/u.test(word))) return false;
  const name = parts[index].toLowerCase();
  let spelling = '';
  for (let i = 0; i < name.length; i++) {
    const letter = name[i];
    if (!(letter in nameLetters)) return false;
    if (i === 0 && /[aeiou]/u.test(letter)) spelling += 'א';
    if (letter === 'a' && i === name.length - 1) spelling += 'ה';
    else if (letter === 'e' && name[i - 1] === 'i') spelling += 'א';
    else spelling += nameLetters[letter];
  }
  if (spelling.length < 3) return false;
  parts[index] = spelling.replace(/מ$/, 'ם').replace(/נ$/, 'ן').replace(/פ$/, 'ף');
  return parts.join(' ') === situation.trim().replace(/\.$/u, '');
}

export function thoughtReviewDraft(extracted, messages, locale) {
  const record = { ...unconfirmed(extracted) };
  delete record.emotion_intensity;
  if (!['he', 'en'].includes(locale) || !Array.isArray(messages)) return record;
  const members = messages.filter(turn => turn?.role === 'user');
  const texts = members.filter(turn => typeof turn.content === 'string' &&
    !turn.metadata?.attachment && !turn.attachment && !turn.file_urls?.length).map(turn => turn.content.trim());
  // Only carry through a complete literal member answer. In particular a
  // fragment of a negation, or text only in a reply, is not a member thought.
  const thought = record.automatic_thoughts;
  if (thought && (texts.length !== 1 || typeof thought !== 'string' ||
      texts[0].replace(/\.$/u, '') !== thought.trim().replace(/\.$/u, ''))) delete record.automatic_thoughts;
  if (!texts.length || texts.length !== members.length ||
      (locale === 'en' && texts.some(text => /[א-ת]/u.test(text)))) return record;
  if (texts.length > 1 && !splitRecord(texts)) {
    const score = followUpScore(texts);
    if (score) record.emotion_intensity = score;
    return record;
  }
  const source = texts.join('\n');
  const reference = source.match(/^([A-Z]{2,8}(?:[-_][A-Za-z0-9]{1,12}|\d{2,10}))(:?)\s+(?=[\p{L}])/u);
  const body = reference ? source.slice(reference[0].length) : source;
  const clauses = answerBlocks(body);
  const intensity = readIntensity(clauses);
  if (intensity !== undefined) record.emotion_intensity = intensity;
  const answers = Object.fromEntries(Object.entries(labels).map(([key, label]) => [key, singleAnswer(clauses, label)]));
  const thoughtIndex = clauses.findIndex(part => labels.automatic_thoughts.test(part));
  const explicit = answers.automatic_thoughts && (answers.feelings || answers.evidence_for || answers.evidence_against || answers.balanced_thought);
  const first = clauses[0];
  // A short scene before "I felt" can also anchor a labelled free-text note.
  const introduction = body.match(/^([\p{L}]+(?: [\p{L}]+){1,7}) (?:הרגשתי|I felt)\s/iu)?.[1];
  const scene = reference?.[2] && /\d/u.test(reference[1]) && introduction;
  const narrative = explicit && thoughtIndex === 1 &&
    (valid(first) || (reference && valid(first.replace(/ [–—] /u, ' ')))) &&
    !Object.values(labels).some(label => label.test(first));
  const context = answers.situation || (narrative ? first : '') || (!record?.situation?.trim() && scene);
  if (!record?.situation?.trim() && !(explicit && context) && !scene) return record;

  const draft = { ...record };
  if (context) draft.situation = context;
  else if (locale === 'he' && introduction && (!reference || scene)) {
    const prefix = reference?.[0] || '';
    const situation = draft.situation?.trim() || '';
    const unlabelled = situation.startsWith(prefix) ? situation.slice(prefix.length) : situation;
    if (matchesHebrewScene(introduction, unlabelled)) draft.situation = prefix + introduction;
  }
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
  const done = completedPractice(body);
  const agreedAt = clauses.findIndex(part => labels.practice.test(part));
  const revoked = clauses.some((part, index) => index > agreedAt && (decline.test(part) ||
    (agreedAt >= 0 && withdrawal.test(part) &&
      (index === agreedAt + 1 || labels.criterion.test(clauses[index - 1])))));
  if (revoked || answers.practice === null) {
    // Declining another practice cannot undo an independently completed one.
    draft.homework = done ? [done] : [];
  } else if ((draft.homework?.length || 0) <= 1) {
    if (task && !done) draft.homework = [task];
    if (done && agreedAt < 0) draft.homework = [done];
  }

  // Preserve a leading reference when the situation is grounded in this turn.
  // A colon may precede a mixed-script location inside a paraphrased situation.
  if (reference && draft.situation?.trim()) {
    const [, id, colon] = reference;
    const start = body.match(/^[\p{L}]+\s+[\p{L}]+(?=\s|[.,!?]|$)/u)?.[0];
    const situation = draft.situation.trim();
    const words = situation.split(/[\s.,!?]+/u).join(' ');
    const anchored = start && (colon && /\d/u.test(id)
      ? (' ' + words + ' ').includes(' ' + start + ' ')
      : situation.startsWith(start));
    // The extractor may translate the scene. Require the same standalone name
    // in the member's short mixed-script introduction and the translated result.
    const name = scene && /[א-ת]/u.test(scene) && scene.match(/(?:^| )([A-Z][a-z]{2,})(?= |$)/u)?.[1];
    const sameName = name && !/[א-ת]/u.test(situation) && situation.split(/[^\p{L}\p{N}]+/u).includes(name);
    const matchingStart = anchored && (!name || words.split(' ').includes(name));
    if ((context || matchingStart || sameName) && !situation.toUpperCase().includes(id)) {
      draft.situation = id + colon + ' ' + situation;
    }
  }
  return draft;
}
