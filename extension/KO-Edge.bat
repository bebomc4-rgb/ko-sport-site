@echo off
rem KO SPORT: Edge launcher for the wholesale-photos extension.
rem Edge normally pauses any window that is covered by another window (it stops drawing it and slows its timers),
rem so the small Gemini windows stop working when a full-screen window is on top of them.
rem This file closes Edge and opens it again with that pausing turned OFF, for each of your profiles.
rem Always open Edge from this file (or a desktop shortcut to it).

set EDGE="C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
if not exist %EDGE% set EDGE="C:\Program Files\Microsoft\Edge\Application\msedge.exe"
set FLAGS=--disable-features=CalculateNativeWinOcclusion,IntensiveWakeUpThrottling --disable-backgrounding-occluded-windows --disable-renderer-backgrounding --disable-background-timer-throttling
set UD=%LOCALAPPDATA%\Microsoft\Edge\User Data

echo Closing Edge and reopening it with background pausing turned off...
taskkill /IM msedge.exe /F >nul 2>&1
timeout /t 3 /nobreak >nul

rem Your profiles are the "Profile N" folders. "Default" is opened only if there are none (it is an unused empty profile on this computer).
set FOUND=
for /d %%P in ("%UD%\Profile *") do (
  set FOUND=1
  start "" %EDGE% %FLAGS% --profile-directory="%%~nxP"
  timeout /t 4 /nobreak >nul
)
if not defined FOUND start "" %EDGE% %FLAGS% --profile-directory="Default"
exit
