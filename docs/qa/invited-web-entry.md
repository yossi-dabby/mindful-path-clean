# Invited web sign-in

Share [the Hebrew entry](https://mindful-path.me/app?lang=he) with invited members. The short public link /signin?lang=he also takes them there after this change. Change the language on the public page before continuing. The site never collects a password. The final button goes directly to the private app with the language, without an account identifier or a destination parameter.

## Provider boundary

Base44 can present its built-in login before the app runs. The [provider guide](https://docs.base44.com/Setting-up-your-app/Managing-login-and-registration) describes automatic browser language selection. Its current built-in list omits Hebrew and Italian. An app.mindful-path.me deep link can still display that screen first. Keep the app private and invitation-only. This change does not enable custom authentication or alter access settings.

## Review before release

1. Check the public entry on narrow screens in both directions. Change language and open each policy link. Use Back and verify the chosen language and invitation notice.
2. In a controlled preview of the public and private hosts, sign out with a synthetic invited account. Verify session cleanup and that the provider accepts the public return address. A local SDK mock can verify the requested destination only. If the provider rejects that address, keep the existing same-origin sign-out destination until corrected.
3. Open the public entry in a fresh session and sign in once. Verify the same language and no second credentials prompt. Repeat in an already signed-in session. Test a non-invited account in an isolated environment and confirm access is still denied.
4. Check the native sign-in and password recovery routes separately. They do not go through the public page.
