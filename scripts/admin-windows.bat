@echo off
rem Opens admin.html inside the exhibition Chrome profile. Close it with Ctrl+W.
if "%PORT%"=="" set PORT=8000
set "CHROME=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
if not exist "%CHROME%" set "CHROME=%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe"
start "" "%CHROME%" --user-data-dir="%LOCALAPPDATA%\unseen-chorus-profile" --new-window "http://127.0.0.1:%PORT%/admin.html"
