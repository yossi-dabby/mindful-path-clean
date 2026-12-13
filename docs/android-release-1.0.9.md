# Mindful Path Android 1.0.9 · internal testing

The next internal candidate for `me.mindfulpath.app` is **1.0.9 (10)**.
It includes PR88 (account loading and landscape chat) and PR89 (assistant
language quality) through merge `a54121b1057e259f2caeebba10daff72f46fa54a`.
The release PR only updates Android version metadata and these instructions.
The Coach instruction change also depends on deployment of the reviewed agent
configuration. Verify it independently of the app bundle.

Keep **1.0.8 (9)** available on the internal track during preparation.
After the release PR is merged, check that code 10 is still unused in Play
Console. If it has been used, stop and reconcile the version before signing.

## Build from the merged revision

Use a clean Windows checkout of `yossi-dabby/mindful-path-clean` with Node 22,
JDK 21 and Android SDK 36. Run this in PowerShell 7 at the repository root.

```powershell
$ErrorActionPreference = 'Stop'
$origin = git remote get-url origin
if ($LASTEXITCODE -or $origin -notmatch 'github\.com[:/]yossi-dabby/mindful-path-clean(\.git)?/?$') { throw 'Check the repository location' }
$changes = git status --porcelain
if ($LASTEXITCODE -or $changes) { throw 'Use a clean checkout and preserve any local work' }
git switch main
if ($LASTEXITCODE) { throw 'Switch to main failed' }
git pull --ff-only origin main
if ($LASTEXITCODE) { throw 'Update failed' }
git merge-base --is-ancestor a54121b1057e259f2caeebba10daff72f46fa54a HEAD
if ($LASTEXITCODE) { throw 'The checkout is missing the reviewed PR89 merge' }
git log -1 --oneline
$gradle = Get-Content -Raw -LiteralPath .\android\app\build.gradle
if ($gradle -notmatch '(?m)^\s*versionCode\s+10\s*$' -or
    $gradle -notmatch '(?m)^\s*versionName\s+"1\.0\.9"\s*$' -or
    $gradle -notmatch '(?m)^\s*applicationId\s+"me\.mindfulpath\.app"\s*$') {
    throw 'Expected me.mindfulpath.app 1.0.9 (10)'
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
    foreach ($file in $files) {
        $relative = $file.FullName.Substring($root.Length + 1).Replace('\','/')
        $entry = $zip.GetEntry("base/assets/public/$relative")
        if (!$entry) { throw "Missing $relative" }
        $stream = $entry.Open()
        try { $actual = (Get-FileHash -InputStream $stream -Algorithm SHA256).Hash }
        finally { $stream.Dispose() }
        if ($actual -ne (Get-FileHash -LiteralPath $file.FullName -Algorithm SHA256).Hash) { throw "Stale $relative" }
    }
    foreach ($marker in 'account-access-loading','data-coach-stage','unconfirmed motives','support-back','risk-panel-dismiss','therapist-chat-input','coach-chat-input') {
        if (!(Select-String -LiteralPath $files.FullName -Pattern $marker -SimpleMatch -Quiet)) { throw "Missing $marker" }
    }
    Write-Host "Verified $($files.Count) packaged web files."
} finally { $zip.Dispose() }
Get-FileHash -LiteralPath $aab -Algorithm SHA256
```

## Internal track handoff

Keep the signed bundle local until the owner approves the internal rollout.
For that rollout, select **Internal testing** and verify **10 (1.0.9)** in
the release preview. Use the existing tester group and review all warnings.
Keep closed, open and production tracks unchanged.

Suggested English notes for the existing locale

```text
<en-US>
- Returning to a conversation now shows a neutral account check while access is verified.
- Improved visibility of chat history, typing and sending with the landscape keyboard open.
- Improved Hebrew text display in AI Coach and CBT chat.
</en-US>
```

## On-device checks after updating from 1.0.8

Use synthetic content on a test account. Record each result separately.

1. Verify the installed version is 1.0.9. Sign in with an already confirmed account. Check that the age confirmation title stays hidden during loading. On a pending test account, confirm protected content still waits for the required decision.
2. In each chat, type a different unsent Hebrew draft. Open Human Support and return using its Back button, then repeat with Android Back. Check the conversation, draft, history and scroll position. Repeat via Journal.
3. Rotate with the keyboard open in each chat. Check that two lines and Send are visible before scrolling, earlier messages scroll independently, support is reachable, and portrait restores the draft. Check Coach plan access and the CBT safety notice.
4. Check a synthetic Hebrew discussion about postponing a task. Verify clear Hebrew through the last line, intact quotations and acronyms, and tentative wording for unconfirmed motives. Check the Coach reply after the agent configuration is deployed.
5. Use the approved synthetic crisis fixture on each surface. Check blocked delivery, accessible resources and return to the same chat without replay. Do not contact any service during testing.

Record device model, Android version and any failed step before considering a wider rollout.
