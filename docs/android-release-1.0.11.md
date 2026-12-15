# Mindful Path Android 1.0.11 · internal testing

Target **1.0.11 (12)** for `me.mindfulpath.app`. The starting point is the
[PR 100 merge](https://github.com/yossi-dabby/mindful-path-clean/commit/7bda0fd8ede6319494a4e62b61a6dbd1be48ed08).
It includes PRs 94–100, covering chat startup, attachments, pending messages,
session history, similar replies, Hebrew rendering and workday checks.
The release change is limited to the Android version and this guide.

Keep **1.0.10 (11)** on the internal track during preparation. Check the
package in Play Console and review all uploaded bundles, including drafts
and other tracks. Confirm that 12 is unused and higher than the existing
codes before finalizing the release. If a newer upload exists, update the
candidate and rerun the Android build. CI builds an unsigned AAB for review.
No Play upload is part of this build.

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
git merge-base --is-ancestor 7bda0fd8ede6319494a4e62b61a6dbd1be48ed08 HEAD
if ($LASTEXITCODE) { throw 'The checkout is missing the reviewed PR100 merge' }
$source = git rev-parse HEAD
if ($LASTEXITCODE) { throw 'Could not resolve the build revision' }
$remote = git rev-parse origin/main
if ($LASTEXITCODE -or $source -ne $remote) { throw 'Use the exact merged main revision' }
Write-Host "Record the build revision $source"
$gradle = Get-Content -Raw -LiteralPath .\android\app\build.gradle
if ($gradle -notmatch '(?m)^\s*versionCode\s+12\s*$' -or
    $gradle -notmatch '(?m)^\s*versionName\s+"1\.0\.11"\s*$' -or
    $gradle -notmatch '(?m)^\s*applicationId\s+"me\.mindfulpath\.app"\s*$') {
    throw 'Expected me.mindfulpath.app 1.0.11 (12)'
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

Use JDK 21 tools on PATH. Run this in the same PowerShell session without
rebuilding or changing the checkout. Use the upload certificate in the
app's Play Console signing settings, distinct from the app signing certificate.
Use the path shown by Android Studio's **locate** action.

```powershell
$ErrorActionPreference = 'Stop'
$current = git rev-parse HEAD
if ($LASTEXITCODE -or !$source -or $current -ne $source) { throw 'Build revision changed' }
$selected = (Read-Host 'Full path of the new signed AAB').Trim('"')
$aab = (Resolve-Path -LiteralPath $selected).Path
if ([IO.Path]::GetExtension($aab) -ne '.aab') { throw 'Choose an Android App Bundle' }
$verification = & jarsigner '-J-Duser.language=en' -verify $aab 2>&1
if ($LASTEXITCODE -or !($verification -match '^\s*jar verified\.\s*$')) { throw 'Check bundle signature' }
if ($verification -match 'unsigned entries') { throw 'Bundle contains unsigned entries' }
$certificate = & keytool '-J-Duser.language=en' -printcert -jarfile $aab
if ($LASTEXITCODE) { throw 'Unable to read signer' }
$expected = (Read-Host 'Play Console upload certificate SHA-256') -replace '[:\s]', ''
if ($expected -notmatch '^[0-9a-fA-F]{64}$') { throw 'Expected a SHA-256 fingerprint' }
$fingerprints = @($certificate | Select-String -Pattern '^\s*SHA256:\s*([0-9a-fA-F:]+)\s*$')
if (!$fingerprints.Count -or ($fingerprints[0].Matches[0].Groups[1].Value -replace ':', '') -ne $expected) { throw 'Wrong upload certificate' }
Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip = [System.IO.Compression.ZipFile]::OpenRead($aab)
try {
    $root = (Resolve-Path .\dist).Path
    $files = @(Get-ChildItem -LiteralPath $root -File -Recurse | Where-Object { $_.Extension -in '.js','.css','.html' })
    if (!$files.Count -or !(Test-Path .\dist\index.html)) { throw 'Missing web build' }
    if ($zip.Entries.FullName -match '\.pdf$') { throw 'Unexpected bundled PDF' }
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
    foreach ($marker in 'account-access-loading','chat-local-message','chat.delivery.pending','support-back','risk-panel-dismiss','therapist-chat-input','coach-chat-input','chat-opening','assistant-reply-review','local-image-preview') {
        if (!(Select-String -LiteralPath $files.FullName -Pattern $marker -SimpleMatch -Quiet)) { throw "Missing $marker" }
    }
    Write-Host "Verified $($files.Count) packaged web files."
} finally { $zip.Dispose() }
Get-FileHash -LiteralPath $aab -Algorithm SHA256
```

Check the signed bundle in Android Studio's APK Analyzer. Inspect the base
manifest for `me.mindfulpath.app`, version 1.0.11 and code 12. Retain the
source commit and signed file SHA-256 locally. Signing changes the bundle
hash, so record it separately from the unsigned CI artifact.

## Internal test handoff

Keep the signed AAB local pending approval for internal testing. Once
approved, use the existing internal group and check the preview for
**12 (1.0.11)** with **11 (1.0.10)** excluded. Review warnings and leave
other tracks unchanged.

Suggested notes for the existing English locale

```text
<en-US>
- Start typing while a new chat opens.
- Improved attachment previews and the display of document replies.
- More consistent message progress, conversation history and drafts.
- Improved Hebrew formatting and workday checks.
</en-US>
```

## Device acceptance

Follow the [Hebrew scenario list](chat-94-98-qa-he.md) on an upgraded
phone using the synthetic fixtures. Replace the planning label PR99 in
that list with this release candidate and record the actual build ID.

1. Upgrade from 1.0.10 in place. Check the installed version, retained sign-in, consent state, conversation titles, pins and history.
2. Use both chat entry points. Type before the greeting, press Enter, then send explicitly after the greeting. Expect a single send. Switch chats and verify that drafts and attachments remain separate.
3. Send three messages in each of CBT and Coach. Measure visible text, progress continuity and the complete reply from the same tap. Target under 0.5 seconds to local display. Record network, device and OS. Retry with the keyboard open in landscape and after backgrounding. Check Human Support and Android Back.
4. Test photo selection, camera, removal and reselection. Check the 150-minute PNG separately from the PDF with code QN-4827, four rows and 125 minutes. Confirm the first answer, attachment continuity and restored history. Test a failed upload and a deliberate retry.
5. Send two rapid questions. Check ordering, repeated answer prefixes and the next draft. Test deletion failure with synthetic data in a controlled environment. Verify that a late failure cannot switch chats or move a file.
6. Check Hebrew line breaks, copying and the single 25–45 minute focus recommendation, including “בין 25 ל־45 דקות”. A 60-minute block plus two small-task windows should trigger both notes. A 40-minute block plus one window should trigger neither.

Record failures separately from web QA and CI. Keep credentials, user content,
signing keys and raw logs out of the repository.

Last updated 2026-12-15.
