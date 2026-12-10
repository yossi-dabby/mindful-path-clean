# Paddle P4 — privacy disclosure consistency (2026-12-11)

Candidate for review; production verification is pending merge and publication.

The seven localized retention summaries in legalContent.js and legalContentAdditional.js previously denied confirmation of a support-assisted conversation-erasure process, in conflict with the later providerPrivacyLimits disclosure. The corrected summaries distinguish hiding a conversation, deleting a local account or record, and support-assisted removal of a specific user's conversations and messages from the live Base44 database. Files and saved agent memories require separate handling. The detailed provider limits remain unchanged, including confirmation requirements and limitations on backups and other provider copies.

Basis: the app-specific support response documented in docs/provider-erasure-support-workflow.md. This does not represent a new confirmation from Base44, a new deletion API, a test of actual erasure, or confirmation of all-copy deletion. The 60-day analytics and 7-day table backup statements remain qualified. The unresolved Enterprise training, personal-data processing, logs and platform-backup commitments remain disclosed.

The privacy notice effective date is 2026-12-11; terms and chat consent versions remain unchanged because this correction does not change processing or consent requirements. Both public and in-app legal rendering use getLegalCopy. The public deletion guidance and FAQ continue to use the same detailed provider limitations.

Validation in an isolated archive of 86f37da9b79f269acec19cc2f2c4489525ed5544: 172/172 tests in ten files (including 15 new disclosure checks), targeted ESLint passed. Coverage includes all seven languages, public privacy/deletion/FAQ rendering, provider erasure, account deletion receipt, public SEO and domain migration. No live user records, actual deletions, AI agents, payment code, DNS, Railway configuration or processing behavior changed.

After merge/publication: verify all seven public privacy pages, the in-app notice and unchanged provider-limit disclosures; verify the deployment and redirects. P4 closes the wording inconsistency only, not the remaining provider commitments or Paddle eligibility.
