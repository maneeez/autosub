@echo off
setlocal
"%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%~dp0installer\install.ps1" -Mode Install
set "AUTOSUB_RESULT=%ERRORLEVEL%"
echo.
pause
exit /b %AUTOSUB_RESULT%
