// تخزين وتشغيل محلي للسيرفر، مشترك بين التجارب (tools/decide/test.mjs وtools/show/test.mjs)
import crypto from "node:crypto"; import fsx from "node:fs"; import { pathToFileURL } from "node:url";
const WK = process.env.KO_WK || new URL("../dist/_worker.js", import.meta.url).pathname, dist = process.env.KO_WK ? WK + ".d/" : new URL("../dist/", import.meta.url).pathname;
export function kv() { const mem = new Map(), last = new Map(), S = { mem, fast: false,
  async get(k, o) { const v = mem.get(k); if (v == null) return null; const t = typeof o === "string" ? o : o && o.type; return t === "json" ? JSON.parse(v.value) : v.value; },
  async getWithMetadata(k, o) { const v = mem.get(k); return { value: v == null ? null : await S.get(k, o), metadata: v ? v.metadata : null }; },
  async put(k, v, o) { if (S.fast && last.has(k) && performance.now() - last.get(k) < 1000) throw new Error("KV PUT failed: 429 " + k); last.set(k, performance.now()); mem.set(k, { value: typeof v === "string" || v instanceof ArrayBuffer || ArrayBuffer.isView(v) ? v : JSON.stringify(v), metadata: (o && o.metadata) || null }); },
  async delete(k) { mem.delete(k); },
  async list(o = {}) { const p = o.prefix || ""; return { keys: [...mem.keys()].filter((k) => k.startsWith(p)).sort().map((name) => ({ name, metadata: mem.get(name).metadata || undefined })), list_complete: true }; } }; return S; }
export async function boot() { const STORE = kv(), env = { STORE, ACCT_SECRET: "test-secret", ADMIN_PASSWORD: "lab-pass", AI: { run: async () => ({ response: "" }) }, ASSETS: { fetch: async (r) => { try { return new Response(fsx.readFileSync(dist + new URL(r.url || r).pathname)); } catch { return new Response("", { status: 404 }); } } } }, ctx = { waitUntil() {}, passThroughOnException() {} };
  const w = (await import(pathToFileURL(WK).href)).default, acct = (phone, name) => STORE.put("acct:" + phone, { phone, name, hash: "abcdefgh" + phone, governorate: "دمشق", at: "2026-01-01T00:00:00Z" });
  const tok = async (phone) => { const b = `${phone}.${Date.now() + 9e9}.abcdefgh`; return b + "." + crypto.createHmac("sha256", env.ACCT_SECRET).update(b).digest("base64url"); }; return { STORE, env, ctx, w, acct, tok }; }
