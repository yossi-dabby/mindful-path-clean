# Reviewing ownership before release

This change does not modify existing rows. Keep production unchanged until both data access and the operational rollout have been reviewed. Use an isolated app with fictitious data for all rehearsal steps.

## Ordinary records

Goal, MoodEntry, ThoughtJournal, UserExerciseProgress, MindGameActivity, UserStreak, UserPoints, Badge and DailyFlow use the immutable creator ID. The adult-policy and pending-deletion conditions remain mandatory. A user who re-registers with the same email does not inherit the previous account. Exports, removal and retention must use the same identity. Rehearse these operations with two synthetic accounts, including an older account that used the same address.

AppNotification previews remain creator-owned. Server deliveries carry a locked recipient ID and routing marker. Validate that the target can open, mark and delete them, that the sender cannot read another person's notices, and that clients cannot write either routing field. Preserve old unverified notices for review.

Subscription is service-managed. Only the stable billing owner can read it. Do not attach records based on email, plan label or creator. Verify provider references and explicit subject before billing recovery. Preserve unlinked free trials separately. A missing subscription is not a premium entitlement. No checkout settings or provider credentials should be changed for this release.

## Optional review of past activity

The historical panel is disabled by default. It supports a single separately verified source and destination per app. It never transfers records or adds points to the current account. It shows only completed games, the sum of recorded exercise completion counters and the highest saved point balance. It cannot read subscriptions, mood notes or journals.

1. Verify continuity of identity independently of the reused email. Confirm that the source account has been retired and there is no erasure request or reason to withhold access. Keep all evidence and identifiers outside source control. Stop if any evidence is missing.
2. In a trusted read-only review, collect just the retired creator's records. Read the three exact projections listed in the handler in pages sorted by ID. Confirm every ID and date. Records must predate creation of the destination account. Inspect possible duplicate exercise snapshots before accepting a total.
3. Review the inventory and use the exported `inventoryDigest` helper on pairs of entity name and projected row in the secure review environment. The digest covers IDs, timestamps and counters. It checks inventory continuity, it cannot prove identity. Store no personal data in source code or client configuration.
4. After separate approval, configure the private server secret `MEMBER_HISTORY_REVIEW` with a JSON object containing `appId`, `source`, `target`, `digest` and `expiresAt` in epoch milliseconds. Check that the platform supplies the matching `BASE44_APP_ID`. Keep validity short. Limit the UI switch `VITE_VERIFIED_HISTORY_ENABLED` to the approved build. The client sends only an empty object.
5. Confirm that the verified viewer alone sees the separate panel and that a different account sees nothing. Test refusal for an active source account, expired review, pending erasure, changed inventory and wrong app. Revoke by removing the server secret. Do this before any identity, deletion or consent change. Refresh the client to clear the last displayed snapshot.

## Rollout and rollback

Before release, reconcile every ID discrepancy in a private review log. Classify uncertain histories as held for review. Record counts and retain a protected recovery point under the existing data policy. Never commit a data export. Rehearse provider validation of the rules and tests for legitimate delivery and denial in the private app. Validate billing from service-created synthetic rows with an explicit owner and a mismatched creator. Keep actual provider transactions off.

Coordinate the client, entity and function releases. Check ordinary-account access, settings, exports and exercise writes immediately afterward. On a discrepancy stop the rollout and disable optional history. Restore a previously validated compatible release only if it preserves account isolation. Do not roll back by joining on email, mass editing ownership or deleting old records.
