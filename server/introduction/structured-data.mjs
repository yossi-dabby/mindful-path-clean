// Script-free Schema.org microdata. Keep editorial claims tied to visible content.
// Google supports microdata alongside JSON-LD; the existing restrictive CSP remains unchanged.
import { PUBLIC_DISCOVERY_ORIGIN, discoveryUrl } from '../public-seo.mjs';
import { LEGAL_CONTACT_EMAIL } from '../../src/components/legal/legalContent.js';
import { BUSINESS_NAME } from '../../src/components/legal/businessDetails.js';
import { INFORMATION_LANGUAGES } from '../../src/lib/publicLegalUrls.js';
import { getKnowledgeCopy } from './knowledge/catalog.mjs';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const orgId=PUBLIC_DISCOVERY_ORIGIN+'/#organization';
const siteId=PUBLIC_DISCOVERY_ORIGIN+'/#website';
const meta=(prop,value)=>'<meta itemprop="'+prop+'" content="'+esc(value)+'">';
const link=(prop,url)=>'<link itemprop="'+prop+'" href="'+esc(url)+'">';
const breadcrumbLabels=['Breadcrumb navigation','ניווט בנתיב ההיכרות','Ruta de navegación','Fil d’Ariane','Brotkrumennavigation','Percorso di navigazione','Caminho de navegação'];
export const siteScope=' itemscope itemtype="https://schema.org/WebSite" itemid="'+siteId+'"';
export const publisherScope=' itemscope itemprop="publisher" itemtype="https://schema.org/Organization" itemid="'+orgId+'"';
export const websiteProperties=()=>meta('name','Mindful Path')+link('url',discoveryUrl('/','en'))+meta('alternateName',new URL(PUBLIC_DISCOVERY_ORIGIN).hostname);
export const publisherProperties=()=>meta('name','Mindful Path')+meta('legalName',BUSINESS_NAME)+link('url',discoveryUrl('/','en'))+link('logo',PUBLIC_DISCOVERY_ORIGIN+'/icons/icon-512.png')+meta('email',LEGAL_CONTACT_EMAIL);
export const articlePublisher=()=>'<span class="article-publisher"'+publisherScope+'><span itemprop="name">Mindful Path</span>'+link('url',discoveryUrl('/','en'))+'</span>';
export const articleProperties=(pathname,lang)=>link('mainEntityOfPage',discoveryUrl(pathname,lang))+meta('inLanguage',lang);
export function articleBreadcrumb(lang){
 const k=getKnowledgeCopy(lang),i=Math.max(0,INFORMATION_LANGUAGES.indexOf(lang));
 // Two real ancestors of the current article. Google does not require repeating the current title.
 const entries=[['/', 'Mindful Path'],['/knowledge',k.nav]];
 return '<nav class="article-breadcrumb" aria-label="'+esc(breadcrumbLabels[i])+'" itemscope itemtype="https://schema.org/BreadcrumbList"><ol>'+entries.map(([path,label],index)=>'<li itemprop="itemListElement" itemscope itemtype="https://schema.org/ListItem"><a itemprop="item" href="'+path+'?lang='+lang+'"><span itemprop="name">'+esc(label)+'</span></a>'+meta('position',index+1)+'</li>').join('')+'</ol></nav>';
}
