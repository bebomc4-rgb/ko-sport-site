// بيشغّل الإضافة الحقيقية بكروم (بلا شاشة) ضد Flow المزيّف، وبيطبع شو صار
import { chromium } from "playwright";
import fs from "node:fs";
const EXT = process.argv[2] || "/home/claude/ko-sport-site/flow-extension";
const MAXMIN = +(process.env.MAXMIN || 8), ACCTS = process.env.ACCTS ?? "acc0@gmail.com\nacc1@gmail.com";
const prof = "/tmp/flowprof-" + Date.now();
const ctx = await chromium.launchPersistentContext(prof, {
  executablePath: "/usr/bin/google-chrome", headless: true, viewport: null, ignoreHTTPSErrors: true,
  args: [`--disable-extensions-except=${EXT}`, `--load-extension=${EXT}`, "--host-resolver-rules=MAP flow.google.com 127.0.0.1:8443, MAP ko-sport.online 127.0.0.1:8443, MAP raw.githubusercontent.com 127.0.0.1:8443", "--ignore-certificate-errors", "--no-first-run", "--no-proxy-server", "--disable-background-networking", "--window-size=1400,900"],
});
let sw = ctx.serviceWorkers()[0]; if (!sw) sw = await ctx.waitForEvent("serviceworker", { timeout: 20000 });
const id = new URL(sw.url()).host; console.log("[run] extension", id);
sw.on("console", (m) => console.log("[sw] " + m.text().slice(0, 300)));
const admin = await ctx.newPage(); await admin.goto("https://ko-sport.online/admin.html"); await admin.waitForTimeout(2500);
const pop = await ctx.newPage(); await pop.goto(`chrome-extension://${id}/popup.html`);
if (process.env.PRESEED) await sw.evaluate((s) => chrome.storage.local.set(JSON.parse(s)), process.env.PRESEED);
await pop.waitForTimeout(1500);
if (ACCTS) { await pop.fill("#acc", ACCTS); await pop.click("#save"); }
await pop.waitForTimeout(500); await pop.click("#go");
const t0 = Date.now(); let n = 0;
while (Date.now() - t0 < MAXMIN * 60000) {
  await new Promise((r) => setTimeout(r, 5000)); n++;
  const ev = null;
  const msg = await pop.textContent("#msg").catch(() => "");
  if (n % 3 === 0) console.log(`[run] ${Math.round((Date.now() - t0) / 1000)}s popup: ${msg.slice(0, 140)}`);
  for (const p of ctx.pages()) if (/flow\.google\.com/.test(p.url()) && n % 6 === 0) await p.screenshot({ path: `/tmp/flow-${n}.png` }).catch(() => {});
  if (/خلصو كل الصور|وقّفت|⛔|كل الحسابات خلصت/.test(msg) && Date.now() - t0 > 20000) { console.log("[run] stop condition: " + msg); break; }
}
for (const p of ctx.pages()) if (/flow\.google\.com/.test(p.url())) await p.screenshot({ path: `/tmp/flow-final.png` }).catch(() => {});
console.log("[run] popup log:\n" + (await pop.textContent("#log").catch(() => "")));
await ctx.close();
