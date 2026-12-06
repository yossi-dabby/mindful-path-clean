# Support-assisted agent data erasure — December 2026

Base44's app-specific support reply (item 3) states that support can delete a specific app user's agent conversations and messages from the live database, using the app user ID. Written confirmation should give the date, covered agents and number of conversations. Conversation files need separate storage deletion; saved agent memories need separate dashboard review. This is not a promise about logs, training, backups or other copies.

## Operator procedure

1. A self-service account deletion creates a service-only ProviderErasureRequest before account removal. It retains the authenticated app user ID, not email, message contents or journal data. The user receives a request reference, not a claim of completed provider erasure. Existing managed-private-file requests are separate.
2. In AdminFeatureFlags, open Agent data erasure requests and refresh. Open the individual request. A definitive User.get not-found response is required before the user ID is displayed for support submission. An existing account or uncertain lookup blocks submission; escalate rather than bypass the check.
3. Send the ID in a private Base44 support ticket. Ask for ALL the user's agents, including any benchmark or prior agent variants, and all their messages. Ask separately whether files or saved memories exist; verify only this user's records. Record the ticket reference after sending. Do not use the queue to delete active users or individual conversations. Do not include conversation content.
4. Record confirmation only when written support evidence states the deletion date, covered agents and count, and confirms all the user's in-app agent conversations/messages were removed from the live database. Zero is allowed only with an explicit written confirmation. Use canonical agent identifiers in the evidence. Do not infer full coverage from partial evidence.
5. Record separate file and memory review only after verifying deletion or confirmed absence. For files, request written storage deletion evidence; for memories, use the dashboard only if the correct user's memories can be reliably identified; otherwise ask support to assist. Do not remove other users' memories. Managed private attachments remain tracked in their original queue.
6. After both reviews are recorded, explicitly clear the retained app user ID. The limited ticket reference, dates, agent identifiers and counts remain as audit evidence. These records and support tickets may still be indirectly identifying. Establish a bounded audit retention schedule with the privacy specialist; do not describe this as anonymous or all-copy deletion.

## Limits and rollout

- No automatic provider call, no external email, no real user deletion in tests.
- Admin confirmation is an attestation of written evidence, not provider API verification. Operators must use one queue processor at a time; the Base44 entity update is not a transactional compare-and-swap.
- Unknown 404 behavior, schema/function rollout, dashboard memory lookup after account removal and the provider response need live verification with an explicitly authorized disposable test account before closure.
- Historical deletions and account-deletion requests received by email require a separately verified operator workflow; do not reconstruct IDs from names or emails or submit deletion for an active account. Retention cleanup remains archive-only for agent conversations.
- Deploy entity schema and function before the updated deleteMyAccount function and public UI. Verify direct entity RLS and service access on the deployed app. Do not enable real deletion tests without explicit scope.
- Ask Base44 to confirm whether saved memories can be identified/deleted after account removal, maximum support turnaround, storage scope, backup/log/training handling, and whether there is a supported deletion API.
