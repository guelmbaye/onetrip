@echo off
REM Nonstandard, transparent SHA-verified Gradle bootstrap for Windows (no binary JAR bundled).
REM Uses official Gradle 8.11.1 distribution; see scripts/bootstrap-gradle.ps1.
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\bootstrap-gradle.ps1" %*
exit /b %ERRORLEVEL%
