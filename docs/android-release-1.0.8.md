# Mindful Path Android 1.0.8 · internal testing

The candidate uses `me.mindfulpath.app`, version code **9**, following 1.0.7 (8).
It includes PR86 from `118f30d7ddec5f235d0c7cf2288851e90b11578c`.
Confirm code 9 is still unused in Play Console before signing. Use the existing
internal testing track. The installed Android app needs a new bundle to receive
these embedded UI changes.

## Build from the merged revision

Use a clean Windows checkout of `yossi-dabby/mindful-path-clean` with Node 22,
JDK 21 and Android SDK 36. Run this in PowerShell 7 at the repository root.

```powershell
$ErrorActionPreference = 'Stop'
$origin = git remote get-url origin
if ($LASTEXITCODE -or $origin -notmatch 'github\.com[:/]yossi-dabby/mindful-path-clean(\.git)?/?
$changes = git status --porcelain
if ($LASTEXITCODE -or $changes) { throw 'Use a clean checkout and preserve any local work' }
git switch main
if ($LASTEXITCODE) { throw 'Switch to main failed' }
git pull --ff-only origin main
if ($LASTEXITCODE) { throw 'Update failed' }
git merge-base --is-ancestor 118f30d7ddec5f235d0c7cf2288851e90b11578c HEAD
if ($LASTEXITCODE) { throw 'The checkout is missing PR86' }
git log -1 --oneline
$gradle = Get-Content -Raw -LiteralPath .\android\app\build.gradle
if ($gradle -notmatch '(?m)^\s*versionCode\s+9\s*$' -or
    $gradle -notmatch '(?m)^\s*versionName\s+"1\.0\.8"\s*$' -or
    $gradle -notmatch '(?m)^\s*applicationId\s+"me\.mindfulpath\.app"\s*$') {
    throw 'Expected me.mindfulpath.app 1.0.8 (9)'
}
$env:VITE_BASE44_APP_ID = '69504b725a07f5aa75aeaf7d'
$env:VITE_BASE44_APP_BASE_URL = 'https://mindful-path-production-7704.up.railway.app'
$env:VITE_BASE44_AUTH_BASE_URL = 'https://mindful-path-75aeaf7d.base44.app'
npm ci
if ($LASTEXITCODE) { throw 'Dependency installation failed' }
npm run android:build
if ($LASTEXITCODE) { throw 'Web build or Android sync failed' }
npm run android:open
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
$aab = (Resolve-Path -LiteralPath (Read-Host 'Full path of the new signed AAB').Trim('"')).Path
$verification = & jarsigner '-J-Duser.language=en' -verify $aab
if ($LASTEXITCODE -or !($verification -match '^\s*jar verified\.\s* { throw 'Check bundle signature' }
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
    foreach ($marker in 'support-back','support-scrollport','crisis-resource-scroll','risk-panel-dismiss','mindfulpath:back-request','therapist-chat-input','coach-chat-input') {
        if (!(Select-String -LiteralPath $files.FullName -Pattern $marker -SimpleMatch -Quiet)) { throw "Missing $marker" }
    }
    Write-Host "Verified $($files.Count) packaged web files."
} finally { $zip.Dispose() }
Get-FileHash -LiteralPath $aab -Algorithm SHA256
```

## Play Console

Upload the new signed AAB to **Internal testing**. Confirm **9 (1.0.8)** in
the preview. Use the following release notes for the existing English locale.

```text
<en-US>
- The Chat tab opens CBT chat in one tap.
- Use Back from human support or Journal to resume your conversation and unsent draft during the same session.
- Improved keyboard layout in landscape and kept the return button visible while scrolling through support resources.
</en-US>
```

## Physical Android checks after updating from 1.0.7

Use a test account, Hebrew UI and fictional text. Run each check separately.

1. Confirm Android app info shows 1.0.8. Open the app and check the existing conversation history.
2. In CBT chat, scroll up and type an unsent draft. Open Journal and use Android Back. Check the same chat, draft and reading position return.
3. Visit AI Coach, then Journal. Tap Chat once. Confirm CBT reopens with its own draft.
4. In an active Coach session, enter a different draft. Open human support and return with the page Back button. Repeat with Android Back. Check the session, history, draft and reading position. Check the same flow in CBT.
5. On each surface, rotate with the keyboard open. Check the draft, Send button and access to the message list. Check system bar clearance in human support.
6. With the approved synthetic crisis fixture, confirm immediate blocking and a visible return action before and after country selection. Scroll through resources without contacting services. Return to chat and confirm no replay.
7. Sign out of the test account and verify draft text is cleared. Drafts exist only in memory during the signed-in session. Reloading or terminating the app clears them.

