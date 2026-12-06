import { KNOWLEDGE_ARTWORK as themes } from './artwork.mjs';
import { articleProperties, articlePublisher, articleBreadcrumb } from '../structured-data.mjs';
import { shareImagePath, SHARE_WIDTH, SHARE_HEIGHT } from '../share-cards.mjs';
import { getKnowledgeCopy, getKnowledgeCards, getArticle, articleMinutes, KNOWLEDGE_PREPARED_DATE } from './catalog.mjs';
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const link=(path,lang)=>path+'?lang='+lang;
const p=value=>'<p>'+esc(value)+'</p>';
const arrow='<span class="arrow" aria-hidden="true">→</span>';
const btn=(text,href,kind='primary')=>'<a class="btn btn-'+kind+'" href="'+esc(href)+'">'+esc(text)+arrow+'</a>';
const kicker=value=>'<p class="eyebrow">'+esc(value)+'</p>';
function art(slug,category) {
 return '<div class="knowledge-art art-'+category+'" aria-hidden="true"><svg viewBox="0 0 180 160" width="180" height="160" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round" stroke-linecap="round" focusable="false">'+themes[slug]+'</svg></div>';
}
function articleLink(card,lang,k) {
 return '<a class="article-read" href="'+link(card.path,lang)+'" aria-label="'+esc(k.read+': '+card.title)+'">'+esc(k.read)+arrow+'</a>';
}
function card(item,lang,k) {
 return '<article class="knowledge-card" data-article="'+item.slug+'">'+art(item.slug,item.category)+'<div class="knowledge-card-copy"><span class="knowledge-category">'+esc(k[item.category])+'</span><h3>'+esc(item.title)+'</h3><p>'+esc(item.description)+'</p>'+'<small>'+item.minutes+' '+esc(k.minutes)+'</small>'+articleLink(item,lang,k)+'</div></article>';
}
function editorial(k,lang,c) {
 return '<aside class="editorial-note" aria-labelledby="editorial-heading"><h2 id="editorial-heading">'+esc(k.editorial)+'</h2>'+p(k.editorialNote)+'<p class="editorial-contact">'+esc(k.contact)+' <a class="inline-link" href="'+link('/contact',lang)+'">'+esc(c.infoNav)+'</a></p></aside>';
}
export function renderKnowledgeTeaser(c,lang) {
 const k=getKnowledgeCopy(lang),items=getKnowledgeCards(lang);
 return '<section id="knowledge-preview" class="section"><div class="wrap"><div class="section-heading"><div>'+kicker(k.nav)+'<h2>'+esc(k.teaserTitle)+'</h2></div><p class="lede">'+esc(k.teaser)+'</p></div><div class="knowledge-grid knowledge-teaser-grid">'+[items[0],items[3],items[5]].map(item=>card(item,lang,k)).join('')+'</div>'+'<div class="knowledge-cta">'+btn(k.all,link('/knowledge',lang))+'</div></div></section>';
}
export function renderKnowledge(c,lang,pathname) {
 const k=getKnowledgeCopy(lang);
 const items=getKnowledgeCards(lang);
 if(pathname==='/knowledge')return '<main id="main" tabindex="-1"><section class="detail-hero knowledge-hero"><div class="wrap"><a class="inline-link" href="'+link('/',lang)+'">'+esc(c.backHome)+'</a>'+kicker(k.kicker)+'<h1>'+esc(k.title)+'</h1><p class="lede">'+esc(k.lead)+'</p><p class="micro">'+esc(c.adult)+'</p><div class="hero-buttons">'+btn(k.library,'#library')+'</div></div></section><section id="library" class="section section-tight"><div class="wrap"><div class="section-heading"><div>'+kicker(k.nav)+'<h2>'+esc(k.library)+'</h2></div></div>'+'<nav class="detail-index knowledge-topics" aria-label="'+esc(k.topics)+'">'+['cbt','practice','ai','journey'].map(cat=>'<a href="#topic-'+cat+'">'+esc(k[cat])+'</a>').join('')+'</nav><div class="knowledge-featured"><div>'+kicker(k.featured)+'<h2>'+esc(items[0].title)+'</h2><p class="lede">'+esc(items[0].description)+'</p>'+articleLink(items[0],lang,k)+'</div>'+art(items[0].slug,items[0].category)+'</div>'+['cbt','practice','ai','journey'].map(cat=>'<section id="topic-'+cat+'" class="knowledge-topic"><h2>'+esc(k[cat])+'</h2><div class="knowledge-grid">'+items.filter(item=>item.category===cat).map(item=>card(item,lang,k)).join('')+'</div></section>').join('')+editorial(k,lang,c)+'</div></section></main>';
 const article=getArticle(pathname,lang);
 if(!article)throw new Error('Unknown knowledge article');
 const related=items.filter(item=>item.slug!==article.slug).sort((a,b)=>Number(b.category===article.category)-Number(a.category===article.category)).slice(0,3);
 return '<main id="main" tabindex="-1"><article class="article-page" data-knowledge-article="'+article.slug+'" itemscope itemtype="https://schema.org/Article">'+articleProperties(pathname,lang)+'<header class="article-header"><div class="wrap">'+articleBreadcrumb(lang)+'<div class="article-heading-grid"><div>'+kicker(k[article.category])+'<h1 itemprop="headline">'+esc(article.title)+'</h1><p class="lede" itemprop="description">'+esc(article.description)+'</p><p class="article-meta">'+articlePublisher()+'<span>'+articleMinutes(article)+' '+esc(k.minutes)+'</span><span>'+esc(k.prepared)+' <time datetime="'+KNOWLEDGE_PREPARED_DATE+'">'+esc(new Intl.DateTimeFormat(lang,{dateStyle:'long',timeZone:'UTC'}).format(new Date(KNOWLEDGE_PREPARED_DATE+'T12:00:00Z')))+'</time></span></p></div><img class="article-cover" itemprop="image" src="'+shareImagePath(pathname,lang)+'" alt="" width="'+SHARE_WIDTH+'" height="'+SHARE_HEIGHT+'" decoding="async"></div></div></header><div class="wrap article-layout"><aside class="article-toc"><h2>'+esc(k.contents)+'</h2><nav aria-label="'+esc(k.contents)+'">'+article.sections.map(([title],i)=>'<a href="#part-'+(i+1)+'">'+esc(title)+'</a>').join('')+'<a href="#article-example">'+esc(k.example)+'</a><a href="#article-sources">'+esc(k.sources)+'</a></nav></aside><div class="article-body"><div itemprop="articleBody"><p class="article-lead">'+esc(article.lead)+'</p>'+article.sections.map(([title,content],i)=>'<section id="part-'+(i+1)+'"><h2>'+esc(title)+'</h2>'+p(content)+'</section>').join('')+'<aside id="article-example" class="article-example">'+kicker(k.example)+'<h2>'+esc(article.exampleTitle)+'</h2>'+p(article.example)+'</aside><aside class="article-takeaway"><h2>'+esc(k.takeaway)+'</h2>'+p(article.takeaway)+'</aside></div><section class="article-tool"><h2>'+esc(k.tryTool)+'</h2><div class="hero-buttons">'+btn(c.features.find(f=>f.id===article.feature)?.title||c.allTools,link('/features',lang)+'#'+article.feature)+(article.demo?btn(k.tryDemo,link('/tour',lang)+'#'+article.demo,'secondary'):'')+'</div></section><section id="article-sources" class="article-sources"><h2>'+esc(k.sources)+'</h2>'+p(k.sourceNote)+'<ul>'+article.sources.map(source=>'<li><span>'+esc(source.org)+'</span><a href="'+esc(source.url)+'" lang="en" dir="ltr" rel="noopener noreferrer">'+esc(source.title)+'</a></li>').join('')+'</ul></section>'+editorial(k,lang,c)+'</div></div></article><section class="section section-tight"><div class="wrap"><h2 class="knowledge-related-heading">'+esc(k.related)+'</h2><div class="knowledge-grid">'+related.map(item=>card(item,lang,k)).join('')+'</div><div class="knowledge-cta">'+btn(k.all,link('/knowledge',lang),'secondary')+'</div></div></section></main>';
}
