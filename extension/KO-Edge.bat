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

rem (5/12) Open ONLY the profiles that have the KO SPORT extension installed (Default included), so no extra empty profile opens.
rem A profile has it if its Preferences / Secure Preferences mention the extension folder "ko-sport-extension".
set FOUND=
for /d %%P in ("%UD%\Default" "%UD%\Profile *") do (
  findstr /m /c:"ko-sport-extension" "%%~P\Secure Preferences" "%%~P\Preferences" >nul 2>&1 && (
    set FOUND=1
    echo Opening %%~nxP
    start "" %EDGE% %FLAGS% --profile-directory="%%~nxP"
    timeout /t 6 /nobreak >nul
  )
)
rem Nothing matched (extension loaded from another folder name): fall back to the old behaviour.
if not defined FOUND for /d %%P in ("%UD%\Profile *") do (
  start "" %EDGE% %FLAGS% --profile-directory="%%~nxP"
  timeout /t 6 /nobreak >nul
)
exit
