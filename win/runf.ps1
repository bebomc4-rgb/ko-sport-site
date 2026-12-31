# قديش بتاخد الطباعة من كروم حقيقي على ويندوز: node tools/labels/win/print.mjs fast > win/print.html، وهالملف بالـ win.yml. بيطلع بالسجل: وقت كل طباعة (JS)، أحداث الويندوز (EV: 800 وصلت، 307 انطبعت)، وملف آخر طباعة.
$ErrorActionPreference = 'Continue'; [Console]::OutputEncoding = [Text.Encoding]::UTF8; $Root = 'C:\ko'; $OutD = "$Root\out"; New-Item -ItemType Directory -Force $OutD | Out-Null
function Out64($n, $bytes) { $t = [Convert]::ToBase64String($bytes); Write-Host "B64BEGIN $n"; for ($i = 0; $i -lt $t.Length; $i += 4000) { Write-Host ('B64 ' + $t.Substring($i, [Math]::Min(4000, $t.Length - $i))) }; Write-Host "B64END $n" }
$ps = [IO.File]::ReadAllText("$Root\print-setup.txt", [Text.Encoding]::UTF8).Replace("`r", ''); $a = $ps.IndexOf("@'") + 2; Add-Type -TypeDefinition $ps.Substring($a, $ps.IndexOf("`n'@") - $a)
wevtutil sl Microsoft-Windows-PrintService/Operational /e:true
$d = 'Microsoft XPS Document Writer v4'; $f = "$OutD\labels.oxps"; Add-PrinterDriver -Name $d; Add-PrinterPort -Name $f; Add-Printer -Name Label -DriverName $d -PortName $f; Write-Host "DRV => $([KoPrn]::Apply('Label', 40, 25, ''))"; [void][KoPrn]::SetDefaultPrinter('Label')
[IO.File]::WriteAllText("$Root\s.mjs", 'import http from "node:http";import fs from "node:fs";http.createServer((q,r)=>{if(q.method==="POST"){let b="";q.on("data",(d)=>(b+=d));q.on("end",()=>{fs.appendFileSync("C:/ko/out/js.log",b+"\n");r.end("ok")});return}r.setHeader("content-type","text/html; charset=utf-8");r.end(fs.readFileSync("C:/ko/win/print.html"))}).listen(8123,"127.0.0.1");')
$node = Start-Process node -ArgumentList "$Root\s.mjs" -PassThru -WindowStyle Hidden; Start-Sleep 1
Start-Process "$env:ProgramFiles\Google\Chrome\Application\chrome.exe" -ArgumentList "--kiosk-printing --no-first-run --no-default-browser-check --disable-background-timer-throttling --disable-renderer-backgrounding --disable-backgrounding-occluded-windows --user-data-dir=$Root\pp --app=http://127.0.0.1:8123/"
for ($i = 0; $i -lt 120; $i++) { Start-Sleep 1; if ((Test-Path "$OutD\js.log") -and (Get-Content "$OutD\js.log" -Tail 1) -match '"end"') { break } }; Get-Process chrome -ErrorAction SilentlyContinue | Stop-Process -Force; Start-Sleep 2; Stop-Process -Id $node.Id -Force -ErrorAction SilentlyContinue
Get-Content "$OutD\js.log" | ForEach-Object { Write-Host "JS $_" }
Get-WinEvent -LogName Microsoft-Windows-PrintService/Operational -Oldest -ErrorAction SilentlyContinue | Where-Object { $_.Id -in 307, 800 } | ForEach-Object { Write-Host ("EV " + $_.Id + ' ' + ([DateTimeOffset]$_.TimeCreated).ToUnixTimeMilliseconds() + ' ' + ($_.Message -replace '\s+', ' ')) }
if (Test-Path $f) { $b = [IO.File]::ReadAllBytes($f); Write-Host "OUT $($b.Length)"; Out64 'labels.oxps' $b } else { Write-Host 'OUT none' }
exit 0
