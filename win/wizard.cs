public class W { public static void Main(string[] a) {
  System.IO.File.AppendAllText(@"C:\ko\wizard.txt", "[" + string.Join("|", a) + "]\r\n");
  if (a.Length == 0) { System.Threading.Thread.Sleep(3000); var p = new System.Diagnostics.ProcessStartInfo("powershell", "-NoProfile -Command \"Add-Printer -Name 'Xprinter XP-365B' -DriverName '@@DRV@@' -PortName 'C:\\ko\\out\\label.out'\""); p.UseShellExecute = false; System.Diagnostics.Process.Start(p).WaitForExit(); }
} }
