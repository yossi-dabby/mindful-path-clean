// Keep the purchase terms visible before sign-in, even without JavaScript.
// Page titles and links use the same translations as the public documents.
export function policyNavigation(copy, commerce, escapeHtml, currentPath) {
  const links = [
    ['/pricing', commerce.pricing],
    ['/terms', copy.common.terms],
    ['/refunds', commerce.refunds],
    ['/privacy', copy.common.privacy],
  ];
  const anchors = links.map(([path, label]) => {
    const current = path === currentPath ? ' aria-current="page"' : '';
    return `<a href="${path}?lang=${copy.language}"${current}>${escapeHtml(label)}</a>`;
  });
  return `<nav class="policy-nav" aria-label="Mindful Path · ${escapeHtml(commerce.policies)}">${anchors.join('')}</nav>`;
}

export const POLICY_NAV_CSS = `
header .policy-nav{display:flex;align-items:stretch;justify-content:center;flex-wrap:wrap;gap:0 24px;padding-inline:14px;border-top:1px solid #d5dfd3;background:#eff5f1}
header .policy-nav a{display:flex;align-items:center;justify-content:center;min-height:44px;padding:5px 2px;text-align:center;color:#194d44;font-size:13px;line-height:1.35;font-weight:600;text-decoration:none;overflow-wrap:anywhere}
header .policy-nav a:is(:hover,:focus-visible,[aria-current]){text-decoration:underline;text-underline-offset:4px}
header .policy-nav a:focus-visible{outline:2px solid currentColor;outline-offset:-2px}
@media(max-width:760px){header .policy-nav{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 8px;padding-inline:8px}}
@media(max-width:420px){
  .site-header .nav{padding-block:6px;row-gap:4px}
  .site-header .navlinks{padding-top:0;column-gap:10px}
  .hero{padding-top:16px}
  .hero-copy{padding-block:0}
  .hero-copy h1{font-size:clamp(30px,9vw,37px)}
  .hero-copy .lede{line-height:1.55;margin-block:12px 16px}
}
@media(min-width:901px) and (max-width:1150px){.site-header{position:relative;top:auto}}
@media(min-width:1151px) and (min-height:601px){html{scroll-padding-top:186px}}
`;
