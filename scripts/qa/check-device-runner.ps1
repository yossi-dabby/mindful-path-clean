# This workflow-only double never forwards commands to adb.
$ErrorActionPreference = 'Stop'
$runner = (Resolve-Path './qa-pair/device.ps1').Path
$sha = (Get-FileHash './qa-pair/app-debug.apk' -Algorithm SHA256).Hash
$probeSha = (Get-FileHash './qa-pair/app-debug-androidTest.apk' -Algorithm SHA256).Hash
$diag = 'me.mindfulpath.app.diagnostic'
$history = [System.Collections.Generic.List[string]]::new()
function Invoke-MindfulFakeAdb {
  $global:LASTEXITCODE = 0
  $line = $args -join ' '
  $history.Add($line)
  switch -Regex ($line) {
    '^-d get-state$' { return 'device' }
    '^-d shell pm list packages ' {
      if ($case -eq 'existing') { return "package:$diag" }
      return ''
    }
    '^-d install -t ' {
      if ($case -eq 'partial' -and $line.Contains('androidTest')) { return 'Failure' }
      return 'Success'
    }
    '^-d shell dumpsys package ' { return "versionName=1.0.12-diagnostic versionCode=13" }
    '^-d shell pm grant ' { return '' }
    '^-d shell am instrument ' {
      if ($case -eq 'fail') { return 'FAILURES' }
      if ($line.Contains('exerciseMedia true')) { return 'OK (4 tests)' }
      return 'OK (2 tests)'
    }
    '^-d uninstall ' { return 'Success' }
    default { throw 'Unexpected command in QA test' }
  }
}
foreach ($case in @('hash','existing','partial','fail','basic','media')) {
  $history.Clear()
  $argsForRunner = @{
    ApkSha256 = if ($case -eq 'hash') { '0' * 64 } else { $sha }
    TestSha256 = $probeSha
    ExerciseMedia = $case -eq 'media'
    Adb = 'Invoke-MindfulFakeAdb'
  }
  $caught = ''
  try { $out = & $runner @argsForRunner } catch { $caught = $_.Exception.Message }
  $expected = @{hash='checksum'; existing='existing diagnostic'; partial='install failed'; fail='suite did not pass'}
  if ($expected.ContainsKey($case)) {
    if ($caught -notmatch $expected[$case]) { throw "Unexpected outcome $case $caught" }
  } elseif ($caught -or $out -notmatch '^PASS Android') { throw "Runner rejected $case $caught" }
  $deletions = @($history | Where-Object { $_ -match '^-d uninstall ' })
  $grants = @($history | Where-Object { $_ -match '^-d shell pm grant ' })
  if ($case -eq 'hash' -and $history.Count) { throw 'Unverified binary accessed the device' }
  if ($case -in @('hash','existing')) {
    if ($history -match '^-d (install|uninstall) ') { throw 'Preflight modified the device' }
  } elseif ($case -eq 'partial') {
    if (($deletions -join ',') -ne "-d uninstall $diag") { throw 'Unsafe rollback' }
  } elseif (($deletions -join ',') -ne "-d uninstall $diag.test,-d uninstall $diag") { throw 'Incorrect cleanup' }
  if ($case -eq 'media') {
    if ($grants.Count -ne 2) { throw 'Media permission handling changed' }
  } elseif ($grants.Count) { throw 'Permissions require media opt-in' }
  Write-Output "PASS simulated ADB $case"
}
