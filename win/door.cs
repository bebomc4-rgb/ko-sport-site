using System; using System.Collections.Generic; using System.IO; using System.Net; using System.Net.Sockets; using System.Runtime.InteropServices; using System.Text; using System.Threading;
// KO SPORT: بيستلم صورة اللصاقة من نافذة الطباعة (على نفس الكمبيوتر بس) وبيسلّمها للطابعة دغري، بلا ما تمرق على طباعة المتصفح
public static class KoDoor {
  [DllImport("gdi32.dll", CharSet = CharSet.Unicode, SetLastError = true)] static extern IntPtr CreateDC(string d, string n, string o, IntPtr m);
  [DllImport("gdi32.dll", CharSet = CharSet.Unicode)] static extern IntPtr CreateIC(string d, string n, string o, IntPtr m);
  [DllImport("gdi32.dll")] static extern bool DeleteDC(IntPtr d);
  [DllImport("gdi32.dll")] static extern int GetDeviceCaps(IntPtr d, int i);
  [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)] struct DI { public int cb; public string n; public string o; public string t; public int f; }
  [DllImport("gdi32.dll", CharSet = CharSet.Unicode, SetLastError = true)] static extern int StartDoc(IntPtr d, ref DI i);
  [DllImport("gdi32.dll", SetLastError = true)] static extern int StartPage(IntPtr d);
  [DllImport("gdi32.dll", SetLastError = true)] static extern int EndPage(IntPtr d);
  [DllImport("gdi32.dll", SetLastError = true)] static extern int EndDoc(IntPtr d);
  [DllImport("gdi32.dll")] static extern int AbortDoc(IntPtr d);
  [DllImport("gdi32.dll", SetLastError = true)] static extern int StretchDIBits(IntPtr d, int x, int y, int w, int h, int sx, int sy, int sw, int sh, byte[] b, byte[] i, uint u, uint r);
  [DllImport("winspool.drv", CharSet = CharSet.Unicode, SetLastError = true)] static extern bool GetDefaultPrinter(StringBuilder b, ref int n);
  static string Site = ""; static readonly object Lock = new object(); static readonly Dictionary<string, string> Done = new Dictionary<string, string>(); static readonly Queue<string> Old = new Queue<string>();
  static string Def() { int n = 512; StringBuilder b = new StringBuilder(n); return GetDefaultPrinter(b, ref n) ? b.ToString() : ""; }
  static string Q(string s) { return "\"" + s.Replace("\\", "\\\\").Replace("\"", "\\\"") + "\""; }
  static string Info() { string p = Def(); if (p == "") return "{\"ok\":0}"; IntPtr d = CreateIC("WINSPOOL", p, null, IntPtr.Zero); if (d == IntPtr.Zero) return "{\"ok\":0,\"p\":" + Q(p) + "}"; string r = "{\"ok\":1,\"v\":1,\"p\":" + Q(p) + ",\"w\":" + GetDeviceCaps(d, 8) + ",\"h\":" + GetDeviceCaps(d, 10) + ",\"x\":" + GetDeviceCaps(d, 88) + ",\"y\":" + GetDeviceCaps(d, 90) + "}"; DeleteDC(d); return r; }
  static int U(byte[] q, int o) { return q[o] | q[o + 1] << 8; }
  static byte[] Head(int w, int h) { byte[] b = new byte[48]; BitConverter.GetBytes(40).CopyTo(b, 0); BitConverter.GetBytes(w).CopyTo(b, 4); BitConverter.GetBytes(-h).CopyTo(b, 8); b[12] = 1; b[14] = 1; b[40] = b[41] = b[42] = 255; return b; }
  // q = كم لصاقة مختلفة، وبعدها لكل وحدة: كم نسخة، عرض، طول (نقاط)، والصورة (بت لكل نقطة، 1 = أسود)
  static string Print(string id, byte[] q) {
    lock (Lock) {
      string was; if (Done.TryGetValue(id, out was)) return was; string p = Def(), r; System.Diagnostics.Stopwatch t = System.Diagnostics.Stopwatch.StartNew(); if (p == "") return "{\"ok\":0,\"er\":\"none\"}";
      IntPtr d = CreateDC("WINSPOOL", p, null, IntPtr.Zero); if (d == IntPtr.Zero) return "{\"ok\":0,\"er\":\"open " + Marshal.GetLastWin32Error() + "\"}"; int pages = 0, job = 0; bool open = false;
      try {
        int W = GetDeviceCaps(d, 8), H = GetDeviceCaps(d, 10), k = U(q, 0), o = 2; DI i = new DI(); i.cb = Marshal.SizeOf(typeof(DI)); i.n = "KO SPORT";
        for (int a = 0; a < k; a++) { int w = U(q, o + 2), h = U(q, o + 4); if (Math.Abs(w - W) > 8 || Math.Abs(h - H) > 8) throw new Exception("size " + W + "x" + H); o += 6 + (w + 7) / 8 * h; } if (o != q.Length) throw new Exception("data");
        job = StartDoc(d, ref i); if (job <= 0) throw new Exception("doc " + Marshal.GetLastWin32Error()); open = true; o = 2;
        for (int a = 0; a < k; a++) { int n = U(q, o), w = U(q, o + 2), h = U(q, o + 4), row = (w + 7) / 8, st = (w + 31) / 32 * 4; o += 6; byte[] b = new byte[st * h], hd = Head(w, h); for (int y = 0; y < h; y++) Buffer.BlockCopy(q, o + y * row, b, y * st, row); o += row * h;
          for (int c = 0; c < n; c++) { if (StartPage(d) <= 0) throw new Exception("page " + Marshal.GetLastWin32Error()); StretchDIBits(d, (W - w) / 2, (H - h) / 2, w, h, 0, 0, w, h, b, hd, 0, 0x00CC0020); if (EndPage(d) <= 0) throw new Exception("end " + Marshal.GetLastWin32Error()); pages++; } }
        if (EndDoc(d) <= 0) throw new Exception("enddoc " + Marshal.GetLastWin32Error()); open = false; r = "{\"ok\":1,\"job\":" + job + ",\"n\":" + pages + ",\"ms\":" + t.ElapsedMilliseconds + "}"; Done[id] = r; Old.Enqueue(id); if (Old.Count > 400) Done.Remove(Old.Dequeue());
      } catch (Exception e) { if (open) AbortDoc(d); r = "{\"ok\":0,\"er\":" + Q(e.Message) + "}"; } finally { DeleteDC(d); }
      return r;
    }
  }
  static int Find(byte[] b, int n) { for (int i = 3; i < n; i++) if (b[i] == 10 && b[i - 1] == 13 && b[i - 2] == 10 && b[i - 3] == 13) return i + 1; return -1; }
  static string Hd(string h, string k) { foreach (string l in h.Split('\n')) if (l.StartsWith(k + ":", StringComparison.OrdinalIgnoreCase)) return l.Substring(k.Length + 1).Trim(); return ""; }
  static void One(object x) {
    try { using (TcpClient c = (TcpClient)x) { c.NoDelay = true; c.ReceiveTimeout = c.SendTimeout = 6000; NetworkStream s = c.GetStream(); MemoryStream m = new MemoryStream(); byte[] b = new byte[65536]; int end = -1, len = 0; string h = "";
      while (true) { int n = s.Read(b, 0, b.Length); if (n <= 0) return; m.Write(b, 0, n); if (end < 0) { end = Find(m.GetBuffer(), (int)m.Length); if (end > 0) { h = Encoding.ASCII.GetString(m.GetBuffer(), 0, end); int.TryParse(Hd(h, "Content-Length"), out len); if (len < 0 || len > 9000000) return; } else if (m.Length > 32000) return; } if (end > 0 && m.Length >= end + len) break; }
      string[] l = h.Split('\n')[0].Trim().Split(' '); string or = Hd(h, "Origin"), ho = Hd(h, "Host"), r; bool good = or != "" && Array.IndexOf(Site.Split(' '), or) >= 0 && (ho.StartsWith("127.0.0.1:") || ho.StartsWith("localhost:")); int code = 200;
      if (!good) { code = 403; r = "{}"; } else if (l[0] == "OPTIONS") r = ""; else if (l[0] == "GET" && l[1] == "/i") r = Info(); else if (l[0] == "POST" && l[1].StartsWith("/p?")) { byte[] q = new byte[len]; Buffer.BlockCopy(m.GetBuffer(), end, q, 0, len); r = Print(l[1].Substring(3), q); } else { code = 404; r = "{}"; }
      byte[] o = Encoding.UTF8.GetBytes(r), z = Encoding.ASCII.GetBytes("HTTP/1.1 " + code + " OK\r\n" + (good ? "Access-Control-Allow-Origin: " + or + "\r\nAccess-Control-Allow-Private-Network: true\r\nAccess-Control-Allow-Local-Network: true\r\nAccess-Control-Allow-Methods: GET, POST\r\nAccess-Control-Allow-Headers: content-type\r\nAccess-Control-Max-Age: 7200\r\n" : "") + "Vary: Origin\r\nCache-Control: no-store\r\nContent-Type: application/json; charset=utf-8\r\nContent-Length: " + o.Length + "\r\nConnection: close\r\n\r\n");
      byte[] all = new byte[z.Length + o.Length]; z.CopyTo(all, 0); o.CopyTo(all, z.Length); s.Write(all, 0, all.Length); s.Flush(); c.Client.Shutdown(SocketShutdown.Send); } } catch { }
  }
  public static string Start(int port, string site) {
    try { Site = site; TcpListener t = new TcpListener(IPAddress.Loopback, port); t.Start(); Thread th = new Thread(delegate () { while (true) { try { ThreadPool.QueueUserWorkItem(One, t.AcceptTcpClient()); } catch { Thread.Sleep(200); } } }); th.IsBackground = true; th.Start(); return "ok"; } catch (Exception e) { return "err " + e.Message; }
  }
}
