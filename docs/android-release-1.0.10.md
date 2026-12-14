# Mindful Path Android 1.0.10 · internal testing

Build **1.0.10 (11)** for `me.mindfulpath.app` from the merged release PR.
The candidate includes PR91's pending text feedback in CBT Therapist and
PR92's fixes for first-message attachments and queued follow-ups through
merge `e2f9c109a24869a88bd826a4e40770570043a87d`. This release PR changes
only the Android version fields and adds this guide.

Keep **1.0.9 (10)** on the internal track during preparation. Confirm that
version code 11 is unused in Play Console before signing. If it has already
been used, agree on a new version before building the release.

## Build from the merged revision

Use a clean Windows checkout of `yossi-dabby/mindful-path-clean` with Node 22,
JDK 21 and Android SDK 36. Run this in PowerShell 7 at the repository root.

```powershell
$ErrorActionPreference = 'Stop'
$origin = git remote get-url origin
if ($LASTEXITCODE -or $origin -notmatch '(?:^|[@/])github\.com[:/]yossi-dabby/mindful-path-clean(\.git)?/?$') { throw 'Check the repository location' }
$changes = git status --porcelain
if ($LASTEXITCODE -or $changes) { throw 'Use a clean checkout and preserve any local work' }
git switch main
if ($LASTEXITCODE) { throw 'Switch to main failed' }
git pull --ff-only origin main
if ($LASTEXITCODE) { throw 'Update failed' }
git merge-base --is-ancestor e2f9c109a24869a88bd826a4e40770570043a87d HEAD
if ($LASTEXITCODE) { throw 'The checkout is missing the reviewed PR92 merge' }
git log -1 --oneline
$gradle = Get-Content -Raw -LiteralPath .\android\app\build.gradle
if ($gradle -notmatch '(?m)^\s*versionCode\s+11\s*$' -or
    $gradle -notmatch '(?m)^\s*versionName\s+"1\.0\.10"\s*$' -or
    $gradle -notmatch '(?m)^\s*applicationId\s+"me\.mindfulpath\.app"\s*$') {
    throw 'Expected me.mindfulpath.app 1.0.10 (11)'
}
$env:VITE_BASE44_APP_ID = '69504b725a07f5aa75aeaf7d'
$env:VITE_BASE44_APP_BASE_URL = 'https://mindful-path-production-7704.up.railway.app'
$env:VITE_BASE44_AUTH_BASE_URL = 'https://mindful-path-75aeaf7d.base44.app'
npm ci
if ($LASTEXITCODE) { throw 'Dependency installation failed' }
npm run android:build
if ($LASTEXITCODE) { throw 'Web build or Android sync failed' }
npm run android:open
if ($LASTEXITCODE) { throw 'Android Studio did not open' }
```

Wait for Gradle sync. Choose **Build → Generate Signed Bundle / APK →
Android App Bundle → release**. Use the registered upload key and enter
passwords only in Android Studio. The diagnostic APK has a different package ID.
CI produces an unsigned release bundle. Keep the keystore and credentials private.

## Verify the newly signed file

Use JDK 21 tools on PATH. Run this in the same checkout without rebuilding.
Use the path shown by Android Studio's **locate** action. Check the printed
certificate SHA-256 against the upload certificate in Play Console.