Record results before considering any wider release.
) { throw 'Check the repository location' }
$changes = git status --porcelain
if ($LASTEXITCODE -or $changes) { throw 'Use a clean checkout and preserve any local work' }
git switch main
if ($LASTEXITCODE) { throw 'Switch to main failed' }
git pull --ff-only origin main
if ($LASTEXITCODE) { throw 'Update failed' }
git merge-base --is-ancestor 118f30d7ddec5f235d0c7cf2288851e90b11578c HEAD
if ($LASTEXITCODE) { throw 'The checkout is missing PR86' }
git log -1 --oneline
$gradle = Get-Content -Raw -LiteralPath .\android\app\build.gradle
if ($gradle -notmatch '(?m)^\s*versionCode\s+9\s*$' -or
    $gradle -notmatch '(?m)^\s*versionName\s+"1\.0\.8"\s*$' -or
    $gradle -notmatch '(?m)^\s*applicationId\s+"me\.mindfulpath\.app"\s*$') {
    throw 'Expected me.mindfulpath.app 1.0.8 (9)'
}
$env:VITE_BASE44_APP_ID = '69504b725a07f5aa75aeaf7d'
$env:VITE_BASE44_APP_BASE_URL = 'https://mindful-path-production-7704.up.railway.app'
$env:VITE_BASE44_AUTH_BASE_URL = 'https://mindful-path-75aeaf7d.base44.app'
npm ci
if ($LASTEXITCODE) { throw 'Dependency installation failed' }
npm run android:build
if ($LASTEXITCODE) { throw 'Web build or Android sync failed' }
npm run android:open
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
$aab = (Resolve-Path -LiteralPath (Read-Host 'Full path of the new signed AAB').Trim('"')).Path
$verification = & jarsigner '-J-Duser.language=en' -verify $aab
if ($LASTEXITCODE -or $verification -notcontains 'jar verified.') { throw 'Check bundle signature' }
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
    foreach ($marker in 'support-back','support-scrollport','crisis-resource-scroll','risk-panel-dismiss','mindfulpath:back-request','therapist-chat-input','coach-chat-input') {
        if (!(Select-String -LiteralPath $files.FullName -Pattern $marker -SimpleMatch -Quiet)) { throw "Missing $marker" }
    }
    Write-Host "Verified $($files.Count) packaged web files."
} finally { $zip.Dispose() }
Get-FileHash -LiteralPath $aab -Algorithm SHA256
```

## Play Console

Upload the new signed AAB to **Internal testing**. Confirm **9 (1.0.8)** in
the preview. Use the following release notes for the existing English locale.

```text
<en-US>
- The Chat tab opens CBT chat in one tap.
- Returning from human support or Journal restores the conversation and unsent text during the same session.
- Improved keyboard layout in landscape and kept the return button visible while scrolling through support resources.
</en-US>
```

## Physical Android checks after updating from 1.0.7

Use a test account, Hebrew UI and fictional text. Run each check separately.

1. Confirm Android app info shows 1.0.8. Open the app and check the existing conversation history.
2. In CBT chat, scroll up and type an unsent draft. Open Journal and use Android Back. Check the same chat, draft and reading position return.
3. Visit AI Coach, then Journal. Tap Chat once. Confirm CBT reopens with its own draft.
4. In an active Coach session, enter a different draft. Open human support and return with the page Back button. Repeat with Android Back. Check the session, history, draft and reading position. Check the same flow in CBT.
5. On each surface, rotate with the keyboard open. Check the draft, Send button and access to the message list. Check system bar clearance in human support.
6. With the approved synthetic crisis fixture, confirm immediate blocking and a visible return action before and after country selection. Scroll through resources without contacting services. Return to chat and confirm no replay.
7. Sign out of the test account and verify draft text is cleared. Drafts exist only in memory during the signed-in session. Reloading or terminating the app clears them.

Record results before considering any wider release.
)) { throw 'Check bundle signature' }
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
    foreach ($marker in 'support-back','support-scrollport','crisis-resource-scroll','risk-panel-dismiss','mindfulpath:back-request','therapist-chat-input','coach-chat-input') {
        if (!(Select-String -LiteralPath $files.FullName -Pattern $marker -SimpleMatch -Quiet)) { throw "Missing $marker" }
    }
    Write-Host "Verified $($files.Count) packaged web files."
} finally { $zip.Dispose() }
Get-FileHash -LiteralPath $aab -Algorithm SHA256
```

## Play Console

Upload the new signed AAB to **Internal testing**. Confirm **9 (1.0.8)** in
the preview. Use the following release notes for the existing English locale.

```text
<en-US>
- The Chat tab opens CBT chat in one tap.
- Returning from human support or Journal restores the conversation and unsent text during the same session.
- Improved keyboard layout in landscape and kept the return button visible while scrolling through support resources.
</en-US>
```

## Physical Android checks after updating from 1.0.7

Use a test account, Hebrew UI and fictional text. Run each check separately.

