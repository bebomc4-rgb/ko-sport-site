#!/bin/bash
# رفع إصدار للموقع بأمر واحد (لأي حساب). في نوعين (v912، صاحب المتجر 1/1/2027: «ما بدي الزباين تتأثر بأي رفع خاص فيني»):
#   bash tools/release.sh own "message" "سطر السجل بالعربي"   شي لصاحب المتجر بس (لصاقات، كاشير، فرز، قرارات، تمارين، لوحة التحكم): الزباين والتجار ما بيوصلهن ولا حرف
#   bash tools/release.sh all "message" "سطر السجل بالعربي"   شي بيشوفو الزبون أو التاجر: كل الأجهزة بتنزّلو من جديد. رفعة كل نص ساعة بالأكتر (الموقع خربان؟ URGENT=1)
# محتار؟ own: إذا كان واصل شي للزباين بيوقف لحالو وبيقول شو (tools/pub.mjs). الشرح: HANDOFF.md ← «رفعة خاصة»
# بيعمل لحالو: pull --rebase ← الرقم ← فحص الكتابة ← build ← حارس الزباين ← smoke ← سطر بآخر HANDOFF.md ← commit ← push. إذا وقف بـ «❌» ما بيرفع شي وبيرجّع الأرقام. DRY=1 بيجرّب كلشي بلا رفع
set -eo pipefail
cd "$(dirname "$0")/.."
M="$1"; if [ -z "$3" ] || { [ "$M" != own ] && [ "$M" != all ]; }; then echo "الاستعمال: bash tools/release.sh own|all \"message\" \"سطر السجل\"
  own = لصاحب المتجر بس (الزباين ما بيتأثّرو)
  all = شي بيشوفو الزبون أو التاجر"; exit 1; fi
VF="src/index.html src/admin.html src/assets/store.js src/assets/branch.js src/assets/setup.js"; DONE=0; N=""
back() { [ "$DONE" = 1 ] && return 0; if [ -n "$N" ]; then sed -i "s/ko-v$N/ko-v$O/" src/sw.js; sed -i "s/?v=$N\"/?v=$O\"/g" $VF; fi; rm -rf pub; git checkout -q -- dist pub tools/pub.json 2>/dev/null || true; echo "— ما انرفع شي"; }
git checkout -q dist 2>/dev/null || true
git pull -q --rebase --autostash origin master
O=$(grep -oE 'ko-v[0-9]+' src/sw.js | head -1 | grep -oE '[0-9]+'); PV=$(node -p "try{JSON.parse(require('fs').readFileSync('tools/pub.json','utf8')).v}catch{0}")
if [ "$M" = own ]; then
  [ "$PV" = "$O" ] || { echo "❌ آخر رفعة للكل (v$O) ما انحفظت نسختها (pub/ لسا v$PV)، فما منقدر نضمن الزباين. اعمل رفعة all أول"; exit 1; }
  trap back EXIT; V=$(node tools/pub.mjs bump); T="v$V own: $2"; L="(v$V، خاصة)"
else
  # (1/1/2027) كل رفعة للكل بتنزّل حوالي 560 كيلو على جهاز صاحب المتجر و230 عند الزبون. 7 رفعات بساعة ونص = «ليش الموقع بطيء؟». رفعة وحدة كل نص ساعة بالأكتر
  AGO=$(( ($(date +%s) - $(git log -1 --format=%ct --grep='^v[0-9][0-9]*:' origin/master)) / 60 ))
  [ "$AGO" -ge 30 ] || [ -n "$URGENT" ] || { echo "❌ آخر رفعة للكل من $AGO دقيقة. اجمع التعديلات وجرّبها محلياً، وارفعهن سوا بعد $((30-AGO)) دقيقة. الموقع خربان؟ URGENT=1 bash tools/release.sh …"; exit 1; }
  trap back EXIT; N=$((O+1)); sed -i "s/ko-v$O/ko-v$N/" src/sw.js; sed -i "s/?v=$O\"/?v=$N\"/g" $VF
  # إذا إصدار قبل انرفع بلا هالأمر وضل رقمو قديم بشي ملف (صارت بـ v871: store.js ضل 870)، منصلّحو هون لحتى ما يضل الجهاز على ملف قديم
  perl -pi -e "s/\?v=(\d{3,4})\"/(\$1 >= $((O-25)) && \$1 < $N) ? qq(?v=$N\") : \$&/ge" $VF
  [ "$(cat $VF | grep -c "?v=$O\"")" = 0 ] || { echo "❌ رقم قديم ضل"; exit 1; }
  V=$N; T="v$N: $2"; L="(v$N)"
fi
for f in src/_worker.js src/sw.js src/assets/*.js; do node --check "$f"; done
if [ "$M" = all ]; then KO_SAVE=1 node build.mjs > /dev/null; fi # بيحفظ نسخة الزباين الجديدة بـ pub/
KO_PUB=1 node build.mjs | grep '✓\|ℹ️' # متل Cloudflare بالزبط
if [ "$M" = all ]; then node tools/pub.mjs save; fi
node tools/pub.mjs check
S=$(mktemp); node smoke.mjs | tail -2 | tee "$S"; grep -q "كل الفحوص مرقت" "$S" || { echo "❌ ما مرق الفحص"; exit 1; }
[ -z "$DRY" ] || { echo "✓ تجربة بس (DRY)، كلشي مرق: $T"; exit 0; }
git checkout -q dist
node tools/map.mjs > /dev/null || echo "⚠️ خريطة الكود ما تحدّثت (tools/map.mjs)"
D=$(TZ=Asia/Damascus date +%Y-%m-%d); printf '%s\n' "- $D $L: $3" >> HANDOFF.md
git add -A src pub *.md smoke.mjs build.mjs critical.mjs embed-runtime.js tools flow-extension .github; git -c user.name="${GIT_NAME:-Claude}" -c user.email="${GIT_EMAIL:-noreply@anthropic.com}" commit -q -m "$T"; DONE=1
git push -q origin HEAD:master && echo "انرفع $V $(git log --oneline -1)
بعد دقيقتين افتح https://ko-sport.online/own.json: لازم p = ${V%%.*}، و$([ "$M" = own ] && echo "n = ${V##*.}" || echo "n = 0")، وz = 1 (z = 0 يعني Cloudflare ما أخد ملفات pub/). و/sw.js لازم يكون ko-v${V%%.*}"
