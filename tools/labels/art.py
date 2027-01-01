#!/usr/bin/env python3
# رسمات اللصاقات ← src/assets/lblart.js (الأشكال الأولى، v894) و src/assets/lblart2.js (الجداد، v899): python3 tools/labels/art.py   (بدو: pip install pillow numpy، وPlaywright لكلمة KO SPORT)
# التنين من new-logo/ (ممنوع يتغيّر شكلو)، وكلمة KO SPORT من --kwm بـ store.css. أبيض وأسود بس، ونقطة الرسمة = نقطة طابعة 203 (0.125 مم).
# الرسمة = مسار SVG من مستطيلات (مو صورة): بتطلع حادة عالطابعة، وبلا شفافية (طباعة الويندوز بتخربط بالصور الشفافة فوق خطوط الباركود).
import json, os, re, subprocess, sys, tempfile, urllib.parse
import numpy as np
from PIL import Image
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
# (v899، صاحب المتجر 30/12/2026: «المستطيل خارج صورة الدراغون، لازم يكون بنفس حجم الدراغون يسار ويمين»، وبعدها «بدي الدراغون يلي قبل هاد، وباركود تاني تبع KO يلي موصول ببعض»)
# الباركود صار EAN-8 (67 خط بدل 95)، فالشريط يلي تحت العين صار على قد التنين بالزبط: من شعرو لخطمو.
W, BAND, X0, M = 160, (83, 106), 10, 2    # عرض التنين، الشريط يلي كل خطوطو كاملة (2.9 مم)، أول خط، نقاط الخط. (بهالعرض: 10 + 134 = 144 = خطم التنين عند أول سطر بالشريط)
FACE = 75                                 # من هالعمود: وجه التنين (بالشكل التاني أسود كامل، ما عدا الشريط)
KW, KB, KX, KM, KG = 254, (87, 105), 2, 3, 12   # لوغو KO الموصول: عرضو، الشريط (بالخط يلي بيوصل الـ K بالـ O من تحت)، أول خط، نقاط الخط، والبياض بعد الباركود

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

def first(I):  # v894: باركود طويل (EAN-13، 95 خط = 190 نقطة)، والشريط بعرضو كلو
    # (1/1/2027، صاحب المتجر: «لوغو التنين في أجزاء بسيطة عم تكون خارج اللصاقة من الأعلى») التنين كان 191 نقطة بلصاقة 200: نص ميلي عن الطرف، فأي زيحة بالطابعة بتقصّو. صار 175 (نفس الشكل، أصغر 8%): 1.5 مم من فوق ومن تحت
    BAND, SPLIT, W1, PAD = (86, 123), 80, 174, 8  # الشريط يلي كل خطوطو كاملة، ومن هالعمود وجه التنين، عرض التنين، وبياض عاليسار لحتى يقعد بنص الباركود
    d = bit(I, W1); assert d.shape == (175, W1), d.shape
    D = np.zeros((175, 190), bool); D[:, PAD:PAD + W1] = d
    y0, y1 = BAND; o = D.copy(); o[y0:y1] = False; E = edge(D); E[y0:y1] = False
    F = E.copy(); F[:y0, SPLIT:] = D[:y0, SPLIT:]; F[y1:, SPLIT:] = D[y1:, SPLIT:]; F[y0 - 1, SPLIT:] = False; F[y1, SPLIT:] = False
    A = {"w": 190, "h": 175, "b": list(BAND), "x": SPLIT, "a": path(E), "f": path(F), "c": [[v for r in runs(o[:, x]) for v in r] for x in range(190)], "s": path(bit(I, 80)), "k": path(bit(word(), 88))}
    return "/* رسمات لصاقات KO SPORT (v894). الملف بيطلع من tools/labels/art.py، لا تعدّلو بالإيد. a = حدود التنين، f = نفسو والوجه أسود، c = وين التنين بكل عمود (لخطوط الباركود)، b = الشريط الكامل، s = تنين صغير، k = كلمة KO SPORT */\nwindow.KOArt=" + json.dumps(A, separators=(",", ":")) + ";\n"

