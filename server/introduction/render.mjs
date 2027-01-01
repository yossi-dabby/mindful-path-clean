const appUrl = lang => 'https://app.mindful-path.me/signin?lang=' + encodeURIComponent(lang);
import { PREMIUM_CSS, premiumExampleTitle } from './premium-example.mjs';
import { getEntryCopy, ENTRY_CSS, HEBREW_SIGN_IN_GUIDE } from './app-entry.mjs';
import { practiceIntro, practiceCatalogue, PRACTICE_CSS } from './practice.mjs';
import { FILM_CSS, homeFilms, hasIntroFilm } from './film.mjs';
import { practiceCopy } from './practice-copy.mjs';
import { cbtGuideNames } from '../../src/components/i18n/cbtGuideNames.js';
import { getCopingPlannerCopy } from '../../src/components/i18n/gradualCoping.js';
import { getIntroductionCopy } from './copy.mjs';
import { getTourCopy } from './tour-copy.mjs';
import { renderTour, renderTourTeaser } from './tour.mjs';
import { getKnowledgeCopy, getKnowledgeMeta, isKnowledgePath, isArticlePath, ARTICLE_LANGUAGES } from './knowledge/catalog.mjs';
import { renderKnowledge, renderKnowledgeTeaser } from './knowledge/render.mjs';
import { KNOWLEDGE_CSS } from './knowledge/styles.mjs';
import { policyNavigation, POLICY_NAV_CSS } from '../policy-navigation.mjs';
import { INTRODUCTION_CSS } from './styles.mjs';
import { getTrustCopy, getTrustMeta, isTrustPath } from './trust-copy.mjs';
import { renderFaq, renderStart, renderFaqTeaser, renderStartTeaser } from './trust.mjs';
import { TRUST_CSS } from './trust-styles.mjs';
import { publicSeoHead } from '../public-seo.mjs';
import { siteScope, publisherScope, websiteProperties, publisherProperties } from './structured-data.mjs';
import { INFORMATION_LANGUAGES } from '../../src/lib/publicLegalUrls.js';

