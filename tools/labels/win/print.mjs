// بيعمل print.html: كل أشكال اللصاقات (branch.js + lblart.js + lblart2.js) بأسماء تجربة، لتنطبع من كروم حقيقي عالويندوز.
//   node tools/labels/win/print.mjs > win/print.html      وبعدين runp.ps1 (بالـ win.yml بدل run.ps1، على windows-2022)
import fs from "node:fs";
const S = new URL("../../../src/assets/", import.meta.url), src = fs.readFileSync(new URL("branch.js", S), "utf8"), cut = (a, b) => { const i = src.indexOf(a); if (i < 0) throw Error("ما لقيت: " + a); return src.slice(i, src.indexOf(b, i)); };
const code = `const esc=(s)=>String(s??"").replace(/[&<>"']/g,(c)=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));const cfg=()=>({});${cut("  const dim = (sz)", "\n")}\n${cut("  function ean(code)", "  // الطباعة: جوّا التطبيق")}`;
process.stdout.write(`<!doctype html><meta charset="utf-8"><script>${["lblart.js", "lblart2.js"].map((f) => fs.readFileSync(new URL(f, S), "utf8")).join("\n")}</script><script>${code}
const L=[["منتج تجربة أبيض وأسود - TEST","قياس 12","2000000000015","20000011"],["منتج تجربة اسمو طويل كتير لحتى ينزل على سطرين وتلاتة - TEST","أسود وأحمر / قياس 42-43","2000000000022","20000028"]],D=[];for(const [n,o,c,e] of L)for(const st of [0,1,2,3,4,5,6,7])D.push(sheet([{k:"x",name:n,opt:o,code:c,e,p:0,n:1}],0,0,{sz:"40x25",pr:0,st}));
const body=(h)=>h.slice(h.indexOf('<div class="l">'),h.indexOf("</body>"));const all=D[0].slice(0,D[0].indexOf('<div class="l">'))+D.map(body).join("")+"</body></html>";
addEventListener("load",()=>{const f=document.createElement("iframe");f.style.cssText="position:fixed;left:-9999px;top:0;width:300mm;height:300mm;border:0";f.onload=()=>setTimeout(()=>{f.contentWindow.focus();f.contentWindow.print();document.title="PRINTED"},600);f.srcdoc=all;document.body.appendChild(f)});</script>`);
