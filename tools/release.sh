#!/bin/bash
# رفع إصدار للموقع بأمر واحد (لأي حساب):  bash tools/release.sh "رسالة commit بالإنكليزي" "سطر سجل التعديلات بالعربي"
# بيعمل لحالو: pull --rebase ← رقم النسخة = أكبر رقم موجود + 1 بكل الملفات ← فحص الكتابة ← build ← smoke ← سطر بآخر HANDOFF.md ← commit ← push
# إذا وقف بـ «❌» ما بيرفع شي. وبعد الرفع (دقيقتين): افتح https://ko-sport.online/sw.js وتأكد من الرقم الجديد.
set -eo pipefail
cd "$(dirname "$0")/.."
[ -n "$2" ] || { echo "الاستعمال: bash tools/release.sh \"message\" \"سطر السجل\""; exit 1; }
git checkout -q dist 2>/dev/null || true
git pull -q --rebase --autostash origin master
O=$(grep -oE 'ko-v[0-9]+' src/sw.js | head -1 | grep -oE '[0-9]+'); N=$((O+1))
sed -i "s/ko-v$O/ko-v$N/" src/sw.js; sed -i "s/?v=$O\"/?v=$N\"/g" src/index.html src/admin.html src/assets/store.js src/assets/branch.js src/assets/setup.js
# إذا إصدار قبل انرفع بلا هالأمر وضل رقمو قديم بشي ملف (صارت بـ v871: store.js ضل 870)، منصلّحو هون لحتى ما يضل الجهاز على ملف قديم
perl -pi -e "s/\?v=(\d{3,4})\"/(\$1 >= $((O-25)) && \$1 < $N) ? qq(?v=$N\") : \$&/ge" src/index.html src/admin.html src/assets/store.js src/assets/branch.js src/assets/setup.js
[ "$(cat src/index.html src/admin.html src/assets/store.js src/assets/branch.js src/assets/setup.js | grep -c "?v=$O\"")" = 0 ] || { echo "❌ رقم قديم ضل"; exit 1; }
for f in src/_worker.js src/sw.js src/assets/*.js; do node --check "$f"; done
node build.mjs | grep '✓'; T=$(mktemp); node smoke.mjs | tail -2 | tee "$T"; grep -q "كل الفحوص مرقت" "$T" || { echo "❌ ما مرق الفحص، ما انرفع شي"; exit 1; }
git checkout -q dist
node tools/map.mjs > /dev/null || echo "⚠️ خريطة الكود ما تحدّثت (tools/map.mjs)"
D=$(TZ=Asia/Damascus date +%Y-%m-%d); printf '%s\n' "- $D (v$N): $2" >> HANDOFF.md
git add -A src *.md smoke.mjs build.mjs critical.mjs embed-runtime.js tools flow-extension .github; git -c user.name="${GIT_NAME:-Claude}" -c user.email="${GIT_EMAIL:-noreply@anthropic.com}" commit -q -m "v$N: $1"
git push -q origin HEAD:master && echo "انرفع v$N $(git log --oneline -1)"
