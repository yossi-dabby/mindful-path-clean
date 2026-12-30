import { exampleWeek, premiumExample, premiumExampleTitle } from './premium-example.mjs';
import { practiceWalkthrough } from './practice.mjs';
import { getTourCopy, TOUR_SCREENS } from './tour-copy.mjs';

const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const link = (path,lang) => path+'?lang='+lang;
const heading = (kicker,title,lead) => '<div class="section-heading"><div><p class="eyebrow">'+esc(kicker)+'</p><h2>'+esc(title)+'</h2></div><p class="lede">'+esc(lead)+'</p></div>';
const p = text => '<p>'+esc(text)+'</p>';
const button = (text,path,lang) => '<a class="btn btn-primary" href="'+link(path,lang)+'">'+esc(text)+'<span class="arrow" aria-hidden="true">→</span></a>';
const screen = (c,t,lang,id,preview=false) => {
  const screenshotLanguage=lang==='he'?'he':'en';
  const names={home:t.homeTitle,journal:c.features[0].title,mood:c.features[1].title,path:c.phonePath};
  const desc={home:t.homeDesc,journal:t.journalDesc,mood:t.moodDesc,path:t.pathDesc};
  return '<figure class="tour-screen'+(preview?' tour-screen-preview':'')+'"><div class="tour-device"><img src="/art/tour/'+screenshotLanguage+'-'+id+'.jpg" alt="'+esc(names[id]+'. '+desc[id])+'" width="390" height="844" loading="lazy" decoding="async"></div><figcaption><h3>'+esc(names[id])+'</h3><p>'+esc(desc[id])+'</p><small>'+esc(t.screenCaption)+'</small>'+(lang!==screenshotLanguage?'<small>'+esc(t.screenEnglish)+'</small>':'')+'</figcaption></figure>';
};
const disclosure=(id,title,body,group)=>'<details class="demo-disclosure" data-demo-step="'+id+'"'+(group?' name="'+group+'"':'')+'><summary><span>'+esc(title)+'</span><span class="demo-plus" aria-hidden="true"></span></summary><div class="demo-content">'+body+'</div></details>';
function chart(t,values) {
  const points=values.map((n,i)=>[28+i*264/(values.length-1),113-(n-1)*22]);
  const coord=points.map(([x,y])=>x.toFixed(1)+','+y.toFixed(1)).join(' ');
  return '<div class="tour-chart" dir="ltr"><svg viewBox="0 0 320 145" role="img" aria-label="'+esc(t.value)+'"><g stroke="#d0ded0" stroke-width="1">'+[1,2,3,4,5].map(n=>'<path d="M28 '+(113-(n-1)*22)+'H292"/><text x="12" y="'+(117-(n-1)*22)+'" fill="#486358" stroke="none" font-size="10">'+n+'</text>').join('')+'</g><polyline points="'+coord+'" fill="none" stroke="#2b6d5a" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>'+points.map(([x,y])=>'<circle cx="'+x.toFixed(1)+'" cy="'+y.toFixed(1)+'" r="3.5" fill="#2b6d5a"/>').join('')+'</svg></div><table class="tour-data"><caption>'+esc(t.value)+'</caption><thead><tr><th scope="col">'+esc(t.day || '')+'</th><th scope="col">'+esc(t.value)+'</th></tr></thead><tbody>'+values.map((v,i)=>'<tr><th scope="row">'+(i+1)+'</th><td><bdi>'+v+'/5</bdi></td></tr>').join('')+'</tbody></table>';
}
export function renderTourTeaser(c,lang) {
  const t=getTourCopy(lang);
  return '<section id="tour-preview" class="section section-tight"><div class="wrap tour-teaser"><div class="tour-teaser-copy"><p class="eyebrow">'+esc(t.kicker)+'</p><h2>'+esc(t.teaserTitle)+'</h2><p class="lede">'+esc(t.teaser)+'</p>'+button(t.explore,'/tour',lang)+'</div><div class="tour-mini-screens">'+screen(c,t,lang,'home',true)+screen(c,t,lang,'path',true)+'</div></div></section>';
}
export function renderTour(c,lang) {
  const t={...getTourCopy(lang),day:c.day};
  return '<main id="main" tabindex="-1"><section class="detail-hero"><div class="wrap"><a class="inline-link" href="'+link('/',lang)+'">'+esc(c.backHome)+'</a><p class="eyebrow">'+esc(t.kicker)+'</p><h1>'+esc(t.title)+'</h1><p class="lede">'+esc(t.lead)+'</p><p class="micro">'+esc(c.adult)+'</p><div class="hero-buttons"><a class="btn btn-primary" href="#screens">'+esc(t.screens)+'</a><a class="btn btn-secondary" href="#examples">'+esc(t.demos)+'</a><a class="btn btn-secondary" href="#premium-example">'+esc(premiumExampleTitle(lang))+'</a></div></div></section>'
    +'<section id="screens" class="section section-tight"><div class="wrap">'+heading(t.kicker,t.screens,t.screenNote)+'<div class="tour-screen-grid">'+TOUR_SCREENS.map(id=>screen(c,t,lang,id)).join('')+'</div></div></section>'
    +premiumExample(lang, c.day, c.pricingLink, esc)
    +practiceWalkthrough(lang)
    +'<section id="examples" class="section section-tight"><div class="wrap">'+heading(t.kicker,t.demos,t.demoNote)+'<div class="tour-examples">'
    +'<article class="tour-demo" id="journal-demo" data-demo="journal"><div><h3>'+esc(t.journalTitle)+'</h3>'+p(t.journalLead)+'</div><div class="demo-stack">'+disclosure('event',t.event,p(t.eventText),'journal-example')+disclosure('thought',c.firstThought,p(t.thoughtText),'journal-example')+disclosure('perspective',t.perspective,p(t.perspectiveText),'journal-example')+'</div></article>'
    +'<article class="tour-demo" id="mood-demo" data-demo="mood"><div><h3>'+esc(t.moodTitle)+'</h3>'+p(t.moodLead)+p(t.moodTakeaway)+'</div><div class="demo-stack">'+disclosure('week',t.week,chart(t,exampleWeek),'mood-period')+disclosure('fortnight',t.fortnight,chart(t,[4,3,2,4,3,4,2,...exampleWeek]),'mood-period')+'</div></article>'
    +'<article class="tour-demo" id="practice-demo" data-demo="practice"><div><h3>'+esc(t.practiceTitle)+'</h3>'+p(t.practiceLead)+'<div class="practice-emblem" aria-hidden="true"><svg viewBox="0 0 160 160" width="160" height="160"><circle cx="80" cy="80" r="72" fill="#e9f0e6"/><circle cx="80" cy="80" r="55" fill="#d7e8d7" stroke="#aec9b0"/><circle cx="80" cy="80" r="38" fill="#b9d9c3"/><path d="M53 73h43a11 11 0 1 0-11-11m-32 22h54a9 9 0 1 1-9 9m-45 2h24a7 7 0 1 1-7 7" stroke="#346752" stroke-width="2.8" fill="none" stroke-linecap="round"/></svg></div></div><div class="demo-stack">'+disclosure('notice',t.notice,p(t.noticeText),'practice-example')+disclosure('breathing',t.breathing,p(t.breathingText),'practice-example')+disclosure('return',t.return,p(t.returnText),'practice-example')+'</div></article>'
    +'<article class="tour-demo" id="path-demo" data-demo="path"><div><h3>'+esc(t.pathTitle)+'</h3>'+p(t.pathLead)+p(t.dayDetail)+'</div><div class="demo-stack">'+c.days.map((d,i)=>disclosure('day-'+(i+1),c.day+' '+(i+1)+' · '+d.title,p(d.description),'day-example')).join('')+'</div></article>'
    +'</div><aside class="tour-boundary"><h3>'+esc(c.responsible)+'</h3>'+p(t.noData)+'<a class="inline-link" href="'+link('/privacy',lang)+'">'+esc(c.trustNav)+'</a></aside></div></section>'
    +'<section class="closing"><div class="wrap"><h2>'+esc(c.closing)+'</h2><p class="lede">'+esc(c.closingText)+'</p><div class="hero-buttons">'+button(c.allTools,'/features',lang)+'<a class="btn btn-secondary" href="https://app.mindful-path.me/signin?lang='+encodeURIComponent(lang)+'">'+esc(c.open)+'</a></div></div></section></main>';
}
