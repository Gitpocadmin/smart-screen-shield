# Run SmartScreenShield backend (use from project root or any folder)
$backendDir = if ($PSScriptRoot) { $PSScriptRoot } else { Split-Path -Parent $MyInvocation.MyCommand.Path }
$backendDir = Join-Path $backendDir "backend"
if (-not (Test-Path (Join-Path $backendDir "pom.xml"))) {
    Write-Error "backend folder not found: $backendDir"
    exit 1
}
$mvn = "C:\Program Files\JetBrains\IntelliJ IDEA Community Edition 2024.3.2.2\plugins\maven\lib\maven3\bin\mvn.cmd"
if (-not (Test-Path $mvn)) {
    Write-Error "Maven not found at: $mvn"
    exit 1
}
Push-Location $backendDir
try { & $mvn spring-boot:run @args } finally { Pop-Location }
