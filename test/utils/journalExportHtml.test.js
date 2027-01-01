import { describe, expect, it } from 'vitest';
import { applyJournalUiTranslations } from '../../src/components/i18n/journalUiTranslations';
import { buildThoughtRecordHtml, buildSessionSummaryHtml } from '../../src/components/journal/journalExportHtml';

const languages = ['en','he','es','fr','de','it','pt'];
const dictionaries = applyJournalUiTranslations(Object.fromEntries(languages.map(language => [language,{translation:{}}])));
function context(language) {
  return {locale:language,dir:language==='he'?'rtl':'ltr',generatedAt:'2026-10-28T12:00:00Z',t:(key,options={})=>{
    const value=key.split('.').reduce((node,part)=>node?.[part],dictionaries[language].translation) || options.defaultValue || key;
    return String(value).replace(/{{(\w+)}}/g,(_match,name)=>String(options[name]));
  }};
}
const entry={created_date:'2026-10-28T12:00:00Z',situation:'<p>QA &amp; literal &lt;angle&gt;</p>',automatic_thoughts:'QA thought',emotions:['Anxious'],emotion_intensity:null,outcome_emotion_intensity:null,homework_tasks:[{task:'<img src=x onerror=alert(1)>',duration_minutes:5,success_criteria:'A & B'}]};
describe('Journal PDF presentation',()=>{
  for(const language of languages)it(`uses ${language} headings, date locale and document direction for both exports`,()=>{
    const c=context(language),record=buildThoughtRecordHtml(entry,c),summary=buildSessionSummaryHtml({created_date:entry.created_date,summary_content:'# QA summary',key_takeaways:['QA insight'],recommended_resources:[{title:'QA <resource>',url:'https://example.com/?a=1&b=2'}]},c);
    for(const html of [record,summary]){expect(html).toContain(`lang="${language}" dir="${c.dir}"`);expect(html).toContain(c.t('journal_ui.pdf.footer'));expect(html).not.toContain('journal_ui.');}
    expect(record).toContain(c.t('journal_ui.pdf.title'));expect(summary).toContain(c.t('journal_ui.cards.summary_title'));
    expect(record).not.toContain(c.t('journal_ui.pdf.initial_intensity',{value:0}));
    expect(record).toContain('QA &amp; literal &lt;angle&gt;');expect(record).not.toContain('<img');expect(record).toContain('&lt;img');expect(summary).toContain('QA &lt;resource&gt;');
  });
  it('includes explicit zero ratings and calculates reduction only from recorded paired values',()=>{
    const c=context('en');expect(buildThoughtRecordHtml({...entry,emotion_intensity:7,outcome_emotion_intensity:0},c)).toContain('Reduced by 7 points');
    expect(buildThoughtRecordHtml({...entry,emotion_intensity:null,outcome_emotion_intensity:3},c)).not.toContain('Reduced by');
  });
});

it('keeps legacy answers under the original questions and guided answers under the new questions in the PDF', () => {
  const old = { ...entry, entry_type: 'gratitude', evidence_for: 'QA memory' };
  const guided = { ...old, custom_fields: { prompt_version: 1 } };
  const legacyHtml = buildThoughtRecordHtml(old, context('en'));
  expect(legacyHtml).toContain(context('en').t('journal_ui.form.situation_label'));
  expect(legacyHtml).not.toContain('What moment are you grateful for today?');
  const html = buildThoughtRecordHtml(guided, context('en'));
  expect(html).toContain('What moment are you grateful for today?');
  expect(html).toContain('Which detail would you like to remember?');
  expect(html).toContain('QA memory');
  expect(html).not.toContain(context('en').t('journal_ui.cards.evidence_for'));
  expect(buildThoughtRecordHtml(guided, context('he'))).toContain('על איזה רגע היום היית רוצה להודות?');
});

