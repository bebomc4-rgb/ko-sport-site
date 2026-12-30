# بيطبع print.html من كروم حقيقي (--kiosk-printing) على طابعة ملف 40×25 مم، والملف بيطلع بالسجل (base64): افتحو بـ PyMuPDF على 600 واقرا الباركودات.
$ErrorActionPreference = 'Continue'; [Console]::OutputEncoding = [Text.Encoding]::UTF8; $Root = 'C:\ko'; $OutD = "$Root\out"; New-Item -ItemType Directory -Force $OutD | Out-Null
function Out64($n, $bytes) { $t = [Convert]::ToBase64String($bytes); Write-Host "B64BEGIN $n"; for ($i = 0; $i -lt $t.Length; $i += 4000) { Write-Host ('B64 ' + $t.Substring($i, [Math]::Min(4000, $t.Length - $i))) }; Write-Host "B64END $n" }
$ps = [IO.File]::ReadAllText("$Root\print-setup.txt", [Text.Encoding]::UTF8).Replace("`r", ''); $a = $ps.IndexOf("@'") + 2; Add-Type -TypeDefinition $ps.Substring($a, $ps.IndexOf("`n'@") - $a)
$d = 'Microsoft XPS Document Writer v4'; $f = "$OutD\labels.oxps"; Add-PrinterDriver -Name $d; Add-PrinterPort -Name $f; Add-Printer -Name Label -DriverName $d -PortName $f; Write-Host "DRV => $([KoPrn]::Apply('Label', 40, 25, ''))"; [void][KoPrn]::SetDefaultPrinter('Label')
Start-Process "$env:ProgramFiles\Google\Chrome\Application\chrome.exe" -ArgumentList "--kiosk-printing --no-first-run --no-default-browser-check --user-data-dir=$Root\pp --app=file:///C:/ko/win/print.html"; Start-Sleep 14; Get-Process chrome -ErrorAction SilentlyContinue | Stop-Process -Force; Start-Sleep 2
if (Test-Path $f) { $b = [IO.File]::ReadAllBytes($f); Write-Host "OUT $($b.Length)"; Out64 'labels.oxps' $b } else { Write-Host 'OUT none' }
exit 0
