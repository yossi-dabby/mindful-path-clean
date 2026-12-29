# First practice and return visits

## Review scope

The change is local to the client. It requires Capacitor sync and a fresh native build for phone notifications. Publishing the website alone only enables the web experience. No schema changes, server jobs, billing changes, third-party messaging, or migrations are required.

| Surface | What the member can expect |
| --- | --- |
| Exercise completion or first Starter Path day | One optional offer after the save is confirmed and existing dialogs close. A failed eligibility read suppresses the offer. |
| Notifications in Settings | Enable, change the local hour, or turn off on this installation. A prior preference supplies the default, otherwise 09:00. |
| Browser | A Home card after the chosen hour while the app is open, starting the next day. Dismissal or a completed practice hides it for the day. |
| Android and iOS apps | A local repeating calendar notification. The first eligible time can be later today. The device may delay or silence it. It contains generic wording and no practice content. |
| Returning member | With personalization on, Home links to the most recently updated active journey available in this language. The link checks both identifiers and account ownership before opening existing progress. |
| Days 8 through 14 | With personalization on, Home summarizes days 1 through 7 and offers a permanent dismissal. Minutes count only when every completion in that aggregate belongs to that week. Unmeasured or ambiguous time is omitted. No clinical outcomes are inferred. |

The first exercise is determined from owned exercise aggregates, the Starter Path record and prior journey progress. Duplicate checks cover daily and exercise notification preferences and active daily Goals or Journal reminders matching a built-in practice label in any supported language. Deliberately different free-text reminders retain their existing meaning. No existing schedule is edited or reactivated by the offer.

One reserved phone notification ID is replaced on edits. Cancel targets only that ID. The client checks the pending list before confirming and attempts to restore the old alarm after an edit failure. Sign-out and account switches retire the device reminder. Clearing local data loses local history. Separate installations cannot coordinate simultaneous manual opt-ins offline. A system reminder may still fire after someone already practiced that day.

## Measurement

The existing analytics client receives only a channel (device or home) and a decision (undecided, accepted or declined) in custom properties. No answers, titles, practice times, personal details, or user IDs are added to those properties. The app's analytics disable flag is honored. Exercise completion is independent of analytics success.

| Event | Count |
| --- | --- |
| practice_reminder_offered | First exposure after the completion and conflict checks |
| practice_reminder_accepted | Explicit save through the offer, confirmed on this installation |
| practice_reminder_declined | Skip, close or dismiss the offer |
| practice_reminder_return_d2 | App opened or foregrounded one local calendar day after day 1 |
| practice_reminder_return_d7 | App opened or foregrounded six local calendar days after day 1 |

Use accepted / offered for opt-in. For each matured exposure cohort use returns on the corresponding day / offers, broken down by channel and initial decision. The browser and native clocks use local dates across daylight saving changes. A tab left open at midnight does not count as a new visit. Exposure and return flags are per account and installation. Event delivery is best effort. These numbers describe behavior and do not establish causation.

## Release checks

1. Run npm ci, npm run lint, npm run typecheck, npm test and npm run build. Run the Playwright practice-return, daily-practice and member-preferences suites with synthetic users. Run npx cap sync android and npx cap sync ios.
2. Before a mobile release, build with a non-production app configuration. On a physical Android phone and iPhone set a reminder a few minutes ahead. Check denial, retry via device settings, permission grant, locked-screen delivery, background and closed-app delivery, and opening the app. Allow for Android battery management.
3. Change the hour and verify the earlier reminder is gone. Test a device restart, time-zone change, disabling, logout, account switching and retention of an unrelated notification. Confirm the next day only one notification appears. Do not use real member histories.
4. Verify event ingestion in a private analytics environment before interpreting opt-in or retention rates. The automated checks use fixtures and simulated native calls. They cannot establish actual delivery or ingestion.
5. For a rollback, turn off the practice reminder on test installations first. A native rollback must cancel ID 1620377001 before dropping the plugin, since removing web code cannot revoke a scheduled OS notification.
