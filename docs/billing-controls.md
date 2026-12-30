# Server billing controls

Use the server settings in the intended Base44 project. A browser switch never authorizes a server request. Leave unused credentials absent. This change does not provision accounts, set secrets or enable sales.

| Channel | Required server configuration | Expected when off |
| --- | --- | --- |
| Stripe | `WEB_BILLING_ENABLED=true`, Paddle and private checkout off | Creation, confirmation and event processing stop before credential reads. |
| Paddle | `PADDLE_ENABLED=true`, matching `PADDLE_ENVIRONMENT`, Stripe and private checkout off | Billing and event processing stop before SDK or storage access. |
| Native | `NATIVE_BILLING_ENABLED=true`, private checkout off | Verification and callbacks stop before credential reads. |
| Private checkout rehearsal | `CREEM_TEST_ENABLED=true`, mode `test`, Stripe explicitly false, Paddle and native off, designated copy, return origin and tester | Both paths reject a disabled or mismatched project before requesting test credentials. |

The server accepts only the exact string `true` for an enabled channel. A competing switch must be absent or `false`. Ordinary native billing may coexist with one web service. Check the platform-supplied app ID before rollout. Unknown or malformed identifiers must never authorize live payments. The main project's ID is the sole live identity. Separate projects are limited to test mode. A test copy needs its own independent credentials and access controls. Never copy live credentials to it.

Stripe uses account secret or restricted keys for the matching environment. Check the verified provider objects as well. Paddle's environment must agree with the project and its existing SDK credential check. Native test purchases require an isolated project and explicit sandbox permission. Keep the client and server switches consistent.

## Review and rollout

1. Review the active channels and pending deliveries before deploying. Provision the intended server settings first if any channel is already in use. If there are outstanding subscriptions, keep reconciliation available while pausing sales. Turning off a server channel also rejects callbacks and can delay cancellations, refunds or renewals. Plan redelivery and reconcile the affected events before reactivation.
2. In a private rehearsal use synthetic records and mocked providers. Check disabled services with stale credentials, conflicting switches, missing identity, mismatched environments, valid delivery, duplicate delivery, cancellation and restore. Verify denied requests produce no new customer or subscription.
3. Treat each scanner warning about an unregistered name as a separate review item. Check the server switch, the actual reference and its disabled behavior. For optional historical review follow [the ownership process](member-ownership-review.md). Without a reviewed grant, history stays unavailable. Never add dummy values or suppress findings to clear a report.
4. After the reviewed code reaches the target project, repeat its security scan. Compare each finding with the reviewed code and confirm there are no unexpected credentials, raw error responses or new permission warnings. Keep dashboard evidence and any account-specific details private.
