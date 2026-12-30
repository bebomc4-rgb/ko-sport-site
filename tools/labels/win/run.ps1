# فحص ملف تركيب الطابعة على ويندوز حقيقي (v893): الزر من حسابو ← الملف يلي نزل ← طابعة وهمية بتكتب بملف. الشرح بـ PRINTING.md
$ErrorActionPreference = 'Continue'; [Console]::OutputEncoding = [Text.Encoding]::UTF8; $Root = 'C:\ko'; $U = 'http://localhost:8820'; $OutD = "$Root\out"; New-Item -ItemType Directory -Force $OutD | Out-Null
Add-Type -AssemblyName System.Windows.Forms, System.Drawing
function Sec($t) { Write-Host "=== $t  [$((Get-Date).ToString('HH:mm:ss'))]" }
function Out64($n, $bytes) { $t = [Convert]::ToBase64String($bytes); Write-Host "B64BEGIN $n"; for ($i = 0; $i -lt $t.Length; $i += 4000) { Write-Host ('B64 ' + $t.Substring($i, [Math]::Min(4000, $t.Length - $i))) }; Write-Host "B64END $n" }
function Shot($n) { try { $b = [Windows.Forms.SystemInformation]::VirtualScreen; $m = New-Object Drawing.Bitmap $b.Width, $b.Height; $g = [Drawing.Graphics]::FromImage($m); $g.CopyFromScreen($b.X, $b.Y, 0, 0, $m.Size); $e = [Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' }; $p = New-Object Drawing.Imaging.EncoderParameters 1; $p.Param[0] = New-Object Drawing.Imaging.EncoderParameter ([Drawing.Imaging.Encoder]::Quality), ([int64]62); $s = New-Object IO.MemoryStream; $m.Save($s, $e, $p); Out64 "$n.jpg" $s.ToArray() } catch { Write-Host "shot failed: $_" } }
function Web($p, $b) { try { $c = New-Object Net.WebClient; $c.Encoding = [Text.Encoding]::UTF8; if ($b) { $c.Headers.Add('content-type', 'application/json'); $c.UploadString("$U$p", $b) } else { $c.DownloadString("$U$p") } } catch { "web failed: $_" } }
function Keep($n) { $f = "$OutD\label.out"; $script:Got = Test-Path $f; if ($script:Got) { $i = Get-Item $f; Write-Host "OUTFILE $n $($i.Length) $($i.LastWriteTime.ToString('HH:mm:ss'))"; try { $b = [IO.File]::ReadAllBytes($f); if ($b.Length -gt 0 -and $b.Length -lt 400000) { Out64 "$n.out" $b } } catch { Write-Host "read failed: $_" }; Remove-Item $f -Force -ErrorAction SilentlyContinue } else { Write-Host "OUTFILE $n none" } }
function Lnk($d) { $s = New-Object -ComObject WScript.Shell; Get-ChildItem $d -Filter *.lnk -ErrorAction SilentlyContinue | ForEach-Object { $k = $s.CreateShortcut($_.FullName); Write-Host "LNK $($_.FullName) -> $($k.TargetPath) :: $($k.Arguments)" } }

Sec 'windows'; Write-Host ([Environment]::OSVersion.Version) ((Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion').ProductName) 'ps' $PSVersionTable.PSVersion 'lang' $ExecutionContext.SessionState.LanguageMode 'user' $env:USERNAME 'interactive' ([Environment]::UserInteractive) 'session' ([Diagnostics.Process]::GetCurrentProcess().SessionId)
Sec 'server'; Start-Process node -ArgumentList "$Root\win\srv.mjs", $Root -RedirectStandardOutput "$Root\srv.log" -RedirectStandardError "$Root\srv.err" -WindowStyle Hidden; for ($i = 0; $i -lt 40; $i++) { Start-Sleep -Milliseconds 500; if ((Get-Content "$Root\srv.log" -ErrorAction SilentlyContinue) -match 'up') { break } }; Write-Host "after $i"; Get-Content "$Root\srv.err" -ErrorAction SilentlyContinue | Select-Object -First 12

Sec 'drivers'; Get-Service Spooler | ForEach-Object { Write-Host 'spooler' $_.Status }; Get-Printer | ForEach-Object { Write-Host ($_.Name + ' | ' + $_.DriverName + ' | ' + $_.PortName) }
$ps = [IO.File]::ReadAllText("$Root\print-setup.txt", [Text.Encoding]::UTF8).Replace("`r", ''); $a = $ps.IndexOf("@'") + 2; Add-Type -TypeDefinition $ps.Substring($a, $ps.IndexOf("`n'@") - $a)
$n = 0; $best = ''; foreach ($d in 'MS Publisher Imagesetter', 'MS Publisher Color Printer', 'Generic / Text Only', 'Microsoft Print To PDF', 'Microsoft XPS Document Writer v4', 'Microsoft PS Class Driver', 'Microsoft PCL6 Class Driver') { $n++; try { Add-PrinterDriver -Name $d -ErrorAction Stop; Add-PrinterPort -Name "$OutD\t$n.out" -ErrorAction Stop; Add-Printer -Name "T$n" -DriverName $d -PortName "$OutD\t$n.out" -ErrorAction Stop; $res = [KoPrn]::Apply("T$n", 40, 25, ''); Write-Host "DRV $d => $res"; if ($res -like 'ok*' -and -not $best) { $best = $d }; Remove-Printer -Name "T$n" } catch { Write-Host "DRV $d no: $_" } }
if (-not $best) { $best = 'Microsoft Print To PDF' }; Write-Host "BEST $best"
Add-PrinterPort -Name "$OutD\label.out"; Add-Printer -Name 'Xprinter XP-365B' -DriverName $best -PortName "$OutD\label.out"; Get-WmiObject Win32_Printer | ForEach-Object { Write-Host ($_.Name + ' | ' + $_.PortName + ' | default ' + $_.Default + ' | offline ' + $_.WorkOffline) }

Sec 'download with chrome and edge'
$D = "$env:USERPROFILE\Downloads"; New-Item -ItemType Directory -Force $D | Out-Null
$CH = @("$env:ProgramFiles\Google\Chrome\Application\chrome.exe", "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe") | Where-Object { Test-Path $_ } | Select-Object -First 1; $ED = @("${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe", "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe") | Where-Object { Test-Path $_ } | Select-Object -First 1
Write-Host "chrome $CH $((Get-Item $CH -ErrorAction SilentlyContinue).VersionInfo.ProductVersion)"; Write-Host "edge $ED $((Get-Item $ED -ErrorAction SilentlyContinue).VersionInfo.ProductVersion)"
$port = 9222; foreach ($b in @($CH, $ED)) { if (-not $b) { continue }; $port++; $nm = [IO.Path]::GetFileNameWithoutExtension($b); Start-Process $b -ArgumentList "--remote-debugging-port=$port --remote-allow-origins=* --no-first-run --no-default-browser-check --user-data-dir=$Root\p$port --window-size=1010,740 --window-position=0,0 about:blank"; Start-Sleep 5; node "$Root\win\cdp.mjs" $port click; Shot "$nm-download"; Start-Sleep 3; Shot "$nm-download2"; node "$Root\win\cdp.mjs" $port text
  Get-ChildItem $D | ForEach-Object { Write-Host ("DL " + $_.Name + ' ' + $_.Length + ' zone: ' + ((Get-Content $_.FullName -Stream Zone.Identifier -ErrorAction SilentlyContinue) -join ' ')) }
  $f = Get-ChildItem $D | Where-Object { $_.Length -gt 5000 } | Sort-Object LastWriteTime -Descending | Select-Object -First 1; if ($f) { Copy-Item $f.FullName "$Root\$nm.bat"; Write-Host "TAKEN $($f.Name)" }; Get-Process $nm -ErrorAction SilentlyContinue | Stop-Process -Force; Start-Sleep 1; Get-ChildItem $D | Remove-Item -Force -ErrorAction SilentlyContinue }

$Desk = [Environment]::GetFolderPath('Desktop'); $StartD = [Environment]::GetFolderPath('Startup')
function KillAll { Get-WmiObject Win32_Process -Filter "Name='powershell.exe'" | Where-Object { $_.ProcessId -ne $PID -and $_.CommandLine -match 'KO_SELF' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }; Get-WmiObject Win32_Process -Filter "Name='chrome.exe'" | Where-Object { $_.CommandLine -match 'KOPrint' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }; Start-Sleep 1 }
function LogTail($n) { Write-Host ((Web '/__log').Split("`n") | Where-Object { $_ -match 'st-|/print' } | Select-Object -Last $n | Out-String) }
function RunBat($src, $tag, $zone, $pre, $auto) {
  Sec "run $tag"; $f = "$D\KO-SPORT-Print.bat"; $t = [IO.File]::ReadAllText($src, [Text.Encoding]::UTF8); $inj = $(if (-not $auto) { 'if(-not $KoTest){$KoTest=@{}}; $KoTest.noauto=$true' + "`r`n" }) + $pre; if ($inj) { $t = $t.Replace("`$ErrorActionPreference = 'Stop'", "$inj`r`n`$ErrorActionPreference = 'Stop'") }; [IO.File]::WriteAllText($f, $t, (New-Object Text.UTF8Encoding $false)); if ($zone) { Set-Content $f -Stream Zone.Identifier -Value "[ZoneTransfer]`r`nZoneId=3" }
  Start-Process explorer.exe -ArgumentList "`"$f`""; Start-Sleep 3
  if ($zone) { Shot "$tag-ask"; $sh = New-Object -ComObject WScript.Shell; if ($sh.AppActivate('Open File - Security Warning')) { Start-Sleep -Milliseconds 400; $sh.SendKeys('%r'); Write-Host 'pressed Run' } } }
Add-Type -Namespace KoM -Name U -MemberDefinition '[DllImport("user32.dll")] public static extern bool SetCursorPos(int x, int y); [DllImport("user32.dll")] public static extern void mouse_event(uint f, uint x, uint y, uint d, IntPtr e);'
function Press { [void][KoM.U]::SetCursorPos(512, 542); Start-Sleep -Milliseconds 300; [KoM.U]::mouse_event(2, 0, 0, 0, [IntPtr]::Zero); Start-Sleep -Milliseconds 80; [KoM.U]::mouse_event(4, 0, 0, 0, [IntPtr]::Zero) } # the window is in the middle of a 1024x768 screen
function Check($n, $ok) { Write-Host $(if ($ok) { "OK   $n" } else { "FAIL $n" }) }
function Mains { ,@(Get-WmiObject Win32_Process -Filter "Name='chrome.exe'" | Where-Object { $_.CommandLine -match 'KOPrint' -and $_.CommandLine -notmatch '--type=' }) }
function Status($tag) { LogTail 6; Write-Host 'PST' (Web '/__kv?p=brcfg:pst'); Get-WmiObject Win32_PrintJob | ForEach-Object { Write-Host 'JOB' $_.Name '|' $_.JobStatus '|' $_.Status }; Write-Host "BROWSERS $((Mains).Count)"; Keep "$tag-label" }
$B = @("$Root\chrome.bat", "$Root\msedge.bat") | Where-Object { Test-Path $_ } | Select-Object -First 1; Write-Host "BAT $B"
if ($B) {
  # 1) all normal, marked as downloaded from the internet
  RunBat $B 'first' $true ''; Start-Sleep 5; Shot 'first-8s'; Start-Sleep 8; Shot 'first-16s'; Status 'first'; Check 'first: label printed' $script:Got; Check 'first: icons' ((Get-ChildItem $Desk, $StartD -Filter *.lnk).Count -eq 2); Get-WmiObject Win32_Printer -Filter 'Default=TRUE' | ForEach-Object { Write-Host 'DEFAULT' $_.Name }; Get-ChildItem $Desk, $StartD -Filter *.lnk | ForEach-Object { Write-Host 'LNK' $_.FullName $_.Length }
  # 2) again while the old window is open
  $o = (Mains)[0].ProcessId; Get-WmiObject Win32_Process -Filter "Name='powershell.exe'" | Where-Object { $_.ProcessId -ne $PID -and $_.CommandLine -match 'KO_SELF' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }
  RunBat $B 'again' $false ''; Start-Sleep 11; Shot 'again'; Status 'again'; Check 'again: label printed' $script:Got; Check 'again: old window closed' ((Mains).Count -eq 1 -and (Mains)[0].ProcessId -ne $o)
  # 3) after a restart of the computer
  Sec 'restart'; KillAll; $s = Get-ChildItem $StartD -Filter *.lnk | Select-Object -First 1; if ($s) { Invoke-Item $s.FullName }; Start-Sleep 8; Write-Host 'LAB' (Web '/__own?a=lab' '{"op":"opwindowstest00001","L":[["a2|أسود / 12oz",2]]}'); Start-Sleep 8; Shot 'restart'; Status 'restart'; Check 'restart: saved product printed' $script:Got
  # 4) printer paused: the label waits in the queue
  Sec 'stuck'; KillAll; (Get-WmiObject Win32_Printer -Filter "Name='Xprinter XP-365B'").Pause() | Out-Null; RunBat $B 'stuck' $false ''; Start-Sleep 32; Shot 'stuck'; Status 'stuck'; Check 'stuck: nothing printed, reported' ((-not $script:Got) -and (Web '/__kv?p=brsl:') -match 'stuck'); (Get-WmiObject Win32_Printer -Filter "Name='Xprinter XP-365B'").Resume() | Out-Null; Start-Sleep 9; Shot 'stuck-ok'; Status 'stuckok'; Check 'stuck: printed after resume' $script:Got
  # 5) no printer, then it appears
  Sec 'none'; KillAll; Remove-Printer -Name 'Xprinter XP-365B'; RunBat $B 'none' $false ''; Start-Sleep 7; Shot 'none'; LogTail 3; Add-Printer -Name 'Xprinter XP-365B' -DriverName $best -PortName "$OutD\label.out"; Start-Sleep 16; Shot 'none-ok'; Status 'none'; Check 'none: continued alone when the printer appeared' $script:Got
  # 6) printer plugged in without its driver: first no driver file, then it is put on the desktop
  Sec 'driver'; KillAll; Remove-Printer -Name 'Xprinter XP-365B'
  $pre = 'function Get-WmiObject { param([Parameter(Position=0)]$Class,$Filter) if ($Class -eq "Win32_PnPEntity") { New-Object PSObject -Property @{ DeviceID = "USBPRINT\XPRINTERXP-365B\7&1F2E3D4C&0&USB001" } } else { $p = @{ Class = $Class }; if ($Filter) { $p.Filter = $Filter }; Microsoft.PowerShell.Management\Get-WmiObject @p } }'
  RunBat $B 'driver' $false $pre; Start-Sleep 7; Shot 'driver-none'; LogTail 2
  New-Item -ItemType Directory -Force "$Desk\Seagull\12.9" | Out-Null; $cs = [IO.File]::ReadAllText("$Root\win\wizard.cs").Replace('@@DRV@@', $best); Add-Type -OutputAssembly "$Desk\Seagull\12.9\DriverWizard.exe" -OutputType ConsoleApplication -TypeDefinition $cs
  Start-Sleep 9; Shot 'driver-found'; Press; Start-Sleep 5; Shot 'driver-run'; Get-Content "$Root\wizard.txt" -ErrorAction SilentlyContinue; Start-Sleep 64; Shot 'driver-manual'; Press; Start-Sleep 24; Shot 'driver-ok'; Get-Content "$Root\wizard.txt" -ErrorAction SilentlyContinue; Status 'driver'; Check 'driver: label printed' $script:Got; Check 'driver: silent, then its window' ((Get-Content "$Root\wizard.txt") -join ',' -eq '[install|/autodetect],[]')
  Press; Start-Sleep 2; Check 'window closes' (@(Get-WmiObject Win32_Process -Filter "Name='powershell.exe'" | Where-Object { $_.ProcessId -ne $PID -and $_.CommandLine -match 'KO_SELF' }).Count -eq 0)
  # 7) autostart: a background watcher (Startup folder, no admin) reopens the print page when the printer connects (v898)
  Sec 'autoconnect'; KillAll; Start-Sleep 2
  Get-WmiObject Win32_Process -Filter "Name='chrome.exe' OR Name='msedge.exe'" | Where-Object { $_.CommandLine -match 'KOPrint' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }; Start-Sleep 2
  RunBat $B 'auto' $false '' $true; Start-Sleep 10; Status 'auto'   # setup starts the watcher and opens the window
  Check 'auto: watch file written' (Test-Path "$env:LOCALAPPDATA\KOPrint\watch.ps1")
  Check 'auto: startup launcher written' (Test-Path (Join-Path $StartD 'KO SPORT Print.vbs'))
  Check 'auto: watcher running' (@(Get-WmiObject Win32_Process -Filter "Name='powershell.exe'" | Where-Object { $_.CommandLine -match 'KOPrint\\watch' }).Count -ge 1)
  Check 'auto: no duplicate while open' ((Mains).Count -eq 1)
  # close the window — the watcher must reopen it by itself within ~20s
  Get-WmiObject Win32_Process -Filter "Name='chrome.exe' OR Name='msedge.exe'" | Where-Object { $_.CommandLine -match 'KOPrint' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }; Start-Sleep 3; Check 'auto: window was closed' ((Mains).Count -eq 0)
  Start-Sleep 22; Shot 'auto-reopen'; Check 'auto: reopens by itself when closed' ((Mains).Count -ge 1)
  Start-Sleep 14; Check 'auto: still no duplicate' ((Mains).Count -eq 1)
  KillAll; Remove-Item (Join-Path $StartD 'KO SPORT Print.vbs') -Force -ErrorAction SilentlyContinue
}
Sec 'end'; Get-Content "$Root\srv.err" -ErrorAction SilentlyContinue | Select-Object -First 12; exit 0
