@echo off
rem Unseen Chorus v2 — exhibition launch (Windows). Double-click.
rem Both windows must live in the SAME Chrome profile, or they cannot talk (BroadcastChannel).
rem Set WORLD_X / AURA_X to the left edge of the projector / portrait monitor (Display settings).
cd /d "%~dp0\.."
if "%PORT%"=="" set PORT=8000
if "%WORLD_X%"=="" set WORLD_X=1920
if "%AURA_X%"=="" set AURA_X=0
if "%SIDE%"=="" set SIDE=right
set PROFILE=%LOCALAPPDATA%\unseen-chorus-profile
set CHROME="C:\Program Files\Google\Chrome\Application\chrome.exe"
start "unseen-chorus-server" /min python -m http.server %PORT%
timeout /t 2 /nobreak >nul
set FLAGS=--user-data-dir="%PROFILE%" --autoplay-policy=no-user-gesture-required --use-fake-ui-for-media-stream --no-first-run --no-default-browser-check --disable-session-crashed-bubble --disable-infobars --noerrdialogs --disable-features=Translate
start "" %CHROME% %FLAGS% --kiosk --window-position=%WORLD_X%,0 "http://localhost:%PORT%/world.html?side=%SIDE%%EXTRA%"
timeout /t 2 /nobreak >nul
start "" %CHROME% %FLAGS% --new-window --kiosk --window-position=%AURA_X%,0 "http://localhost:%PORT%/aura.html?side=%SIDE%%EXTRA%"
echo Unseen Chorus running on http://localhost:%PORT%  (admin: http://localhost:%PORT%/admin.html)
