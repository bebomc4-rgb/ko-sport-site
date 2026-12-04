@echo off
rem KO SPORT: Edge launcher for the wholesale-photos extension.
rem Edge normally pauses any window that is covered by another window (it stops drawing it and slows its timers),
rem so the small Gemini windows stop working when a full-screen window is on top of them.
rem This file closes Edge and opens it again with that pausing turned OFF, for every profile.
rem Always open Edge from this file (or a desktop shortcut to it).

set EDGE="C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
if not exist %EDGE% set EDGE="C:\Program Files\Microsoft\Edge\Application\msedge.exe"
set FLAGS=--disable-features=CalculateNativeWinOcclusion,IntensiveWakeUpThrottling --disable-backgrounding-occluded-windows --disable-renderer-backgrounding --disable-background-timer-throttling

echo Closing Edge and reopening it with background pausing turned off...
taskkill /IM msedge.exe /F >nul 2>&1
timeout /t 3 /nobreak >nul

start "" %EDGE% %FLAGS% --profile-directory="Default"
timeout /t 4 /nobreak >nul
for /d %%P in ("%LOCALAPPDATA%\Microsoft\Edge\User Data\Profile *") do (
  start "" %EDGE% %FLAGS% --profile-directory="%%~nxP"
  timeout /t 3 /nobreak >nul
)
exit
