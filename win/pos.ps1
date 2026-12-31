$ErrorActionPreference = 'Continue'; [Console]::OutputEncoding = [Text.Encoding]::UTF8; $Root = 'C:\ko'; $OutD = "$Root\out"; New-Item -ItemType Directory -Force $OutD | Out-Null
function Out64($n, $bytes) { $t = [Convert]::ToBase64String($bytes); Write-Host "B64BEGIN $n"; for ($i = 0; $i -lt $t.Length; $i += 4000) { Write-Host ('B64 ' + $t.Substring($i, [Math]::Min(4000, $t.Length - $i))) }; Write-Host "B64END $n" }
$ps = [IO.File]::ReadAllText("$Root\print-setup.txt", [Text.Encoding]::UTF8).Replace("`r", ''); $a = $ps.IndexOf("@'") + 2; Add-Type -TypeDefinition $ps.Substring($a, $ps.IndexOf("`n'@") - $a)
wevtutil sl Microsoft-Windows-PrintService/Operational /e:true
$d = 'Microsoft XPS Document Writer v4'; Add-PrinterDriver -Name $d
foreach ($w in 40, 43, 46) { $f = "$OutD\p$w.oxps"; Add-PrinterPort -Name $f; Add-Printer -Name "L$w" -DriverName $d -PortName $f; Write-Host "DRV$w => $([KoPrn]::Apply("L$w", $w, 25, ''))"; [void][KoPrn]::SetDefaultPrinter("L$w")
  Start-Process "$env:ProgramFiles\Google\Chrome\Application\chrome.exe" -ArgumentList "--kiosk-printing --no-first-run --no-default-browser-check --user-data-dir=$Root\pp$w --app=file:///C:/ko/win/print.html"; for ($i = 0; $i -lt 40; $i++) { Start-Sleep 1; if ((Test-Path $f) -and (Get-Item $f).Length -gt 5000) { break } }; Start-Sleep 5; Get-Process chrome -ErrorAction SilentlyContinue | Stop-Process -Force; Start-Sleep 1
  if (Test-Path $f) { $b = [IO.File]::ReadAllBytes($f); Write-Host "OUT$w $($b.Length) after $i"; Out64 "p$w.oxps" $b } else { Write-Host "OUT$w none after $i" } }
Get-WinEvent -LogName Microsoft-Windows-PrintService/Operational -Oldest -ErrorAction SilentlyContinue | ForEach-Object { Write-Host ("EV " + $_.Id + ' ' + ($_.Message -replace '\s+', ' ').Substring(0, [Math]::Min(170, ($_.Message -replace '\s+', ' ').Length))) }
exit 0