def out(ink, bars, band, x0, m, q):  # a = حبر ثابت (مسار)، c = وين الخطوط بكل عمود
    return {"w": ink.shape[1], "h": ink.shape[0], "b": list(band), "x": x0, "m": m, "q": q, "a": path(ink), "c": [[v for r in runs(bars[:, x]) for v in r] for x in range(bars.shape[1])]}
def dragon(I, face):
    D = bit(I, W); (y0, y1), n = BAND, 67 * M; F = np.zeros_like(D)
    if face: F[:, FACE:] = True
    ink, bars = (edge(D) & ~F) | (D & F), D & ~F
    for z in (ink, bars): z[y0:y1] = False; z[y1:y1 + 8, X0 + n:] = False  # بالشريط: خطوط الباركود بس. ورا الخطم وتحت الشريط: باقي راس الأنف ما بيضل طاير لحالو
    return out(ink, bars, BAND, X0, M, [12, 11])
def mono():  # لوغو KO الموصول (ko-mono-new.webp، من صاحب المتجر): الخط يلي بيوصل الـ K بالـ O = خطوط الباركود، والقطع الصفرا = أسود، والفضي (ظل) = بياض
    im = Image.open(os.path.join(R, "src", "assets", "brand", "ko-mono-new.webp")).convert("RGBA"); im = im.resize((im.width * 8, im.height * 8), Image.BICUBIC); a = np.asarray(im).astype(float); al = a[..., 3] > 127; mx, mn = a[..., :3].max(2), a[..., :3].min(2)
    yel = al & (mx - mn > 70); blk = al & ~yel & (mx < 62); y, x = np.where(al); box = (x.min(), y.min(), x.max() + 1, y.max() + 1); h = round((box[3] - box[1]) * KW / (box[2] - box[0])); z = lambda m: np.asarray(Image.fromarray((m * 255).astype("uint8")).crop(box).resize((KW, h), Image.BOX)) / 255. >= .5
    Y, K = z(yel), z(blk); (y0, y1), n = KB, 67 * KM; ink, bars = Y | edge(K), K.copy()
    for z in (ink, bars): z[y0:y1, :KX + n + KG] = False
    return out(ink, bars, KB, KX, KM, [0, 0])

def letters(wd):  # كلمة KO من خطوط الباركود (والشريط الكامل هوي قاعدة الحرفين)، وتحتها SPORT أسود
    a = np.asarray(wd) > 127; s0, s1 = max(runs(~a.any(0)), key=lambda r: r[1] - r[0]); w, hk, hb, gap, hs = 134, 84, 18, 6, 32; z = lambda im, h: np.asarray(im.resize((w, h), Image.BOX)) / 255. >= .5
    k, sp = z(wd.crop((0, 0, s0, wd.height)), hk), z(wd.crop((s1, 0, wd.width, wd.height)), hs); y0 = hk - hb; ink = np.zeros((hk + gap + hs, w), bool); bars = ink.copy()
    ink[:y0] = edge(k)[:y0]; bars[:y0] = k[:y0]; ink[hk + gap:] = sp; return out(ink, bars, (y0, hk), 0, 2, [22, 16])

if __name__ == "__main__":
    I = ink(); f = lambda n: os.path.join(R, "src", "assets", n); t = first(I); open(f("lblart.js"), "w", encoding="utf-8").write(t); print("lblart.js", len(t))
    A = {"d": dragon(I, 0), "f": dragon(I, 1), "k": mono(), "w": letters(word())}
    t = "/* رسمات لصاقات KO SPORT (v899). الملف بيطلع من tools/labels/art.py، لا تعدّلو بالإيد. d = التنين والباركود على قدّو، f = نفسو والوجه أسود، k = لوغو KO الموصول، w = كلمة KO SPORT: كل وحدة {w، h، b الشريط الكامل، x أول خط، m نقاط الخط، q الفراغ عاليسار واليمين، a الحبر الثابت، c وين الخطوط بكل عمود} */\nwindow.KOArt2=" + json.dumps(A, separators=(",", ":")) + ";\n"
    open(f("lblart2.js"), "w", encoding="utf-8").write(t); print("lblart2.js", len(t))
