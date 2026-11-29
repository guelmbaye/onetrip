param([Parameter(ValueFromRemainingArguments = $true)][string[]]$GradleArgs)
$ErrorActionPreference = "Stop"
$project = Split-Path -Parent $PSScriptRoot
$version = "8.11.1"
$expectedSha256 = "f397b287023acdba1e9f6fc5ea72d22dd63669d59ed4a289a29b1a76eee151c6"
$cache = Join-Path $env:USERPROFILE ".gradle\onetrip-bootstrap"
$zip = Join-Path $cache "gradle-$version-bin.zip"
$gradle = Join-Path $cache "gradle-$version\bin\gradle.bat"
New-Item -ItemType Directory -Force -Path $cache | Out-Null
if (-not (Test-Path $gradle)) {
  if (-not (Test-Path $zip)) {
    Write-Host "Fetching official Gradle $version distribution..."
    Invoke-WebRequest -Uri "https://services.gradle.org/distributions/gradle-$version-bin.zip" -OutFile $zip
  }
  $actual = (Get-FileHash -Algorithm SHA256 -Path $zip).Hash.ToLowerInvariant()
  if ($actual -ne $expectedSha256) { throw "Gradle archive SHA256 mismatch. Delete $zip; do not proceed." }
  Expand-Archive -Path $zip -DestinationPath $cache -Force
}
Push-Location $project
try {
  & $gradle @GradleArgs
  exit $LASTEXITCODE
} finally { Pop-Location }