it('renders Hebrew and custom labels as text even when the translator ignores defaultValue', () => {
  const html = buildThoughtRecordHtml({ ...entry, emotions: ['anxious', 'עומס קל', '<tag>'],
    cognitive_distortions: ['חשיבה שלי'] }, { ...context('he'), t: key => key });
  expect(html).toContain('חרדה, עומס קל, &lt;tag&gt;');
  expect(html).toContain('חשיבה שלי');
  expect(html).not.toContain('taxonomy.');
});

it.each(languages)('separates anxiety from overall intensity in %s', language => {
  const c = context(language);
  for (const value of [0, 6, 10]) {
    const html = buildThoughtRecordHtml({
      ...entry, emotions: ['Anxious', 'Sad', 'Fearful', 'מתח קל ליד Alex'],
      emotion_ratings: { anxiety: value },
      homework_tasks: [{ task: 'הפסקה', duration_minutes: 3, success_criteria: 'הטיימר צלצל' }]
    }, c);
    expect(html).toContain(c.t('journal_ui.cards.anxiety_rating', { value }));
    expect(html).toContain('מתח קל ליד Alex');
    expect(html).toContain(c.t('journal_ui.cards.duration', { count: 3 }));
    expect(html).toContain('הטיימר צלצל');
    expect(html).not.toContain(c.t('journal_ui.pdf.initial_intensity', { value: 5 }));
    expect(html).not.toContain('journal_ui.');
  }
  expect(buildThoughtRecordHtml(entry, c)).not.toContain(c.t('journal_ui.cards.anxiety_rating', { value: 0 }));
});

it('keeps legacy practice text alongside structured tasks in the Hebrew export', () => {
  const html = buildThoughtRecordHtml({
    ...entry, homework_tasks: ['נשימה <רגועה> & הפסקה', { task: 'הליכה', duration_minutes: 3, success_criteria: 'הטיימר צלצל' }]
  }, context('he'));
  expect(html).toContain('1. נשימה &lt;רגועה&gt; &amp; הפסקה');
  expect(html).not.toContain('<רגועה>');
  expect(html).toContain('2. הליכה');
  expect(html).toContain('משך: 3 דקות');
  expect(html).toContain('מדד הצלחה: הטיימר צלצל');
});

it('uses the Hebrew reading order after an initial name or reference, leaving English paragraphs automatic', () => {
  for (const start of ['REF-102', 'Alex']) {
    const situation = start + ' ביום ראשון לא ענה';
    const html = buildThoughtRecordHtml({ ...entry, situation, automatic_thoughts: 'Alex called me on Sunday' }, context('he'));
    expect(html).toMatch(/<div dir="rtl"[^>]*>(?:REF-102|Alex) ביום ראשון לא ענה<\/div>/);
    expect(html).toMatch(/<div dir="auto"[^>]*>Alex called me on Sunday<\/div>/);
  }
});

it.each(languages)('exports the reviewed practice status in %s and leaves legacy tasks unlabelled', language => {
  const c = context(language);
  const record = flags => buildThoughtRecordHtml({ ...entry, homework_tasks: [{ task: 'QA', ...flags }] }, c);
  const statuses = { completed: { completed: true, user_committed: false }, committed: { user_committed: true }, unconfirmed: { user_committed: false } };
  for (const [key, flags] of Object.entries(statuses)) {
    const label = c.t('journal_ui.cards.' + key);
    expect(label).not.toContain('journal_ui.');
    expect(record(flags)).toContain(label);
    expect(record({})).not.toContain(label);
  }
});

it('keeps Hebrew scenes after a colon reference in reading order, including one Hebrew word before a name', () => {
  for (const situation of ['REF-789123: ליד Alex', 'REF-789123: ביום ראשון Alex לא ענה']) {
    const html = buildThoughtRecordHtml({ ...entry, situation, automatic_thoughts: 'REF-789123: Alex called' }, context('he'));
    expect(html).toMatch(/<div dir="rtl"[^>]*>REF-789123: (?:ליד Alex|ביום ראשון Alex לא ענה)<\/div>/);
    expect(html).toMatch(/<div dir="auto"[^>]*>REF-789123: Alex called<\/div>/);
  }
});
