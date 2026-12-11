# P5 Coach responsive remediation — 2026-12-11

Candidate for review, not yet published. Baseline: 8887665dce73a09e6478cfc4d55bc9a457d145e3 (PR80).

The owner demonstrated overlap in the live desktop Coach session: full-window fixed positioning placed the header, prompts and composer across the app sidebar. The Coach wizard also reserved bottom-navigation space despite being a full-screen portal. This change keeps the active chat within the app's content boundary, with opaque chrome, independent message scrolling, responsive action-plan panel and an inline human-support link. The modal wizard has distinct header, scrollport and footer, and returns focus to the opening control when dismissed. Existing server calls and agent configuration are unchanged.

The visible viewport and physical safe areas determine available space. Short phone viewports temporarily hide the global mobile bars while retaining the Coach back and human-support controls. Short landscape screens between 768 and 1023 px use a 64 px labelled navigation rail. Below 1280 px, or in short viewports, the action plan uses a modal drawer; wider layouts use a bounded inline panel. An extremely short keyboard viewport can scroll the bounded content rather than overlapping or cutting off the composer.

## Verification

- 48/48 targeted Vitest checks across seven files; targeted ESLint and isolated production build passed.
- 17 distinct successful Playwright executions across the Chromium desktop (9), Chromium mobile emulation (4), and WebKit iPhone emulation (4) profiles, including re-runs of the initially failing checks. Tests use only synthetic mocked API responses on a verified isolated local server, not the live application or real AI responses.
- Active chat: 1440x900, 1024x768, 768x1024, 390x844, 320x568 and 844x390; Hebrew RTL and English LTR; long-message scrolling, layout boundaries, action plan, draft preservation on resize, web and simulated Android keyboard/safe-area geometry (390x420 and 844x220).
- Wizard: desktop/tablet/phone/landscape, including 360x300; three steps, modal dismissal and focus return, simulated Android keyboard and asymmetric insets, draft preservation, mock session creation and transition to chat.
- Initial browser invocation inadvertently reused the sandbox's old preview server and was invalid. Subsequent runs verified the candidate CSS marker on a distinct local port. Narrow-phone controls were compacted after a real layout failure. An intermediate WebKit assertion compared rectangles from different rendering frames during resize; the revised atomic boundary measurement passed.
- No physical mobile/tablet acceptance, signed native release, live-agent response or Paddle eligibility is claimed. The identified crisis-resource labeling and clinical boundary questions remain separate from this layout correction. No production source, account data, agent prompts, billing, DNS or Railway configuration changed. CI and publication remain pending.