```powershell
$ErrorActionPreference = 'Stop'
$selected = (Read-Host 'Full path of the new signed AAB').Trim('"')
$aab = (Resolve-Path -LiteralPath $selected).Path
$verification = & jarsigner '-J-Duser.language=en' -verify $aab
if ($LASTEXITCODE -or !($verification -match '^\s*jar verified\.\s*$')) { throw 'Check bundle signature' }
keytool -printcert -jarfile $aab
if ($LASTEXITCODE) { throw 'Unable to read signer' }
Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip = [System.IO.Compression.ZipFile]::OpenRead($aab)
try {
    $root = (Resolve-Path .\dist).Path
    $files = @(Get-ChildItem -LiteralPath $root -File -Recurse | Where-Object { $_.Extension -in '.js','.css','.html' })
    if (!$files.Count -or !(Test-Path .\dist\index.html)) { throw 'Missing web build' }
    if ($zip.Entries.FullName -match '^base/assets/public/.*\.pdf$') { throw 'Unexpected bundled PDF' }
    foreach ($entry in $zip.Entries) {
        if ($entry.FullName -match '^base/assets/public/(.+\.(?:js|css|html))$') {
            $relative = $Matches[1]
            # Capacitor adds these two empty files during Android sync.
            if (($relative -in 'cordova.js','cordova_plugins.js') -and $entry.Length -eq 0) { continue }
            if (!(Test-Path -LiteralPath (Join-Path $root $relative) -PathType Leaf)) { throw "Unexpected web asset $relative" }
        }
    }
    foreach ($file in $files) {
        $relative = $file.FullName.Substring($root.Length + 1).Replace('\','/')
        $entry = $zip.GetEntry("base/assets/public/$relative")
        if (!$entry) { throw "Missing $relative" }
        $stream = $entry.Open()
        try { $actual = (Get-FileHash -InputStream $stream -Algorithm SHA256).Hash }
        finally { $stream.Dispose() }
        if ($actual -ne (Get-FileHash -LiteralPath $file.FullName -Algorithm SHA256).Hash) { throw "Stale $relative" }
    }
    foreach ($marker in 'account-access-loading','chat-local-message','chat.delivery.pending','support-back','risk-panel-dismiss','therapist-chat-input','coach-chat-input') {
        if (!(Select-String -LiteralPath $files.FullName -Pattern $marker -SimpleMatch -Quiet)) { throw "Missing $marker" }
    }
    Write-Host "Verified $($files.Count) packaged web files."
} finally { $zip.Dispose() }
Get-FileHash -LiteralPath $aab -Algorithm SHA256
```

## Internal track handoff

Keep the signed AAB local until the owner approves the internal rollout.
Use the existing **Internal testing** group. In the preview, check that the
new bundle is **11 (1.0.10)** and that **10 (1.0.9)** is excluded. Review
warnings before publishing. Leave other tracks unchanged.

Suggested notes for the existing English locale

```text
<en-US>
- CBT chat now shows your text while it waits to send.
- Improved handling of a first message with an image.
- Follow-up messages stay in order while a reply is being generated.
</en-US>
```

## Measure on the updated phone

1. Update 1.0.9 in place through the internal track. Check that Android shows 1.0.10 and that existing conversations are available. Use a test account and synthetic messages.
2. On the same device and network, send the same short Hebrew request in CBT Therapist and AI Coach, such as "הצע שלוש דרכים לסדר את משימות היום". Use plain text without attachments. Time a new conversation and two follow-ups per agent, waiting for each answer to finish. Note the device model, Android version and network.
3. Start **both timers at the tap on Send**. Record the first visible copy of the user's message and the complete reply separately. Count the pending bubble as the first visible copy. Use video frames if needed and keep recordings private.

| Agent | 1.0.9 observed time to visible text | 1.0.9 observed time to full reply | 1.0.10 evaluation |
| --- | ---: | ---: | --- |
| CBT Therapist | ~3 s | ~9 s | Target under 0.5 s to visible text. Record full reply time separately. |
| AI Coach | ~1 s | ~6 s | Use as a comparison. Check for regressions. |

The earlier observations are reference points. Server response times vary.
Record the individual results, including any slow attempts. A local preview
does not confirm that the server has received the message.

For optional browser diagnostics on a test account, open `/Chat?_s2debug=1`
and filter the debug console for `[S2Debug] chat-send-ms`. Offsets such as
`preview_dom`, `post`, `ack` and `reply_dom` are cumulative milliseconds
from the same tap. Subtract offsets to estimate stage duration. DOM timings
describe rendering progress and cannot verify the visible frame on the phone.
Keep only the numeric timings and avoid sharing conversation content or raw logs.

## Regression checks

- Send a plain text message twice, waiting for each reply. Each send should leave one confirmed copy. Type a new draft while a reply is pending and check that it survives.
- Start a new CBT conversation with a small, non-personal image and a question. Verify that saving completes, one message appears and one reply arrives.
- While a reply is still being generated, send a follow-up. Check the pending state, the order of the two replies and the absence of duplicates after reopening the conversation.
- In a controlled failure test, verify that failed text is recoverable and newer typing is preserved. Return to the conversation and check for unintended resends.
- Rotate with the keyboard open. Check the pending message, Send, Human Support and the safety notice. Return from Human Support with Android Back and verify the draft and history.
- Use the approved synthetic crisis fixture. Check that delivery is blocked, resources are accessible and returning to chat does not replay the message. Do not contact a live service during testing.

Last updated 2026-12-14.
