[CmdletBinding()]
param([Parameter(Mandatory)][string]$ApkSha256,
      [Parameter(Mandatory)][string]$TestSha256,
      [switch]$ExerciseMedia,
      [string]$Adb="$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe")
$ErrorActionPreference = 'Stop'
$pkg = 'me.mindfulpath.app.diagnostic'
$target = Join-Path $PSScriptRoot 'app-debug.apk'
$probe = Join-Path $PSScriptRoot 'app-debug-androidTest.apk'
function Assert-QAHash([string]$Path,[string]$Expected) {
  if ($Expected -notmatch '^[A-Fa-f0-9]{64}$' -or (Get-FileHash -LiteralPath $Path -Algorithm SHA256).Hash -ne $Expected) {
    throw 'QA artifact checksum mismatch'
  }
}
function Invoke-QADevice {
  $result = & $Adb -d @args
  if ($LASTEXITCODE -ne 0) { throw 'ADB operation failed' }
  return ($result -join [Environment]::NewLine)
}
Assert-QAHash $target $ApkSha256
Assert-QAHash $probe $TestSha256
if ((Invoke-QADevice get-state).Trim() -ne 'device') { throw 'One authorized USB device required' }
foreach ($id in @($pkg,"$pkg.test")) {
  if ((Invoke-QADevice shell pm list packages $id) -match ("(?m)^package:" + [regex]::Escape($id) + "\s*$")) {
    throw 'An existing diagnostic installation was detected. No replacement or deletion was performed.'
  }
}
$installed = @()
try {
  foreach ($item in @(@($target,$pkg),@($probe,"$pkg.test"))) {
    if ((Invoke-QADevice install -t $item[0]) -notmatch 'Success') { throw 'QA install failed' }
    $installed += $item[1]
  }
  $info = Invoke-QADevice shell dumpsys package $pkg
  if ($info -notmatch 'versionName=1\.0\.12-diagnostic\b' -or $info -notmatch 'versionCode=13\b') { throw 'Unexpected diagnostic build' }
  $runner = "$pkg.test/androidx.test.runner.AndroidJUnitRunner"
  $suite = 'me.mindfulpath.app.MediaDeviceTest'
  if ($ExerciseMedia) {
    # Applies exclusively to the disposable diagnostic app. Never to the Play app.
    Invoke-QADevice shell pm grant $pkg android.permission.CAMERA | Out-Null
    Invoke-QADevice shell pm grant $pkg android.permission.RECORD_AUDIO | Out-Null
    $result = Invoke-QADevice shell am instrument -w -e exerciseMedia true -e class $suite $runner
    $required = 4
  } else {
    $result = Invoke-QADevice shell am instrument -w -e class "$suite#rotationKeyboardAndReturn,$suite#localAudioCodec" $runner
    $required = 2
  }
  if ($result -notmatch "OK \($required tests\)" -or $result -match 'FAILURES|INSTRUMENTATION_FAILED|Process crashed') {
    $result -split "\r?\n" | Select-String -Pattern 'Diagnostic condition failed|me\.mindfulpath\.app\.MediaDeviceTest|FAILURES|Tests run' | ForEach-Object { Write-Output $_.Line }
    throw 'Android diagnostic suite did not pass'
  }
  Write-Output "PASS Android 1.0.12 (13) diagnostic tests=$required media=$ExerciseMedia"
} finally {
  foreach ($id in @("$pkg.test",$pkg)) {
    if ($installed -contains $id) {
      try { Invoke-QADevice uninstall $id | Out-Null } catch { Write-Warning "Temporary package still present $id" }
    }
  }
}
