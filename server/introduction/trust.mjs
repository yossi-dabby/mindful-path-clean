const appEntry = lang => 'https://app.mindful-path.me/signin?lang=' + encodeURIComponent(lang);
import { getEntryCopy, HEBREW_SIGN_IN_GUIDE } from './app-entry.mjs';
import { practiceCopy } from './practice-copy.mjs';
import { getTrustCopy } from './trust-copy.mjs';
import { getTourCopy } from './tour-copy.mjs';
import { getKnowledgeCopy } from './knowledge/catalog.mjs';
import { LEGAL_CONTACT_EMAIL } from '../../src/components/legal/legalContent.js';

const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const href=(path,lang)=>{const [base,fragment]=path.split('#');return base+'?lang='+lang+(fragment?'#'+fragment:'');};
const p=text=>'<p>'+esc(text)+'</p>';
const arrow='<span class="arrow" aria-hidden="true">→</span>';
const eyebrow=text=>'<p class="eyebrow">'+esc(text)+'</p>';
const button=(text,url,variant='primary')=>'<a class="btn btn-'+variant+'" href="'+esc(url)+'">'+esc(text)+arrow+'</a>';
const link=(text,url)=>'<a class="inline-link" href="'+esc(url)+'">'+esc(text)+'</a>';
const groups=['purpose','getting','safety','billing'];
export function getFaqEntries(c,lang,copy,ui,commerce,offer){
 const t=getTrustCopy(lang);
 const price=new Intl.NumberFormat(lang,{minimumFractionDigits:2,maximumFractionDigits:2}).format(offer.monthlyUsd)+' USD';
 const special={
  what:[ui.about_intro,commerce.tools,practiceCopy[lang].intro,practiceCopy[lang].choices],
  care:[ui.about_limits,t.emergency],
  languages:[c.languagesText],
  delete:[ui.account_delete_intro,[ui.sign_in_step,ui.settings_account_step,ui.delete_account_step,ui.confirm_delete_step].join(' '),...copy.providerLimits.paragraphs],
  premium:[commerce.included,commerce.limits],
  price:[commerce.availability,commerce.priceTitle+': '+price+'. '+commerce.priceDetail],
  refund:[commerce.renew,commerce.refund,commerce.renewalRefund,commerce.stores,commerce.accessEnd],
  support:[t.helpText,t.emergency]
 };
 const labels={tools:c.allTools,tour:getTourCopy(lang).nav,knowledge:getKnowledgeCopy(lang).nav,start:t.start,terms:copy.common.terms,privacy:copy.common.privacy,accountDeletion:ui.account_delete_title,dataDeletion:ui.data_delete_title,pricing:commerce.pricing,refunds:commerce.refunds,contact:copy.common.contact};
 return t.questions.map(q=>({...q,paragraphs:q.answer?[q.answer]:special[q.id],links:q.links.map(([path,label])=>({href:href(path,lang),label:labels[label]}))}));
}
function disclosure(q){
 return '<details class="faq-question" id="faq-'+q.id+'" data-faq="'+q.id+'"><summary><span>'+esc(q.question)+'</span><span class="faq-plus" aria-hidden="true"></span></summary><div class="faq-answer">'+q.paragraphs.map(p).join('')+'<div class="faq-links">'+q.links.map(item=>link(item.label,item.href)).join('')+(q.id==='support'?link(LEGAL_CONTACT_EMAIL,'mailto:'+LEGAL_CONTACT_EMAIL):'')+'</div></div></details>';
}
function help(t,lang,copy){
 return '<aside class="trust-help"><div><h2>'+esc(t.helpTitle)+'</h2>'+p(t.helpText)+'</div><div>'+button(copy.common.contact,href('/contact',lang),'secondary')+'<p class="support-email"><a dir="ltr" href="mailto:'+esc(LEGAL_CONTACT_EMAIL)+'">'+esc(LEGAL_CONTACT_EMAIL)+'</a></p></div></aside>';
}
export function renderFaqTeaser(c,lang,copy,ui,commerce,offer){
 const t=getTrustCopy(lang),qs=getFaqEntries(c,lang,copy,ui,commerce,offer);
 const ids=['try','care','data','price'];
 return '<section id="faq-preview" class="section"><div class="wrap faq-teaser"><div>'+eyebrow(t.kicker)+'<h2>'+esc(t.teaserTitle)+'</h2><p class="lede">'+esc(t.teaserLead)+'</p>'+button(t.all,href('/faq',lang))+'</div><div class="faq-stack">'+ids.map(id=>disclosure(qs.find(q=>q.id===id))).join('')+'</div></div></section>';
}
export function renderStartTeaser(c,lang){
 const t=getTrustCopy(lang);
 return '<section class="section section-tight"><div class="wrap start-teaser"><div>'+eyebrow(t.startKicker)+'<h2>'+esc(t.startTitle)+'</h2><p class="lede">'+esc(t.startLead)+'</p><p class="micro">'+esc(c.adult)+'</p></div><div class="start-teaser-actions">'+button(t.start,href('/start',lang))+button(t.signin,appEntry(lang),'secondary')+'</div></div></section>';
}
export function renderFaq(c,lang,copy,ui,commerce,offer){
 const t=getTrustCopy(lang),qs=getFaqEntries(c,lang,copy,ui,commerce,offer);
 return '<main id="main" tabindex="-1"><section class="detail-hero"><div class="wrap">'+link(c.backHome,href('/',lang))+eyebrow(t.kicker)+'<h1>'+esc(t.title)+'</h1><p class="lede">'+esc(t.lead)+'</p><div class="hero-buttons">'+button(t.topics,'#faq-topics')+'</div></div></section><section id="faq-topics" class="section section-tight"><div class="wrap"><nav class="detail-index" aria-label="'+esc(t.topics)+'">'+groups.map(g=>'<a href="#faq-group-'+g+'">'+esc(t[g])+'</a>').join('')+'</nav><div class="faq-groups">'+groups.map(g=>'<section class="faq-group" id="faq-group-'+g+'"><h2>'+esc(t[g])+'</h2><div class="faq-stack">'+qs.filter(q=>q.category===g).map(disclosure).join('')+'</div></section>').join('')+'</div>'+help(t,lang,copy)+'</div></section>'+renderStartTeaser(c,lang)+'</main>';
}
const illustrations={
 explore:'<path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/>',
 new:'<circle cx="10" cy="8" r="3"/><path d="M3 20v-2a7 7 0 0 1 14 0v2M19 7v6m-3-3h6"/>',
 existing:'<path d="M14 4h6v16h-6M3 12h13m-5-5 5 5-5 5"/>'
};
const icon=name=>'<span class="start-icon" aria-hidden="true"><svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" focusable="false">'+illustrations[name]+'</svg></span>';
export function renderStart(c,lang,copy,ui,commerce){
 const t=getTrustCopy(lang);
 return '<main id="main" tabindex="-1"><section class="detail-hero"><div class="wrap">'+link(c.backHome,href('/',lang))+eyebrow(t.startKicker)+'<h1>'+esc(t.startTitle)+'</h1><p class="lede">'+esc(t.startLead)+'</p><p class="micro">'+esc(c.adult)+'</p><div class="hero-buttons">'+button(t.startKicker,'#start-options')+'</div></div></section><section id="start-options" class="section section-tight"><div class="wrap"><div class="start-grid">'
 +'<article class="start-card" data-start="explore">'+icon('explore')+'<h2>'+esc(t.exploreTitle)+'</h2>'+p(t.exploreText)+'<div class="start-actions">'+link(practiceCopy[lang].example,href('/tour#practice-walkthrough',lang))+button(getTourCopy(lang).nav,href('/tour',lang),'secondary')+link(getKnowledgeCopy(lang).nav,href('/knowledge',lang))+'</div></article>'
 +'<article class="start-card start-card-accent" data-start="new">'+icon('new')+'<h2>'+esc(t.newTitle)+'</h2>'+p(t.newText)+p(getEntryCopy(lang).signInHelp)+'<div class="start-actions">'+button(t.continueAccount,appEntry(lang))+'</div></article>'
 +'<article class="start-card" data-start="existing">'+icon('existing')+'<h2>'+esc(t.existingTitle)+'</h2>'+p(t.existingText)+p(getEntryCopy(lang).signInHelp)+(lang==='he'?HEBREW_SIGN_IN_GUIDE:'')+'<div class="start-actions">'+button(t.signin,appEntry(lang),'secondary')+'</div></article></div>'
 +'<section class="start-before"><h2>'+esc(t.beforeTitle)+'</h2>'+p(t.beforeText)+p(commerce.how)+'<p class="start-availability">'+esc(commerce.availability)+'</p><div class="faq-links">'+link(commerce.pricing,href('/pricing',lang))+link(copy.common.terms,href('/terms',lang))+'</div></section>'
 +'<section class="start-before"><h2>'+esc(t.privacyTitle)+'</h2>'+p(c.rightsText)+'<div class="faq-links">'+link(copy.common.privacy,href('/privacy',lang))+link(ui.account_delete_title,href('/account-deletion',lang))+link(ui.data_delete_title,href('/data-deletion',lang))+'</div></section>'
 +'<section class="start-before"><h2>'+esc(c.responsible)+'</h2>'+p(ui.about_limits)+p(t.emergency)+'</section>'+help(t,lang,copy)+'<div class="knowledge-cta">'+button(t.all,href('/faq',lang),'secondary')+'</div></div></section></main>';
}
