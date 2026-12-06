# Mindful Path Public Experience & Introduction
## Premium launch roadmap — approved scope proposal, 2026-12-06

Goal: a distinctive, welcoming, accessible, content-rich public experience that explains the real Mindful Path product before sign-in. Learn from the competitor's presentation, not its copy, clinical claims or visual identity.

### Non-negotiable boundaries

- Build initially on the existing public information site, info.mindful-path.me. Use isolated candidates and separate reviewed pull requests. No production DNS cutover in phase 1.
- Keep app.mindful-path.me, current sign-in, OAuth, Capacitor routes, Android app links, Apple universal links, private APIs, account-access rules, and data deletion flows intact.
- Adults 18+; CBT-informed self-help, not diagnosis, therapy, crisis response or a promise of improvement. Do not advertise unreleased/restricted forms, unverified store availability, absolute privacy, clinical outcomes, testimonials or review scores that have not been substantiated.
- No live payments, trial claims, pricing changes or store activation. Reuse the approved commercial source and launch availability notice.
- Public tours use synthetic examples only, never real personal records, logs, sensitive forms, or a visitor's mental-health answers. Avoid third-party trackers and AI calls in anonymous demos.
- Support all seven locales (en/he/es/fr/de/it/pt); Hebrew RTL. Core public content remains usable without JavaScript. Keep explicit policy, contact and deletion links.

### Phase 1 — inventory, architecture and technical SEO foundation

Map each proposed product claim to the current route, actual feature behavior, access status and evidence. Separate public, authenticated, premium, reviewer-only and planned features. Define an introduction information architecture and seven-locale content matrix. Establish canonical public origin, descriptive head metadata, consistent hreflang, branded sitemap, robots scope and sharing metadata. Retain noindex on the private app shell; do not change DNS or authentication. The initial OG image may use the existing verified brand icon; a proper social-sharing graphic belongs to phase 2/6.
Gate: all existing legal/commercial pages preserved; 9 current public routes x 7 locales; canonical links and sitemap consistent; no private path listed; no public access expansion; tests, build and reviewed PR. Live HTTP verification follows publish.

### Phase 2 — premium design system

Develop an original botanical visual identity using the existing Mindful Path brand: deep teal, sage, warm ivory, readable typography, responsive layout, subtle motion, coherent navigation, illustrated feature modules, authentic product visuals, custom social-card art, and light/dark-aware design where appropriate. Create desktop/mobile prototype, hero and components; compare multiple layout options internally. The user reviews a working staging preview before the style is finalized.
Gate: responsive at 320/390/768/1440 px; no horizontal scrolling, content overlap or motion without reduced-motion alternative; WCAG 2.2 AA target; clear first CTA above the fold. Original assets with documented usage rights.

### Phase 3 — public product experience

Build public home, feature overview and detail pages around user goals (reflect, practise, follow a path, understand progress). Show the real seven-day path, journal, mood, goals, exercises, journeys, video, experiential activities, AI-assisted reflection and analytics only as verified. Describe limitations near relevant features. Add clear exploration and app entry CTA, sticky navigation on appropriate screen sizes, FAQ entry and clear links to existing public policies. Present premium analytics only with actual commercial entitlement conditions.
Gate: every advertised feature has a traceable source and access label; registration is optional for learning; no new authenticated feature or business logic; complete static HTML.

### Phase 4 — product tour and knowledge center

Capture current app screenshots with clean synthetic data, replace placeholders, label illustrative data, and show representative screens at the right aspect ratios. Add keyboard/touch-accessible non-persistent examples: mood chart, thought-journal example, seven-day overview, and one safe guided exercise demo. No collection of sensitive free text or visitor mood data; no network AI calls.
Create an editorial content model and first eight original articles: CBT basics, thought-emotion-behavior relationship, automatic thoughts, journaling, mood tracking, breathing/mindfulness, AI reflection and limitations, and the seven-day introduction. Include named real editorial/review responsibility, real source references, published/updated dates and accessible illustrations. No fabricated clinician reviews. Separate general educational material from product evidence.
Gate: each demo can be understood without registration; no private API writes, local persistence of mental-health data, or external tracking; editorial review and source/rights verification.

### Phase 5 — internationalization, trust and onboarding bridge

Localize all released public content into seven languages, including accessible names, page titles, FAQ, alt text, article metadata and calls to action. No forced IP redirect; preserve explicit locale. Create FAQs about purpose, age, AI, privacy, availability, pricing, account deletion and support. Improve discoverability of the existing registration/login journey without changing provider callbacks or consent flows. Use accurate privacy disclosures from PR63; support-assisted deletion is not automatic or complete erasure.
Gate: seven-locale completeness, RTL, keyboard navigation, screen-reader review, readable focus and color contrast, preserved legal copy/links; authenticated sessions and OAuth regression suite; no enabled billing.

### Phase 6 — advanced SEO and performance

Expand canonical/sitemap/alternate coverage to newly published pages. Verify titles/descriptions, branded favicon and 1200x630 share assets, Open Graph/social preview, accessible semantic HTML and internal links. Add only appropriate truthful structured data (WebSite/Organization, breadcrumbs, reviewed article data); do not invent review stars, medical credentials, availability or FAQ rich-result eligibility. Use responsive images, local fonts or performant fallbacks, lazy-load below-fold media, optimize CSS/JS and reserve layout space.
Gate: automated SEO checks across every released language and route; 200 canonical URLs; noindex absent on intended public pages; private endpoints remain authenticated; no broken canonical/alternate links. Target mobile Lighthouse performance/accessibility/SEO >=90 under documented test conditions, with manual accessibility review. Target good field Core Web Vitals: LCP <=2.5s, INP <=200ms and CLS <=0.1 at p75 when real field data exists. Lab measurements are not a field pass.

### Phase 7 — acceptance, domain migration and launch

Verify production routing, TLS, DNS ownership, existing store and OAuth redirect URLs, .well-known/assetlinks.json and apple-app-site-association, returnTo behavior, Google/Apple sign-in, native installed clients, public policy links and checkout disabled. Choose a controlled cutover only after owner approval: mindful-path.me becomes public introduction; app.mindful-path.me remains the app; preserve legacy login/register/deep-link and legal routes with tested compatibility. Align canonicals and sitemap with final public origin and use permanent redirects only where old and new content are equivalent. Document rollback. Verify Search Console property/domain ownership, submit sitemap, inspect representative languages and monitor coverage. Do not promise ranking/indexing or claim Search Console submitted without access.
Gate: CI and browser/device regression green, security and public no-auth verification, owner approval of visual preview, legal/pricing consistency, migration/rollback checks, Search Console verification (owner action may be required). Publish only approved changes.

### Rollout notes

Phase 1 fixes the independently verified information-site SEO problems; the Base44 platform-generated description and blocked primary login domain cannot be corrected by an information-site server change alone. Defer primary host routing and platform metadata review to the approved migration. The actual public presentation, articles, demonstrations, and final social artwork are later deliverables, not completed by this foundation.
