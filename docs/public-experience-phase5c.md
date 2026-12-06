# Public Experience & Introduction — phase 5C: technical accessibility and quality assurance
Date: 2026-12-06
Base: PR69 merge 84cc004d970e2fbe64b8d2b8da53af9d9b8a1fd1.

## Scope and changes
Improve accessibility of the 154 public canonical locale URLs without changing the approved brand identity, commercial/legal wording, application authorization, private data, DNS or billing. Target WCAG 2.2 A/AA. This is technical verification, not an accessibility conformity certificate.

- Legacy policy/commercial documents now have a localized skip link, a focusable main landmark, separate header/footer landmarks, distinct localized navigation labels and a link to the branded public introduction. Long German compound headings wrap under user spacing overrides.
- The public homepage uses a correctly leveled standalone section heading. Illustrative mood/analytics graphs link to the accessible fictional data tables in the existing tour.
- Text on article headers and illustration labels has a solid background. The decorative note is repositioned and hidden on insufficiently wide layouts; the sample label occupies its own row. Focus outlines, scroll offsets, constrained locale menus and high-contrast/forced-color styling are improved.
- FAQ and tour disclosure indicators use CSS strokes rather than text glyphs that could overflow at 200% text size. Native details/summary interaction and accessible visible text are preserved.
- No new production script, form, tracking, AI call or application dependency. The pinned axe-core 4.14.1 audit engine is installed in a temporary CI tools directory only. Package manifest and lockfile are unchanged.

## Reproducible audits
scripts/audit-public-accessibility.mjs: 176 document/viewport cases (154 canonical public URLs at desktop plus 22 Hebrew pages at 320 px). Applies WCAG 2.0/2.1/2.2 A/AA tags and best-practice rules. Opens native disclosure content in the test DOM; audits the opened locale menu separately. All 176 cases had zero reported violations. Axe returned 792 incomplete color-contrast nodes (712 decorative arrows, 80 SVG chart-axis numerals). A supplementary computation on their actual solid foreground/background colors measured every node, minimum ratio 6.3945:1, no insufficient ratios or unclassified nodes. This computation is scoped to these specific rendered elements, not a global minimum for every color pair or an independent human visual inspection.

scripts/audit-public-keyboard.mjs: all 154 canonical public URLs. Checks 320px reflow, one H1 and main, localized document language/direction, labeled navigation, heading sequence, actual Tab and skip-link activation, visible focus, 200% text-only enlargement stress at 768px, and WCAG 1.4.12 text-spacing overrides at 320px. All 154 passed; 5,418 visible desktop focusable controls visited and 5,327 internal link instances checked against canonical documents and actual fragment IDs. Disclosures expanded for spacing checks. This is Chromium keyboard interaction and simulated user styles; not a native browser zoom or screen-reader acceptance test.

Initial sample identified unnamed/indistinguishable navigation landmarks. Later text-stress tests found FAQ/tour disclosure glyph overflow and six German policy heading overflows. These were corrected; final gates passed. Locale overlay states were checked separately rather than treating intentionally covered background content as visible.

## Final local verification
- 103 focused public tests passed; 11,962/11,962 tests in 413 files passed (including focused tests).
- Production build and ESLint passed.
- Existing responsive public-document and article matrices: 168 + 224 = 392 successful cases.
- New accessibility matrices: 176 axe cases and 154 keyboard/reflow/spacing cases, all passed. No external/non-read requests allowed by the audit.
- Sitemap remains 154 URLs; no new public content routes or locale count changes.
- Existing optional git-inspection warnings in isolated archive did not fail the suite.
- Representative actual Chromium hero screenshots inspected. CI now runs both new audits and preserves their JSON reports as artifacts.

## Manual acceptance still required
1. On a real Android phone with TalkBack, and on an iPhone with VoiceOver, navigate the public homepage, language menu, FAQ, tour and article. Confirm screen-reader announcements, disclosure expanded/collapsed states, focus movement and link labels in a supported language. Use a synthetic/anonymous session, no personal entries.
2. On desktop with NVDA or another supported screen reader, verify header/main/footer landmarks, heading navigation, skip link, language labels and data table announcements; test native browser 200% zoom and 400% reflow, high contrast and reduced motion. Confirm no focus traps or obscured controls. Other browser/AT combinations require assessment.
3. Review public copy and all seven-language translations with qualified human editors; independently review clinical educational content and limitations. Current AI-assisted drafting disclosure remains unchanged.
4. Complete live registration/sign-in and OAuth acceptance on the real app once approved; do not collect payment or create unnecessary accounts in public-site tests.
5. No claim of WCAG conformance, independent professional review or complete launch readiness until the appropriate manual checks have been completed.

## Next
Successful CI and public verification after merge/publish. Phase 6 advanced SEO, social sharing assets, structured data and performance. Phase 7 controlled domain migration, Search Console and final acceptance. Provider commitments, store requirements and payment readiness are separate unresolved launch dependencies.
