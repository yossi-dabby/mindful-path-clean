# Mindful Path Android 1.0.7 · internal testing candidate

Package `me.mindfulpath.app`, proposed version code 8, following 1.0.6 (7).
Base `76176de0115b110c07eef263b938201368aeaa0b` includes PR84.
The embedded UI must include the focused crisis dialog from PR82 and the
localized simulator from PR84. The Coach policy from PR83 and the simulator
evaluation function are server-side. A website publish alone does not replace
assets in an installed Android build.

## Build from the merged revision

Check the latest version code in Play Console before signing. Use the
registered upload key and the existing internal testing track. From a clean
Windows checkout of `yossi-dabby/mindful-path-clean` with JDK 21, SDK 36
and Node 22, verify the remote and review the source revision. Keep any
unrelated local work separate.

```powershell
$ErrorActionPreference = 'Stop'
git remote get-url origin
git status --short
git fetch origin
if ($LASTEXITCODE) { throw 'Fetch failed' }
git switch main
if ($LASTEXITCODE) { throw 'Switch failed' }
git pull --ff-only origin main
if ($LASTEXITCODE) { throw 'Update failed' }
git rev-parse HEAD
Select-String -Path .\android\app\build.gradle -Pattern 'applicationId|versionCode|versionName'
$env:VITE_BASE44_APP_ID = '69504b725a07f5aa75aeaf7d'
$env:VITE_BASE44_APP_BASE_URL = 'https://mindful-path-production-7704.up.railway.app'
$env:VITE_BASE44_AUTH_BASE_URL = 'https://mindful-path-75aeaf7d.base44.app'
npm ci
if ($LASTEXITCODE) { throw 'Dependency installation failed' }
npm run android:build
if ($LASTEXITCODE) { throw 'Web build or Capacitor sync failed' }
```

Open the updated android folder in Android Studio. Use Build → Generate
Signed Bundle / APK → Android App Bundle → release. Keep passwords in the
signing dialog. The GitHub diagnostic APK uses a different application ID.
The CI release bundle is unsigned.

## Check the actual signed bundle

Run this in the same checkout and select the newly generated AAB. It verifies
the signature, compares the packaged web files with the current build, checks
for the dialog and simulator markers, and prints the certificate and file
digest. Compare the signer with the registered Play upload certificate.

```powershell
$ErrorActionPreference = 'Stop'
$aab = (Resolve-Path -LiteralPath (Read-Host 'Full path of the new signed AAB')).Path
jarsigner -verify $aab
if ($LASTEXITCODE) { throw 'Signature verification failed' }
keytool -printcert -jarfile $aab
if ($LASTEXITCODE) { throw 'Unable to inspect signer' }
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
    $scripts = @($files | Where-Object Extension -eq '.js' | Select-Object -ExpandProperty FullName)
    foreach ($marker in 'crisis-support-dialog','crisis-composer-notice','training-privacy','training-case-') {
        if (!(Select-String -LiteralPath $scripts -Pattern $marker -SimpleMatch -Quiet)) { throw "Missing $marker" }
    }
    Write-Host "Verified $($files.Count) packaged web files."
} finally { $zip.Dispose() }
Get-FileHash -LiteralPath $aab -Algorithm SHA256
```

## Device acceptance after the internal update

1. Check Android app info for 1.0.7 and open the installed app from its icon.
2. In a long AI Coach test conversation, use the existing synthetic crisis
   fixture. Verify the notice is immediately visible, normal sends pause,
   and returning restores input without replay. Do not contact any services.
3. Repeat in CBT chat and verify keyboard, rotation, safe insets and draft
   preservation. Check authentication and consent on a test account.
4. In the Hebrew simulator, use fictional details only. Check localized
   feedback, the five dimensions, overall score, quota and session end.
5. Verify a human-support request is distinguished from an AI conversation.
   Record any failures before considering a wider rollout.
