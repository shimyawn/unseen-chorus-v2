@echo off
rem Unseen Chorus v2 — exhibition launch (Windows). Double-click.
rem Both windows must live in the SAME Chrome profile, or they cannot talk (BroadcastChannel / IndexedDB).
rem Set WORLD_X / AURA_X to the left edge of the projector / portrait monitor (Display settings).
rem Put extra options in quotes, e.g.  set "EXTRA=&rotate=90&cam=Logitech"
setlocal
cd /d "%~dp0\.."
if "%PORT%"=="" set PORT=8000
if "%WORLD_X%"=="" set WORLD_X=1920
if "%AURA_X%"=="" set AURA_X=0
if "%SIDE%"=="" set SIDE=right
if not defined EXTRA set "EXTRA="
set "PROFILE=%LOCALAPPDATA%\unseen-chorus-profile"
set "URL=http://127.0.0.1:%PORT%"

set "CHROME=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
if not exist "%CHROME%" set "CHROME=%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"
if not exist "%CHROME%" set "CHROME=%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe"
if not exist "%CHROME%" ( echo Google Chrome not found. & pause & exit /b 1 )

rem already running? a second launch would open duplicate windows (duplicate residents)
powershell -NoProfile -Command "if (Get-CimInstance Win32_Process -Filter \"Name=chrome.exe\" | Where-Object { $_.CommandLine -like *unseen-chorus-profile* }) { exit 1 }"
if errorlevel 1 ( echo Unseen Chorus is already running. Close that Chrome first. & pause & exit /b 1 )

set PY=python
where python >nul 2>nul || set PY=py -3
powershell -NoProfile -Command "try { $r = Invoke-WebRequest -UseBasicParsing %URL%/world.html -TimeoutSec 2; if ($r.Content -notmatch Unseen Chorus) { exit 2 } else { exit 0 } } catch { exit 1 }"
if errorlevel 2 ( echo Port %PORT% is used by another program. & pause & exit /b 1 )
if errorlevel 1 (
  start "unseen-chorus-server" /min %PY% -m http.server %PORT% --bind 127.0.0.1
  timeout /t 3 /nobreak >nul
)

set FLAGS=--user-data-dir="%PROFILE%" --autoplay-policy=no-user-gesture-required --no-first-run --no-default-browser-check --hide-crash-restore-bubble --noerrdialogs --disable-features=Translate
start "" "%CHROME%" %FLAGS% --kiosk --window-position=%WORLD_X%,0 "%URL%/world.html?side=%SIDE%%EXTRA%"
timeout /t 2 /nobreak >nul
start "" "%CHROME%" %FLAGS% --new-window --kiosk --window-position=%AURA_X%,0 "%URL%/aura.html?side=%SIDE%%EXTRA%"
echo Unseen Chorus running at %URL%   (admin: scripts\admin-windows.bat)
echo First run: allow the camera once in the aura window. If both windows open on one screen: Win+Shift+Arrow on the aura window.
echo Set Windows power settings: screen and sleep = Never.
