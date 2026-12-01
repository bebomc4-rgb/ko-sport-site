#!/usr/bin/env python3
"""
سكريبت تحسين صور الجملة:
- خلفية بيضاء نقية
- إضاءة سينمائية (gradient overlay خفيف من الأعلى)
- تحسين التباين والحدة
- يشتغل على كل الصور المرفوعة بـ /api/wholesale/img/

طريقة الاستخدام:
  python3 enhance-wholesale.py --url https://ko-sport.online --token ADMIN_TOKEN

أو مع ملف محلي للاختبار:
  python3 enhance-wholesale.py --test photo.jpg
"""

import sys, os, io, argparse, urllib.request, urllib.parse, json
from PIL import Image, ImageFilter, ImageEnhance, ImageDraw

# ---- معالجة صورة واحدة ----
def enhance(img: Image.Image) -> Image.Image:
    # 1. تحويل لـ RGBA
    img = img.convert("RGBA")
    w, h = img.size

    # 2. خلفية بيضاء
    bg = Image.new("RGBA", (w, h), (255, 255, 255, 255))
    bg.alpha_composite(img)
    out = bg.convert("RGB")

    # 3. تحسين التباين والحدة
    out = ImageEnhance.Contrast(out).enhance(1.08)
    out = ImageEnhance.Sharpness(out).enhance(1.3)

    # 4. إضاءة سينمائية: vignette خفيف (تعتيم الحواف قليلاً)
    # يعطي إحساس بأن الإضاءة من المركز
    vign = Image.new("L", (w, h), 255)
    draw = ImageDraw.Draw(vign)
    steps = 18
    for i in range(steps):
        ratio = i / steps
        alpha = int(255 * (1 - ratio * 0.18))  # تعتيم ناعم 18% على الحواف
        mx, my = int(w * ratio * 0.5), int(h * ratio * 0.5)
        draw.rectangle([mx, my, w - mx, h - my], fill=alpha)
    # blur المask لتدرج ناعم
    vign = vign.filter(ImageFilter.GaussianBlur(min(w, h) * 0.12))
    out_rgba = out.convert("RGBA")
    # طبّق: الحواف بتصير أفتح قليلاً
    lit = Image.new("RGB", (w, h), (255, 255, 255))
    out = Image.composite(out, lit, vign)

    return out


def process_bytes(data: bytes, fmt: str = "JPEG") -> bytes:
    img = Image.open(io.BytesIO(data))
    out = enhance(img)
    buf = io.BytesIO()
    out.save(buf, format=fmt, quality=92, optimize=True)
    return buf.getvalue()


# ---- تشغيل على ملف محلي (اختبار) ----
def test_local(path: str):
    with open(path, "rb") as f:
        data = f.read()
    out = process_bytes(data)
    name, ext = os.path.splitext(path)
    out_path = name + "_enhanced.jpg"
    with open(out_path, "wb") as f:
        f.write(out)
    print(f"✅ حُفظت: {out_path}")


# ---- تشغيل على كل صور الجملة عبر API ----
def run_on_server(base_url: str, token: str, dry_run: bool = False):
    base_url = base_url.rstrip("/")
    headers = {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}

    # جلب قائمة المنتجات
    req = urllib.request.Request(f"{base_url}/api/wholesale", headers={"Authorization": f"Bearer {token}"})
    with urllib.request.urlopen(req) as r:
        items = json.loads(r.read())["items"]

    print(f"📦 {len(items)} منتج")
    done = 0

    for item in items:
        pid = item.get("id")
        img_url = item.get("img")
        if not pid or not img_url:
            continue

        # تحميل الصورة
        if img_url.startswith("/"):
            img_url = base_url + img_url
        try:
            with urllib.request.urlopen(img_url) as r:
                img_data = r.read()
        except Exception as e:
            print(f"  ⚠ {item.get('name','?')}: فشل تحميل الصورة - {e}")
            continue

        # معالجة
        try:
            new_data = process_bytes(img_data)
        except Exception as e:
            print(f"  ⚠ {item.get('name','?')}: فشل المعالجة - {e}")
            continue

        if dry_run:
            print(f"  🔍 (dry) {item.get('name','?')}: {len(img_data)//1024}KB → {len(new_data)//1024}KB")
            continue

        # رفع الصورة المحسّنة (PUT /api/wholesale/{id})
        # الصورة كـ multipart أو base64 حسب ما يقبل السيرفر
        # نرفعها كـ data URL بـ PATCH على الـ item
        import base64
        b64 = base64.b64encode(new_data).decode()
        payload = json.dumps({"img": f"data:image/jpeg;base64,{b64}"}).encode()
        req2 = urllib.request.Request(
            f"{base_url}/api/wholesale/{pid}",
            data=payload,
            headers={"Authorization": f"Bearer {token}", "Content-Type": "application/json"},
            method="PUT"
        )
        try:
            with urllib.request.urlopen(req2) as r2:
                res = json.loads(r2.read())
            if res.get("ok"):
                print(f"  ✅ {item.get('name','?')}")
                done += 1
            else:
                print(f"  ⚠ {item.get('name','?')}: {res}")
        except Exception as e:
            print(f"  ✖ {item.get('name','?')}: {e}")

    print(f"\n✅ تم تحسين {done}/{len(items)} منتج")


if __name__ == "__main__":
    p = argparse.ArgumentParser(description="تحسين صور الجملة")
    p.add_argument("--test", metavar="FILE", help="اختبار على ملف محلي")
    p.add_argument("--url", default="https://ko-sport.online", help="رابط الموقع")
    p.add_argument("--token", help="توكن الأدمن (من لوحة التحكم)")
    p.add_argument("--dry", action="store_true", help="عرض بس بلا تعديل")
    args = p.parse_args()

    if args.test:
        test_local(args.test)
    elif args.token:
        run_on_server(args.url, args.token, dry_run=args.dry)
    else:
        print("استخدام:")
        print("  python3 enhance-wholesale.py --test photo.jpg")
        print("  python3 enhance-wholesale.py --token ADMIN_TOKEN")
        print("  python3 enhance-wholesale.py --token ADMIN_TOKEN --dry   (بلا تعديل، شوف بس)")
        sys.exit(1)
