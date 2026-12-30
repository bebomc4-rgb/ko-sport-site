#!/usr/bin/env python3
# (v894) رسمات اللصاقات ← src/assets/lblart.js : python3 tools/labels/art.py   (بدو: pip install pillow numpy، وPlaywright لكلمة KO SPORT)
# التنين من new-logo/ (ممنوع يتغيّر شكلو)، وكلمة KO SPORT من --kwm بـ store.css. أبيض وأسود بس، ونقطة الرسمة = نقطة طابعة 203 (0.125 مم).
# الرسمة = مسار SVG من مستطيلات (مو صورة): بتطلع حادة عالطابعة، وبلا شفافية (طباعة الويندوز بتخربط بالصور الشفافة فوق خطوط الباركود).
import json, os, re, subprocess, sys, tempfile, urllib.parse
import numpy as np
from PIL import Image
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
BAND = (94, 132)      # الشريط يلي كل خطوطو كاملة (بيمرق تحت عين التنين). أقصر من هيك القارئ بيتعب
SPLIT = 87            # من هالعمود وطالع: وجه التنين (بالشكل التاني أسود كامل)

def ink():
    a = np.asarray(Image.open(os.path.join(R, "new-logo", "KO_Sport_dragon_final_black_red_2400px.png")).convert("RGBA")).astype(float)
    k = (a[..., :3].max(2) < 70) * a[..., 3] / 255  # الجسم الأسود بس: الخطوط الملوّنة والعين والسنان بيضلو بياض
    y, x = np.where(k > .5); return Image.fromarray((k[y.min():y.max() + 1, x.min():x.max() + 1] * 255).astype("uint8"))
def bit(im, w): return np.asarray(im.resize((w, round(im.height * w / im.width)), Image.BOX)) / 255. >= .5
def edge(a):  # حدود الرسمة من جوّا، سماكة نقطتين
    s = lambda p: np.pad(p, 1); p = s(a); e = a & ~(p[1:-1, 1:-1] & p[:-2, 1:-1] & p[2:, 1:-1] & p[1:-1, :-2] & p[1:-1, 2:]); p = s(e); return (p[1:-1, 1:-1] | p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]) & a
def runs(row):
    d = np.diff(np.concatenate([[0], row.astype(int), [0]])); return [(int(i), int(j)) for i, j in zip(np.where(d == 1)[0], np.where(d == -1)[0])]
def path(a):  # مستطيلات: أسطر ورا بعض بنفس البداية والنهاية = مستطيل واحد
    out, live = [], {}
    for y in range(a.shape[0] + 1):
        now = set(runs(a[y])) if y < a.shape[0] else set()
        for r in [r for r in live if r not in now]: out.append((r[0], live.pop(r), r[1] - r[0], y))
        for r in now: live.setdefault(r, y)
    s, px, py = "", 0, 0
    for x, y0, w, y1 in sorted((x, y0, w, y1) for x, y0, w, y1 in out): s += f"m{x - px} {y0 - py}h{w}v{y1 - y0}h-{w}z"; px, py = x, y0
    return s.replace(" -", "-")
def word():
    css = open(os.path.join(R, "src", "assets", "store.css"), encoding="utf-8").read(); svg = urllib.parse.unquote(re.search(r'--kwm:url\("data:image/svg\+xml,(.*?)"\)', css, re.S).group(1)); t = tempfile.mkdtemp()
    open(t + "/a.html", "w").write('<body style="margin:20px;background:#fff">' + svg.replace("<svg ", '<svg width="2000" ', 1)); js = 'const {createRequire}=require("module");const {chromium}=createRequire(process.env.PW||"/opt/npm-tools/node_modules/")("playwright");(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:2060,height:420}});await p.goto("file://"+process.argv[1]+"/a.html");await p.screenshot({path:process.argv[1]+"/a.png"});await b.close()})()'
    subprocess.run(["node", "-e", js, t], check=True); a = 255 - np.asarray(Image.open(t + "/a.png").convert("L")); y, x = np.where(a > 127); return Image.fromarray(a[y.min():y.max() + 1, x.min():x.max() + 1])

I = ink(); D = bit(I, 190); assert D.shape == (191, 190), D.shape
y0, y1 = BAND; out = D.copy(); out[y0:y1] = False; E = edge(D); E[y0:y1] = False
F = E.copy(); F[:y0, SPLIT:] = D[:y0, SPLIT:]; F[y1:, SPLIT:] = D[y1:, SPLIT:]; F[y0 - 1, SPLIT:] = False; F[y1, SPLIT:] = False
cols = [[v for r in runs(out[:, x]) for v in r] for x in range(190)]
A = {"w": 190, "h": 191, "b": list(BAND), "x": SPLIT, "a": path(E), "f": path(F), "c": cols, "s": path(bit(I, 80)), "k": path(bit(word(), 88))}
js = "/* رسمات لصاقات KO SPORT (v894). الملف بيطلع من tools/labels/art.py، لا تعدّلو بالإيد. a = حدود التنين، f = نفسو والوجه أسود، c = وين التنين بكل عمود (لخطوط الباركود)، b = الشريط الكامل، s = تنين صغير، k = كلمة KO SPORT */\nwindow.KOArt=" + json.dumps(A, separators=(",", ":")) + ";\n"
open(os.path.join(R, "src", "assets", "lblart.js"), "w", encoding="utf-8").write(js); print("lblart.js", len(js), {k: len(v) if isinstance(v, str) else "" for k, v in A.items()})