const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const localeNames = {en:'English',he:'עברית',es:'Español',fr:'Français',de:'Deutsch',it:'Italiano',pt:'Português'};
const p = value => '<p>' + esc(value) + '</p>';
const label = value => '<p class="eyebrow">' + esc(value) + '</p>';
const pathFor = (path, lang) => path + '?lang=' + lang;
const arrow = '<span class="arrow" aria-hidden="true">→</span>';
const paths = {
  book:'<path d="M4 5c4-2 6-1 8 1v15c-2-2-5-3-8-1zM20 5c-4-2-6-1-8 1v15c2-2 5-3 8-1z"/>',
  heart:'<path d="M20.8 8.6c0 4.8-8.8 10.2-8.8 10.2S3.2 13.4 3.2 8.6C3.2 3.7 9 2.7 12 6.5c3-3.8 8.8-2.8 8.8 2.1z"/>',
  wind:'<path d="M3 8h12a3 3 0 1 0-3-3M3 12h17a3 3 0 1 1-3 3M3 16h9a3 3 0 1 1-3 3"/>',
  chat:'<path d="M4 4h16v12H10l-5 4v-4H4z"/><path d="M8 9h8M8 12h5"/>',
  target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
  route:'<circle cx="5" cy="6" r="2"/><circle cx="19" cy="18" r="2"/><path d="M7 6h9a4 4 0 0 1 0 8H8a2 2 0 0 0 0 4h9"/>',
  game:'<rect x="3" y="6" width="18" height="12" rx="5"/><path d="M7 12h6m-3-3v6M16 10h.1M18 14h.1"/>',
  play:'<rect x="3" y="4" width="18" height="16" rx="3"/><path d="m10 8 6 4-6 4z"/>',
  library:'<path d="M4 4h4v16H4zM10 4h4v16h-4zM16 5l3-1 3 15-3 1z"/>',
  chart:'<path d="M4 4v16h16M7 15l4-5 4 2 5-6"/><circle cx="7" cy="15" r=".8"/><circle cx="20" cy="6" r=".8"/>',
  shield:'<path d="M12 3 4 6v6c0 5 8 9 8 9s8-4 8-9V6z"/><path d="m8 12 3 3 5-6"/>',
  globe:'<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',
  sprout:'<path d="M12 21v-8M12 16C5 16 3 11 3 6c6 0 9 4 9 7 0-5 4-9 9-9 0 7-3 11-9 12"/>',
  home:'<path d="m3 10 9-7 9 7v10h-7v-6h-4v6H3z"/>',
};
const icon = name => '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + paths[name] + '</svg>';
const ico = name => '<span class="ico" aria-hidden="true">' + icon(name) + '</span>';
const brand = lang => '<a class="brand" href="' + pathFor('/',lang) + '"><span class="brand-mark"><img src="/icons/icon-192.png" width="43" height="43" alt=""></span><span>Mindful Path</span></a>';
const button = (text,href,variant='primary',withArrow=true,small=false) => '<a class="btn btn-' + variant + (small?' btn-small':'') + '" href="' + esc(href) + '">' + esc(text) + (withArrow?arrow:'') + '</a>';
const plot = '<svg class="plot" viewBox="0 0 320 108" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false"><g stroke="#c5d6c6" stroke-width="1"><path d="M12 19H308M12 43H308M12 67H308M12 91H308"/></g><path d="M15 77 62 51 110 60 158 33 206 53 254 27 305 47V91H15Z" fill="#bad8c3" opacity=".55"/><path d="M15 77 62 51 110 60 158 33 206 53 254 27 305 47" fill="none" stroke="#397c68" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><g fill="#397c68">'+[["15","77"],["62","51"],["110","60"],["158","33"],["206","53"],["254","27"],["305","47"]].map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="3.6"/>').join('')+'</g></svg>';
function header(c, lang, pathname, copy, commerce) {
  const home = pathFor('/',lang);
  const knowledge = getKnowledgeCopy(lang);
  const trustCopy = getTrustCopy(lang);
  const available = isArticlePath(pathname) ? ARTICLE_LANGUAGES : INFORMATION_LANGUAGES;
  const localeLinks = available.map(code => '<a lang="' + code + '" hreflang="' + code + '" href="' + pathFor(pathname,code) + '"' + (code===lang?' aria-current="true"':'') + '>' + localeNames[code] + '</a>').join('');
  return '<a class="skip" href="#main">' + esc(c.skip) + '</a><header class="site-header"><div class="wrap nav">'+brand(lang)
    +'<nav class="navlinks" aria-label="'+esc(c.nav)+'"><a href="'+home+'#tools">'+esc(knowledge.navTools)+'</a><a href="'+pathFor('/tour',lang)+'"'+(pathname==='/tour'?' aria-current="page"':'')+'>'+esc(knowledge.navTour)+'</a><a href="'+home+'#path">'+esc(knowledge.navPath)+'</a><a href="'+pathFor('/knowledge',lang)+'"'+(isKnowledgePath(pathname)?' aria-current="page"':'')+'>'+esc(knowledge.navKnowledge)+'</a><a href="'+pathFor('/faq',lang)+'"'+(pathname==='/faq'?' aria-current="page"':'')+'>'+esc(trustCopy.nav)+'</a></nav>'
    +'<div class="actions"><details class="locale"><summary aria-label="'+esc(c.language+': '+localeNames[lang])+'">'+icon('globe')+'<span lang="'+lang+'">'+localeNames[lang]+'</span></summary><div class="locale-menu">'+localeLinks+'</div></details>'+button(pathname==='/app'?trustCopy.signin:c.open,pathname==='/app'?appUrl(lang):pathFor('/app',lang),'primary',false,true)+'</div></div>'+policyNavigation(copy, commerce, esc, pathname)+'</header>';
}
function footer(c, lang, copy, ui, commerce, pathname) {
  const links=[['/about',ui.about_title],['/features',c.allTools],['/tour',getTourCopy(lang).nav],['/knowledge',getKnowledgeCopy(lang).nav],['/faq',getTrustCopy(lang).nav],['/start',getTrustCopy(lang).start],['/app',getEntryCopy(lang).title],['/pricing',commerce.pricing],['/refunds',commerce.refunds],['/privacy',copy.common.privacy],['/terms',copy.common.terms],['/account-deletion',ui.account_delete_title],['/data-deletion',ui.data_delete_title],['/contact',copy.common.contact]];
  const home=pathname==='/';
  return '<footer class="footer"'+(home?publisherScope:'')+'>'+(home?publisherProperties():'')+'<div class="wrap"><div class="footer-row">'+brand(lang)+'<nav class="footer-links" aria-label="'+esc(c.infoNav)+'">'+links.map(([path,name])=>'<a href="'+pathFor(path,lang)+'">'+esc(name)+'</a>').join('')+'</nav></div>'
    +'<div class="business"><h2>'+esc(copy.businessDetails.title)+'</h2>'+copy.businessDetails.paragraphs.map(p).join('')+'<a class="inline-link" dir="ltr" href="mailto:contact@mindful-path.me">contact@mindful-path.me</a></div><p class="footer-note">'+esc(ui.about_limits)+'</p></div></footer>';
}
function phone(c, dir) {
  const rows=[['heart',c.daily,c.dailySub],['book',c.features[0].title,c.reflectSub],['route',c.phonePath,c.dayOne]];
  return '<div class="hero-visual"><img class="hero-art" src="/art/botanical/garden-path-v2.webp" alt="" width="1536" height="1024" fetchpriority="high"><div class="garden-overlay"></div>'
    +'<div class="frame" dir="'+dir+'" aria-hidden="true"><div class="phone-notch"></div><div class="phone-head"><span>Mindful Path</span><img src="/icons/icon-192.png" alt="" width="26" height="26" style="border-radius:8px"></div><div class="phone-greet">'+esc(c.phoneTitle)+'<small>'+esc(c.phoneSub)+'</small></div><div class="phone-row">'
    + rows.map(([name,title,sub])=>'<div class="phone-card">'+ico(name)+'<div><b>'+esc(title)+'</b><small>'+esc(sub)+'</small></div></div>').join('')
    +'</div><div class="phone-plot">'+esc(c.weekly)+plot+'</div><div class="phone-tabs">'+['home','chat','route','book','sprout'].map(icon).join('')+'</div></div>'
    +'<aside class="float-note" aria-hidden="true"><strong>'+esc(c.smallStep)+'</strong>'+esc(c.smallStepText)+'</aside><p class="mock-label">'+esc(c.illustrative)+'</p></div>';
}
function visual(c,id,lang) {
  if (id==='journal') return '<div class="feature-art art-journal"><div class="journal-example"><div class="mini"><b>'+esc(c.firstThought)+'</b>'+esc(c.firstText)+'</div><div class="mini"><b>'+esc(c.balanced)+'</b>'+esc(c.balancedText)+'</div></div></div>';
  if (id==='mood'||id==='analytics') return '<div class="feature-art"><span class="small">'+esc(c.weekly)+'</span>'+plot+'<a class="inline-link" href="'+pathFor('/tour',lang)+'#mood-demo">'+esc(getTourCopy(lang).moodTitle)+'</a></div>';
  if (id==='practice') return '<div class="feature-art"><div class="breath-visual"><div class="breath-circle" aria-hidden="true">'+icon('wind')+'</div><div class="breath-copy"><b>'+esc(c.breathTitle)+'</b><br>'+esc(c.breathText)+'</div></div></div>';
  if (id==='ai') return '<div class="feature-art"><div class="speech">'+esc(c.chatUser)+'</div><div class="speech reply">'+esc(c.chatReply)+'</div></div>';
  return '';
}
function sectionHeading(kicker,title,desc='') {
  return '<div class="section-heading"><div>'+label(kicker)+'<h2>'+esc(title)+'</h2></div>'+(desc?'<p class="lede">'+esc(desc)+'</p>':'')+'</div>';
}
function featureCard(c, f, lang, compact) {
  const v=compact?'':visual(c,f.id,lang);
  return '<article class="feature'+(compact?' compact':'')+'" data-feature="'+f.id+'"><div class="feature-top">'+ico(f.icon)+'<h3>'+esc(f.title)+'</h3></div>'
    +'<p>'+esc(f.summary)+'</p><span class="tag">'+esc(f.premium?c.premiumLabel:c.inApp)+'</span>'+v
    +(v?'<p class="illustration-caption">'+esc(c.sample)+'</p>':'')+'<a class="more" href="'+pathFor('/features',lang)+'#'+f.id+'" aria-label="'+esc(c.learn+': '+f.title)+'">'+esc(c.learn)+arrow+'</a></article>';
}
function closing(c,lang,commerce) {
  return '<section class="closing"><div class="wrap"><h2>'+esc(c.closing)+'</h2><p class="lede">'+esc(c.closingText)+'</p><div class="hero-buttons">'+button(getTrustCopy(lang).start,pathFor('/start',lang))+button(c.open,appUrl(lang),'secondary',false)+button(commerce.pricing,pathFor('/pricing',lang),'secondary',false)+'</div></div></section>';
}
function home(c,lang,dir,ui,copy,commerce,offer) {
  const film = homeFilms[lang];
  const filmLink = (id, text) => '<a class="inline-link film-link" href="#'+id+'">'+icon('play')+'<span>'+text+'</span></a>';
  const watch = film ? '<div class="film-links">'
    + film.links.map(({id,text})=>filmLink(id,text)).join('') + '</div>' : '';
  const price=new Intl.NumberFormat(lang,{minimumFractionDigits:2,maximumFractionDigits:2}).format(offer.monthlyUsd)+' USD';
  return '<main id="main" tabindex="-1"><section class="hero" aria-labelledby="intro-heading"><div class="wrap hero-grid"><div class="hero-copy">'+label(c.eyebrow)
    +'<h1 id="intro-heading">'+esc(c.heroA)+'<br><span class="accent">'+esc(c.heroB)+'</span></h1><p class="lede">'+esc(c.heroLead)+'</p><p class="micro">'+esc(getEntryCopy(lang).access)+'</p><div class="hero-buttons">'+button(c.allTools,'#tools')+button(c.pathNav,'#path','secondary',false)+'</div>'+watch+'<p class="micro"><span class="dot" aria-hidden="true"></span>'+esc(c.adult)+'</p></div>'+phone(c,dir)+'</div></section>'
    +(film ? film.intro : '')
    +'<section class="band" aria-label="'+esc(commerce.howTitle)+'"><div class="wrap band-inner"><div class="band-intro"><strong>'+esc(c.startHere)+'</strong>'+esc(c.threeSteps)+'</div>'
    +[['heart',c.reflect,c.reflectSub],['sprout',c.practise,c.practiseSub],['chart',c.track,c.trackSub]].map(([name,title,sub])=>'<div class="pill">'+ico(name)+'<div><b>'+esc(title)+'</b><small>'+esc(sub)+'</small></div></div>').join('')+'</div></section>'
    +practiceIntro(lang)
    +'<section class="section"><div class="wrap">'+sectionHeading(c.purposeKicker,c.purposeTitle,ui.about_intro)+'<div class="purpose-grid"><article class="purpose-card"><img class="leaf-art" src="/art/botanical/leaves.svg" alt="" width="170" height="142" loading="lazy"><div><p>'+esc(c.purposeLead)+'</p></div></article><article class="purpose-card"><h3>'+esc(c.cbtTitle)+'</h3>'+p(c.cbtText)+'</article></div></div></section>'
    +film.thoughts
    +'<section id="tools" class="section section-tight"><div class="wrap">'+sectionHeading(commerce.toolsTitle,c.toolTitle,c.toolLead)
    +'<div class="grid">'+c.features.slice(0,4).map(f=>featureCard(c,f,lang,false)).join('')+'</div>'
    +film.friend
    +'<div class="grid compact-grid">'+c.features.slice(4).map(f=>featureCard(c,f,lang,true)).join('')+'</div>'
    +film.appTour+'</div></section>'
    +renderTourTeaser(c,lang)
    +'<section id="path" class="journey"><div class="wrap"><div class="journey-head">'+label(c.pathKicker)+'<h2>'+esc(c.pathTitle)+'</h2><p class="lede">'+esc(c.pathLead)+'</p></div><ol class="journey-grid">'+c.days.map((d,i)=>'<li class="day" data-day="'+(i+1)+'"><span class="day-n" aria-hidden="true">'+(i+1)+'</span><b>'+esc(d.title)+'</b><p>'+esc(d.description)+'</p></li>').join('')+'</ol></div></section>'
    +renderKnowledgeTeaser(c,lang)
    +'<section id="trust" class="section"><div class="wrap"><div class="trust"><div>'+label(c.trustKicker)+'<h2>'+esc(c.trustTitle)+'</h2><p class="lede">'+esc(c.trustLead)+'</p></div><div class="trust-list"><div class="trust-item">'+ico('shield')+'<div><b>'+esc(c.rightsTitle)+'</b>'+p(c.rightsText)+'<a class="inline-link" href="'+pathFor('/privacy',lang)+'">'+esc(copy.common.privacy)+'</a></div></div><div class="trust-item">'+ico('sprout')+'<div><b>'+esc(c.responsible)+'</b>'+p(ui.about_limits)+'</div></div><div class="trust-item">'+ico('globe')+'<div><b>'+esc(c.languagesTitle)+'</b>'+p(c.languagesText)+'</div></div></div></div></div></section>'
    +'<section class="section section-tight"><div class="wrap"><div class="purpose-card"><h2 class="compact-heading">'+esc(commerce.howTitle)+'</h2>'+p(commerce.how)+'</div></div></section>'
    +'<section id="pricing" class="section section-tight"><div class="wrap">'+sectionHeading(commerce.pricing,c.pricingHeading)+'<div class="pricing-card"><div><div class="notice" role="note">'+esc(commerce.availability)+'</div><h3>'+esc(commerce.priceTitle)+'</h3><div class="price"><bdi dir="ltr">'+esc(price)+'</bdi></div>'+p(commerce.priceDetail)+'<a class="inline-link" href="'+pathFor('/pricing',lang)+'">'+esc(c.pricingLink)+arrow+'</a></div><div><h3>'+esc(commerce.includedTitle)+'</h3>'+p(commerce.included)+'<a class="inline-link" href="'+pathFor('/tour',lang)+'#premium-example">'+esc(premiumExampleTitle(lang))+arrow+'</a><h3>'+esc(commerce.refundTitle)+'</h3>'+p(commerce.refund)+'</div></div></div></section>'
    +renderFaqTeaser(c,lang,copy,ui,commerce,offer)+film.short+renderStartTeaser(c,lang)+'</main>';
}
function details(c,lang,commerce) {
  const planner = getCopingPlannerCopy(lang);
  const t = practiceCopy[lang];
  const coach = (title, text) => '<h3>' + esc(title) + '</h3>' + p(text);
  const additional = { journal: coach(t.thought,t.thoughtText), goals: coach(t.goal,t.goalText), ai: coach(cbtGuideNames[lang],t.chat) };
  const plannerInfo = '<h3>'+esc(planner.title)+'</h3>'+p(planner.description);
  return '<main id="main" tabindex="-1"><section class="detail-hero"><div class="wrap"><a class="inline-link" href="'+pathFor('/',lang)+'">'+esc(c.backHome)+'</a>'+label(c.toolKicker)+'<h1 id="intro-heading">'+esc(c.detailTitle)+'</h1><p class="lede">'+esc(c.detailLead)+'</p><p class="micro">'+esc(c.adult)+'</p><nav class="detail-index" aria-label="'+esc(c.allTools)+'">'+c.features.map(f=>'<a href="#'+f.id+'">'+esc(f.title)+'</a>').join('')+'</nav></div></section>'
    +practiceCatalogue(lang)
    +'<section class="section section-tight"><div class="wrap detail-stack">'+c.features.map(f=>{const v=visual(c,f.id,lang);return '<article class="detail-card" id="'+f.id+'" data-feature="'+f.id+'"><div><div class="feature-top">'+ico(f.icon)+'<h2>'+esc(f.title)+'</h2></div><p class="tag">'+esc(f.premium?c.premiumLabel:c.inApp)+'</p>'+p(f.summary)+p(f.detail)+(additional[f.id] || '')+(f.id==='ai'?plannerInfo:'')+'</div><aside class="example-box"><h3>'+esc(c.example)+'</h3>'+p(f.example)+v+(v?'<p class="illustration-caption">'+esc(c.sample)+'</p>':'')+'</aside></article>';}).join('')+'</div></section>'+closing(c,lang,commerce)+'</main>';
}
function appEntry(c, lang, commerce, offer, copy) {
  const entry = getEntryCopy(lang);
  const tour = getTourCopy(lang);
  const price = new Intl.NumberFormat(lang, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(offer.monthlyUsd);
  const journal = c.features.find(f => f.id === 'journal');
  return `<main id="main" class="entry" tabindex="-1">
    <section class="hero" aria-labelledby="entry-heading"><div class="wrap hero-grid">
      <div class="hero-copy">
        ${label(c.eyebrow)}
        <h1 id="entry-heading">${esc(entry.title)}</h1>
        <p class="lede">${esc(entry.lead)}</p>
        <p class="entry-access">${icon('shield')}<span>${esc(entry.access)}</span></p>
        <p class="entry-help">${esc(entry.signInHelp)}</p>
        ${lang === 'he' ? HEBREW_SIGN_IN_GUIDE : ''}
        <div class="entry-policies">
          <a class="inline-link" href="${pathFor('/privacy', lang)}">${esc(copy.common.privacy)}</a>
          <a class="inline-link" href="${pathFor('/terms', lang)}">${esc(copy.common.terms)}</a>
        </div>
        <div class="hero-buttons">
          ${button(getTrustCopy(lang).signin, appUrl(lang))}
          ${button(tour.nav, pathFor('/tour', lang), 'secondary', false)}
        </div>
        <p class="micro">${esc(c.adult)}</p>
      </div>
      <aside class="entry-art" aria-labelledby="entry-example">
        <div class="entry-paper">
          <h2 id="entry-example">${icon('book')}${esc(journal.title)}</h2>
          <dl>
            <dt>${esc(tour.event)}</dt><dd>${esc(tour.eventText)}</dd>
            <dt>${esc(c.firstThought)}</dt><dd>${esc(c.firstText)}</dd>
            <dt>${esc(c.balanced)}</dt><dd>${esc(c.balancedText)}</dd>
          </dl>
          <small>${esc(c.sample)}</small>
        </div>
      </aside>
    </div></section>
    <section class="wrap entry-plan" aria-labelledby="entry-plan">
      <div>
        <h2 id="entry-plan">${esc(commerce.priceTitle)} · Premium</h2>
        <p class="price"><bdi dir="ltr">${esc(price)} USD</bdi></p>
        ${p(commerce.availability)}
        <a class="inline-link" href="${pathFor('/pricing', lang)}">${esc(c.pricingLink)}${arrow}</a>
      </div>
      <div>
        <h2>${esc(commerce.includedTitle)}</h2>
        ${p(commerce.included)}
        <p><a class="inline-link" href="${pathFor('/tour', lang)}#premium-example">${esc(premiumExampleTitle(lang))}${arrow}</a></p>
        <a class="inline-link" href="${pathFor('/features', lang)}">${esc(c.allTools)}${arrow}</a>
      </div>
    </section>
  </main>`;
}

export function renderIntroduction({ pathname, copy, ui, commerce, offer }) {
  const lang=copy.language, dir=copy.direction, c=getIntroductionCopy(lang);
  const title=pathname==='/app'?getEntryCopy(lang).title:isTrustPath(pathname)?getTrustMeta(pathname,lang).title:isKnowledgePath(pathname)?getKnowledgeMeta(pathname,lang).title:pathname==='/tour'?getTourCopy(lang).title:pathname==='/features'?c.detailTitle:'Mindful Path';
  const body=pathname==='/app'?appEntry(c,lang,commerce,offer,copy):pathname==='/faq'?renderFaq(c,lang,copy,ui,commerce,offer):pathname==='/start'?renderStart(c,lang,copy,ui,commerce):isKnowledgePath(pathname)?renderKnowledge(c,lang,pathname):pathname==='/tour'?renderTour(c,lang):pathname==='/features'?details(c,lang,commerce):home(c,lang,dir,ui,copy,commerce,offer);
  const filmStyles = hasIntroFilm(pathname, lang) ? FILM_CSS : '';
  return '<!doctype html><html lang="'+lang+'" dir="'+dir+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+publicSeoHead({pathname,language:lang,pageTitle:title,copy,ui,commerce})+'<style>'+INTRODUCTION_CSS+KNOWLEDGE_CSS+TRUST_CSS+PRACTICE_CSS+POLICY_NAV_CSS+filmStyles+(['/app','/start'].includes(pathname)?ENTRY_CSS:pathname==='/tour'?PREMIUM_CSS:'')+'</style></head><body'+(pathname==='/'?siteScope:'')+'>'+(pathname==='/'?websiteProperties():'')+header(c,lang,pathname,copy,commerce)+body+footer(c,lang,copy,ui,commerce,pathname)+'</body></html>';
}
