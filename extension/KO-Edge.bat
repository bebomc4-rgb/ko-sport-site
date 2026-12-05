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
set EDGEEXE=%EDGE:"=%

echo Closing Edge and reopening it with background pausing turned off...
taskkill /IM msedge.exe /F >nul 2>&1
timeout /t 3 /nobreak >nul

rem (5/12) Open ONLY the profiles signed in to a Google account (those are the Gemini accounts).
rem Empty profiles (no account) are skipped, so only your 2 working profiles open.
powershell -NoProfile -ExecutionPolicy Bypass -Command "$ud = Join-Path $env:LOCALAPPDATA 'Microsoft\Edge\User Data'; $j = Get-Content -Raw -Encoding UTF8 (Join-Path $ud 'Local State') | ConvertFrom-Json; $n = 0; $j.profile.info_cache.PSObject.Properties | Where-Object { $_.Value.user_name -and (Test-Path (Join-Path $ud $_.Name)) } | ForEach-Object { $n++; Write-Host ('Opening ' + $_.Name); Start-Process -FilePath $env:EDGEEXE -ArgumentList ($env:FLAGS + ' --profile-directory=' + [char]34 + $_.Name + [char]34 + ' https://ko-sport.online/admin.html'); Start-Sleep -Seconds 6 }; if ($n -eq 0) { Start-Process -FilePath $env:EDGEEXE -ArgumentList $env:FLAGS }"
exit
