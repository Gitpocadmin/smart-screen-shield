# Run backend with Java 17 and Maven wrapper
$env:JAVA_HOME = "C:\Program Files\Java\jdk-17"
$env:Path = "$env:JAVA_HOME\bin;" + $env:Path
Set-Location $PSScriptRoot
if (Test-Path "mvnw.cmd") {
    cmd /c "mvnw.cmd spring-boot:run"
} else {
    Write-Host "mvnw.cmd not found. Running mvn if available..."
    mvn spring-boot:run
}