1. Confirm Android app info shows 1.0.8. Open the app and check the existing conversation history.
2. In CBT chat, scroll up and type an unsent draft. Open Journal and use Android Back. Check the same chat, draft and reading position return.
3. Visit AI Coach, then Journal. Tap Chat once. Confirm CBT reopens with its own draft.
4. In an active Coach session, enter a different draft. Open human support and return with the page Back button. Repeat with Android Back. Check the session, history, draft and reading position. Check the same flow in CBT.
5. On each surface, rotate with the keyboard open. Check the draft, Send button and access to the message list. Check system bar clearance in human support.
6. With the approved synthetic crisis fixture, confirm immediate blocking and a visible return action before and after country selection. Scroll through resources without contacting services. Return to chat and confirm no replay.
7. Sign out of the test account and verify draft text is cleared. Drafts exist only in memory during the signed-in session. Reloading or terminating the app clears them.

Record results before considering any wider release.
) { throw 'Check the repository location' }
$changes = git status --porcelain
if ($LASTEXITCODE -or $changes) { throw 'Use a clean checkout and preserve any local work' }
git switch main
if ($LASTEXITCODE) { throw 'Switch to main failed' }
git pull --ff-only origin main
if ($LASTEXITCODE) { throw 'Update failed' }
git merge-base --is-ancestor 118f30d7ddec5f235d0c7cf2288851e90b11578c HEAD
if ($LASTEXITCODE) { throw 'The checkout is missing PR86' }
git log -1 --oneline
$gradle = Get-Content -Raw -LiteralPath .\android\app\build.gradle
if ($gradle -notmatch '(?m)^\s*versionCode\s+9\s*$' -or
    $gradle -notmatch '(?m)^\s*versionName\s+"1\.0\.8"\s*$' -or
    $gradle -notmatch '(?m)^\s*applicationId\s+"me\.mindfulpath\.app"\s*$') {
    throw 'Expected me.mindfulpath.app 1.0.8 (9)'
}
$env:VITE_BASE44_APP_ID = '69504b725a07f5aa75aeaf7d'
$env:VITE_BASE44_APP_BASE_URL = 'https://mindful-path-production-7704.up.railway.app'
$env:VITE_BASE44_AUTH_BASE_URL = 'https://mindful-path-75aeaf7d.base44.app'
npm ci
if ($LASTEXITCODE) { throw 'Dependency installation failed' }
npm run android:build
if ($LASTEXITCODE) { throw 'Web build or Android sync failed' }
npm run android:open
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
$aab = (Resolve-Path -LiteralPath (Read-Host 'Full path of the new signed AAB').Trim('"')).Path
$verification = & jarsigner '-J-Duser.language=en' -verify $aab
if ($LASTEXITCODE -or $verification -notcontains 'jar verified.') { throw 'Check bundle signature' }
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
    foreach ($marker in 'support-back','support-scrollport','crisis-resource-scroll','risk-panel-dismiss','mindfulpath:back-request','therapist-chat-input','coach-chat-input') {
        if (!(Select-String -LiteralPath $files.FullName -Pattern $marker -SimpleMatch -Quiet)) { throw "Missing $marker" }
    }
    Write-Host "Verified $($files.Count) packaged web files."
} finally { $zip.Dispose() }
Get-FileHash -LiteralPath $aab -Algorithm SHA256
```

## Play Console

Upload the new signed AAB to **Internal testing**. Confirm **9 (1.0.8)** in
the preview. Use the following release notes for the existing English locale.

```text
<en-US>
- The Chat tab opens CBT chat in one tap.
- Returning from human support or Journal restores the conversation and unsent text during the same session.
- Improved keyboard layout in landscape and kept the return button visible while scrolling through support resources.
</en-US>
```

## Physical Android checks after updating from 1.0.7

Use a test account, Hebrew UI and fictional text. Run each check separately.

1. Confirm Android app info shows 1.0.8. Open the app and check the existing conversation history.
2. In CBT chat, scroll up and type an unsent draft. Open Journal and use Android Back. Check the same chat, draft and reading position return.
3. Visit AI Coach, then Journal. Tap Chat once. Confirm CBT reopens with its own draft.
4. In an active Coach session, enter a different draft. Open human support and return with the page Back button. Repeat with Android Back. Check the session, history, draft and reading position. Check the same flow in CBT.
5. On each surface, rotate with the keyboard open. Check the draft, Send button and access to the message list. Check system bar clearance in human support.
6. With the approved synthetic crisis fixture, confirm immediate blocking and a visible return action before and after country selection. Scroll through resources without contacting services. Return to chat and confirm no replay.
7. Sign out of the test account and verify draft text is cleared. Drafts exist only in memory during the signed-in session. Reloading or terminating the app clears them.

Record results before considering any wider release.
