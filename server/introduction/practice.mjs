import { libraryCopy } from '../../src/components/forms/selfPractice/libraryCopy.js';
import { practiceEntry } from '../../src/components/forms/selfPractice/practiceEntry.js';
import { groups, groupLabels } from '../../src/components/forms/selfPractice/topicGroups.js';
import { practiceCopy } from './practice-copy.mjs';

// Only static, localized product content is needed. Never load a user's answers or reviewer files.
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
const paragraph = text => '<p>' + esc(text) + '</p>';
const cta = (url, text, variant = 'primary') =>
  '<a class="btn btn-' + variant + '" href="' + esc(url) + '">' + esc(text) + '</a>';
const browse = lang => cta('/features?lang=' + lang + '#self-practice', practiceCopy[lang].browse);
const example = lang => cta('/tour?lang=' + lang + '#practice-walkthrough', practiceCopy[lang].example, 'secondary');
const launch = lang => cta('https://app.mindful-path.me/TherapeuticForms?practice=library', practiceCopy[lang].launch);
const heading = (kicker, title) => '<p class="eyebrow">' + esc(kicker) + '</p><h2>' + esc(title) + '</h2>';

export function practiceIntro(lang) {
  const t = practiceCopy[lang];
  return '<section class="section section-tight" id="practice-preview"><div class="wrap practice-note"><div>'
    + heading(t.newTools, practiceEntry[lang].title) + paragraph(t.intro)
    + '<div class="hero-buttons">' + browse(lang) + example(lang) + '</div></div>'
    + '<div class="practice-pair"><h3>' + esc(t.thought) + '</h3>' + paragraph(t.thoughtText)
    + '<h3>' + esc(t.goal) + '</h3>' + paragraph(t.goalText) + '</div></div></section>';
}

export function practiceCatalogue(lang) {
  const t = practiceCopy[lang];
  const cards = libraryCopy[lang].cards;
  const columns = Object.entries(groups).filter(([, ids]) => ids).map(([key, ids]) => {
    const rows = ids.map(id => {
      const card = cards.find(item => item.id === id);
      return '<li data-topic="' + id + '">' + esc(card.title) + '</li>';
    });
    return '<div><h3>' + esc(groupLabels[lang][key]) + ' <span>' + ids.length + '</span></h3><ul>' + rows.join('') + '</ul></div>';
  });
  return '<section class="section section-tight" id="self-practice"><div class="wrap">'
    + heading(t.newTools, practiceEntry[lang].title) + paragraph(t.intro)
    + '<div class="practice-topics">' + columns.join('') + '</div>'
    + paragraph(t.access) + paragraph(t.choices)
    + '<div class="hero-buttons">' + launch(lang) + example(lang) + '</div></div></section>';
}

export function practiceWalkthrough(lang) {
  const t = practiceCopy[lang];
  const card = libraryCopy[lang].cards.find(item => item.id === 'time');
  const steps = card.steps.map(([question, answer]) =>
    '<li><strong>' + esc(question) + '</strong>' + paragraph(answer) + '</li>');
  return '<section class="section section-tight" id="practice-walkthrough"><div class="wrap practice-note">'
    + '<div>' + heading(practiceEntry[lang].title, card.title)
    + '<p class="tag">' + esc(t.duration) + '</p>' + paragraph(card.goal) + paragraph(t.access)
    + '<div class="hero-buttons">' + browse(lang) + '</div></div>'
    + '<ol class="practice-steps">' + steps.join('') + '</ol></div></section>';
}

export const PRACTICE_CSS = `
.practice-note,.practice-topics{display:grid;gap:clamp(18px,3vw,40px);overflow-wrap:anywhere}
.practice-note{grid-template-columns:repeat(2,minmax(0,1fr));align-items:center;background:#eaf0e6;padding:clamp(20px,3vw,42px);border-radius:var(--radius)}
.practice-note h2,#self-practice h2{font-size:clamp(26px,3vw,40px);line-height:1.18}
.practice-note p,#self-practice p{margin-block:12px;max-width:78ch}
.practice-note .hero-buttons,#self-practice .hero-buttons{justify-content:flex-start;margin-top:20px}
.practice-note .btn,#self-practice .btn{white-space:normal;max-width:100%;text-align:center;height:auto;min-height:48px;line-height:1.4;padding-block:12px}
.practice-pair,.practice-steps,.practice-topics>div{background:var(--white);border:1px solid var(--line);border-radius:22px;padding:clamp(18px,2.1vw,30px)}
.practice-topics>div:last-child:nth-child(odd){grid-column:1/-1}
.practice-note h3,.practice-topics h3{font-size:20px;line-height:1.35}
.practice-pair h3~h3,.practice-steps li+li{padding-block-start:14px;border-block-start:1px solid var(--line)}
.practice-topics{grid-template-columns:repeat(2,minmax(0,1fr));gap:18px;margin-block:24px}
.practice-topics span{color:var(--muted);font-weight:500}
.practice-topics ul,.practice-steps{margin:0;padding-inline-start:1.4em}
.practice-topics li{margin-top:9px}
.practice-steps{padding-inline-start:3em}
.practice-steps p{margin-top:3px;color:var(--muted)}
.practice-steps li:last-child p,.practice-pair p:last-child{margin-bottom:0}
.practice-steps li::marker,.practice-topics li::marker{color:#346752;font-weight:bold}
@media(max-width:850px){.practice-note,.practice-topics{grid-template-columns:minmax(0,1fr)}}
`;
