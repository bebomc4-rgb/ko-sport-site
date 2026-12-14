# KO SPORT — متجر رياضي على Cloudflare Pages

صاحب المتجر بيحكي سوري؛ جاوبه باللهجة السورية وباختصار.

## التسليم (مهم لأي حساب جديد)
- اقرا `HANDOFF.md` كامل أول شي: فيه كلشي انعمل، الحسابات، المصاريف، والقواعد.
- قبل أي تعديل بالواجهة أو صفحة جديدة: اقرا `DESIGN.md` (الهوية البصرية، القوائم، وطريقة عمل صفحة).
- بعد كل تعديل (هون أو بريبو raddad): زيد سطر بـ «سجل التعديلات» بآخر `HANDOFF.md`، وصحّح أي معلومة تغيّرت فوق.

## البنية
- `src/` — كود الموقع الأصلي (عدّل هون بس):
  - `src/_worker.js` — الخادم (Cloudflare Pages advanced mode، ES module). كل `/api/*` هون. التخزين بـ KV (`env.STORE`)، والذكاء الاصطناعي `env.AI`.
  - `src/index.html` + `src/assets/store.js` + `src/assets/store.css` — المتجر (SPA بروابط `#/...`).
  - `src/admin.html` + `src/assets/admin.js` + `src/assets/admin.css` — لوحة التحكم.
  - `src/assets/fx.js` (المؤثرات والوضع الداكن)، `promo.js`، `pwa.js`، `games.js`، `imgstudio.js`، `themes.js`، `packs.js`.
  - `src/sw.js` — service worker (رقم النسخة `ko-vNN`).
- `build.mjs` — `node build.mjs` بيبني `dist/_worker.js` (كل الملفات مضمّنة جوّاه، لأن رفع ملفات كتير من لوحة Cloudflare بيفشل عند صاحب المتجر).
- `ko-catalog.js` — ربط مجيب الواتساب (K FAST AI) بـ `/api/catalog/search`.

## قواعد
- **في أكتر من حساب Claude عم يعدّل بنفس الوقت** (صاحب المتجر 14/12/2026). لحتى ما يصير خربطة:
  1. `git pull --rebase` قبل ما تبلّش أي تعديل، وكمان قبل الـ push مباشرة.
  2. رقم النسخة (`ko-vNN` و`?v=NN`) خدو **بعد آخر pull**: أكبر رقم موجود + 1. إذا الـ pull جاب رقم أكبر من رقمك، صحّح رقمك قبل الرفع.
  3. ارفع كل تعديل لحالو أول ما يخلص ويمرق فحصو. ما تجمّع شغل كتير مفتوح بلا رفع.
  4. إذا الـ rebase وقف بتعارض بـ `src/`: لا تختار نسختك بشكل أعمى. اقرا التعديلين وادمجهن، واعمل `node build.mjs` قبل الرفع.
  5. تعارض بـ `HANDOFF.md` (سطرين بآخر السجل): خلّي التنين.
- **بوت التداول انحذف نهائياً (10/12/2026)** من المتجر والمجيب والسيرفر بطلب صاحب المتجر؛ ما في سجل تداول ولا ملاحظات عنو بعد هلق (القديم بتاريخ git).
- **أي commit بيغيّر `HANDOFF.md` أو ملفات `.md` بس (بلا `src/`) لازم يكون فيه `[skip ci]` برسالتو.** كل push لـ master بيعمل نشر جديد للموقع على Cloudflare، وكل نشر بيبرّد الكاش وبيشغّل مزامنة كاملة (`predSync`) على أول زبون — 62 نشر بيوم واحد (8/12/2026) كانو عم يبطّئو الموقع عالزباين.
- مع كل إصدار: زيد رقم `ko-vNN` بـ `src/sw.js` و `?v=NN` بـ `src/index.html` و `src/admin.html`.
- بعد أي تعديل: `node build.mjs` لازم يمرق بلا أخطاء (`node --check`).
- الرفع: `npx wrangler pages deploy dist --project-name ko-sport` (بيطلب تسجيل دخول Cloudflare أول مرة)، أو اضغط `dist/_worker.js` بملف zip وارفعه من لوحة Cloudflare: Create deployment ← Save and Deploy.
- لا تكتب كلمة سر لوحة التحكم بالكود؛ `ADMIN_PASSWORD` لازم يكون Secret بإعدادات Cloudflare.
- النصوص يلي بتطلع للزبون: سوري مفهوم، ومن دون أغلاط إملائية.

## الفحص
- الموقع: https://ko-sport.pages.dev — لوحة التحكم: /admin.html
- روابط المجيب: /api/catalog ، /api/catalog/search?q=قفاز ، /catalog.txt ، /p/<id>
