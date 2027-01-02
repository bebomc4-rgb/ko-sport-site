# خريطة الموقع: الكود والواجهات

> صاحب المتجر (27/12/2026): «افهم كود الموقع والواجهات، مشان لما قلك تعدّل أي شي تفهم صح وما تضل ساعات عم تضيف أو تصحّح».
> **هاد أول ملف بتفتحو قبل أي تعديل.** الجزء الأول مكتوب باليد، والتاني بيطلع لحالو من الكود مع كل رفع (`tools/map.mjs`).

## 1) الشغل بسرعة (لأي حساب Claude)

1. **لاقي المكان:** جدول «شو بدو ← وين» تحت، أو `node tools/where.mjs "الكلمة يلي عالشاشة"` (بيعطيك الملف والسطر والدالة).
2. **اقرا الدالة لحالها** ومين بيناديها (`grep` على اسمها). الملف كلو ما إلك فيه شي.
3. **عدّل.** شكل جديد: [DESIGN.md](DESIGN.md). شي لصاحب المتجر بس: القفل بمكانين، `ownReq` بالسيرفر و`route()` بـ store.js. وأداة أو ملاحظة إلو جوّا صفحة بيقدر يفتحها من الرئيسية كمان: `ownT()` مو `koOwn()` (شوف رقم 3).
4. **افحص على قد التعديل** (الجدول تحت)، مو أكتر. صاحب المتجر عم يستنّى.
5. **ارفع:** شي لصاحب المتجر بس ← `bash tools/release.sh own "English message" "سطر السجل بالعربي"` (الزباين ما بيتأثّرو). شي للزباين أو التجار ← `all` بدل `own`. وبعد دقيقتين تأكّد من `/own.json` ومن الصفحة نفسها.
6. شغلة كبيرة: ارفع أول نسخة شغّالة وقلّو، وكمّل بعدها. ما تخلّيه يستنّى ساعة بلا ما يشوف شي.

| التعديل | الفحص | الهدف |
|---|---|---|
| كلمة، لون، مسافة، زر بصفحة وحدة | `node build.mjs && node smoke.mjs`، ونظرة عالصفحة | 5 دقايق |
| صفحة أو ميزة لصاحب المتجر بس | فوق + تجربتها بـ `tools/<اسمها>/test.mjs` + زائر وزبون وتاجر وموظف ما بيفتحوها | 20 دقيقة |
| شي مشترك: السلة، الدفع، الأسعار، الدخول، حفظ المنتجات، `route()`، `sw.js`، `lite.mjs`، `build.mjs` | كل يلي فوق + كل التجارب + جولة بالمتصفح على كل الصفحات | على قد ما بدها |

## 2) كيف ماشي الموقع

- **السيرفر** ملف واحد: `src/_worker.js` (Cloudflare Pages). كل `/api/*` فيه، والتخزين KV (`env.STORE`).
- **المتجر** صفحة وحدة: `src/index.html` + `src/assets/store.js` + `store.css`. `route()` بيشوف الرابط وبينادي دالة الصفحة، والدالة بتكتب جوّا `app`.
- **نسختين من store.js:** خفيفة للزباين، وكاملة لصاحب المتجر والتجار والموظفين (`tools/lite.mjs`). دالة جديدة لصاحب المتجر: ضيفها بـ `STUB`.
- **صفحة تقيلة = ملف لحالو** بينجاب بس لما تنفتح: `goods.js`، `gshow.js`، `decide.js`، `branch.js`، `exlib.js`. شكلها: `window.KOxxx = { open(H, app) }`، و`H` فيه الأدوات (`esc, imgW, toast, acct, openSheet, openViewer, catLabel`). رقم `?v=` تبعها بـ store.js لازم يكون رقم النسخة الحالية، لحتى `release.sh` يزيدو.
- **الكاشير** صفحة لحالها وسريعة: `cash.html` + `cash.js` + `branch.js`.
- **`sw.js`** بيخلّي الموقع يفتح فوراً من الجهاز. **`heartbeat`** بالسيرفر: المجيب بيدقّو كل دقيقتين، ومنو بتمشي كل الشغلات التلقائية (`predTick`، `bkTick`، `stockRun`، `dcdTick`…).
- **لوحة التحكم:** `admin.html` + `admin.js`. الإعدادات كلها بمفتاح `settings`.

## 3) شو بيشوف كل واحد

| مين | كيف منعرفو | شو بيشوف |
|---|---|---|
| زائر | بلا حساب | المتجر بلا أسعار («سجّل لتشوف السعر») |
| زبون | `acct()` | الأسعار، السلة، الطلب، حسابي |
| تاجر | رقمو بـ `wholesale:phones` (`wsVis()`) | فوق + قسم الجملة بأسعارو |
| موظف فرع | `brcfg:staff` (`brOk()`) | فوق + الكاشير |
| موظف اللوحة | كلمة سر + صلاحيات (`isAdmin`) | لوحة التحكم، تبويبات محدّدة |
| صاحب المتجر من «حسابي» | `PRED_TESTERS` (`koOwn()` / `ownReq`) | كلشي + بطاقاتو بحسابي: الفرز، بدها نظرتك، المبيعات، التوقعات، التمارين |
| صاحب المتجر من الرئيسية (v877) | `ownT()` = لأ (`VM = "c"`) | متل الزبون: الجملة متل ما بيشوفها التاجر بالحرف (`/api/wholesale?as=t`)، والتمارين والبرامج والتصنيف بلا أدواتو |

## 4) «شو بدو» ← وين

**دفتر المصاريف (لصاحب المتجر بس):** واتساب من رقمو للبوت ← `raddad/src/ko-money.js` ← `/api/bot/money` ← `mnSay` (الفهم `mnParse`، الخانات `MN_C` و`mnCat`، السعر `mnRate`). الصفحة `#/decide/money` ← `money.js`. الفحص: `node tools/money-test.mjs`.

**المتجر (`src/assets/store.js`)**

| شو بدو | وين |
|---|---|
| الهيدر، القائمة الجانبية، الفوتر | `chrome` |
| الشريط السفلي (الرئيسية، حسابي، متجر، السلة، المزيد) | `renderBnav`، وأزرارو من اللوحة: المظهر |
| زر الوضع الداكن، سهم «لفوق» | `src/assets/fx.js` |
| زر $ / ل.س | `renderCurSw`، `toggleCur`. السعر من `/api/rate` ← `fxGet` (sp-today) |
| الصفحة الرئيسية وترتيب أقسامها | `home`، والترتيب من اللوحة |
| البانر | `slideHtml` (الشريحة)، `startSlider` (الحركة) |
| «توقّع واربح»، «آخر الدراسات»، «قسم التمارين» (قريباً) | `stLux` |
| الصفوف المتحركة (الأكثر مبيعاً…) | `startCars`، `carStart` |
| بطاقة المنتج | `card` (وعالسيرفر `ssrCard`) |
| صفحة قسم، تصفية، ترتيب | `listing`، `facetsOf` |
| صفحة المنتج | `product`. تكبير الصورة `openViewer`، التعليقات `fbComments`، التقييم `writeReview` |
| البحث | `liveSearch` (وهوي عم يكتب)، `search` (الصفحة)، `findProducts` (المنطق) |
| السعر مخفي للزائر | `needPr`، `prStrip`، وبالسيرفر `priceOk` |
| الخصم 5% وكودات الخصم | `autoDiscount`، `calcDiscount`، وبالسيرفر `calcDiscount`، `couponCheck` |
| صف منتجات عادي (`.row`: السلة الفاضية «آخر شي شفتو»، «مو موجودة»): السهمين والسحب بالماوس | `rowNav`، `rowTo` |
| السلة | `cartView`، `cartLines`، `addToCart` |
| إتمام الطلب، التوصيل، موقعي الحالي | `checkout`، `locCard`، أجرة يلا غو `ygShow` ← `ygQuote` |
| «تم إرسال طلبك» | `done` |
| الدخول والتسجيل بالواتساب | `authView`، `gateView`، وبالسيرفر `waLogin`، `acctApi` |
| تأكيد الاسم / الهوية | `idCard`، `idWait`، وبالسيرفر `idReviewPage`، `susNotify` |
| حسابي وبطاقاتو | `account`، طلباتو `myOrdersHtml`، طلب واحد `myOrder` |
| شباك من تحت (سحب) | `openSheet` · رسالة صغيرة `toast` · «متأكد؟» `askConfirm` |
| تنزيل التطبيق | `appBanner`، `iosInstall`، `src/assets/pwa.js` |

**صاحب المتجر بس**

| شو بدو | وين |
|---|---|
| فرز البضاعة (مورّدين وأقسام) | `goods.js` ← `goodsApi` |
| عرض قسم من الجملة للزباين بمربح | `gshow.js` ← `goodsShow` |
| التوقعات والتمارين والدراسات **بالرئيسية** (النهائي بس) | الأماكن بـ `studioHome` (store.js)، المحتوى `kohome.js` ← `homeOwn` (`/api/home/own`). كل قسم لوحة لحالو (v880): الألوان `--kb` والأيقونة وسطر الشرح (`HD`) بـ `kohome.js`. الفحص: `node tools/home/test.mjs` |
| التغذية: وجبات اليوم، إضافة وتعديل الأصناف (حبة أو غرام) | `nutri` بـ `gym.js`، شباك الوجبة `mealSheet`، الشكل `.kn-*` (store.css) |
| أكلات التغذية وسعراتها، الكوكتيلات، الوجبات الجاهزة | `foods.js` (كل سطر صنف، والقديمة `FOODS` بـ `gym.js`). الفحص: `node tools/nutri/foods.mjs` |
| صور الأكل | `src/assets/food/<المفتاح>.webp` (192×192) ومصدرها `foods-src.json`. يلي بلا صورة مكتوب بـ `ai:` بـ `foods.js` وبينرسم مرة وحدة (`nutriPic`، `/api/nutri/pic`). الفحص: `node tools/nutri/test.mjs` |
| أقسام الرئيسية بالنهائي: كل 3 بينقلبو سوا، والسهم المتحرّك تحتهن | `stFlip` (store.js)، الشكل `.st-fc` و`.st-arr` (store.css) |
| «بدها نظرتك»، أسعار بالليرة، أسئلتنا إلو | `decide.js` ← `decideApi`، القواعد `dcdScan`، الواتساب `dcdTick` |
| كاشير الفروع، باركود، لصاقات، مخزون | `branch.js` (الشاشة)، `branchApi` وكل `br…` (السيرفر). اللصاقات: [PRINTING.md](PRINTING.md) |
| «تصميم اللصاقة»: وين كل كلمة وقديش حجمها (v906)، والتصاميم الجاهزة (v912.2) | `lbledit.js` (الشاشة)، `design`، `lyH`، `lyDef`، و`TX`، `lyT`، `lyS`، `szOf` بـ `branch.js`، والسيرفر `lyOk`، `lyOf`. البطاقة `lblTile` (store.js) |
| الطباعة لحالها وتركيب الطابعة على كمبيوتر | `pjAdd`، `stTake`، `pstGet` (السيرفر)، `station` و`ajGo` بـ `branch.js`، `setup.js` + `print-setup.txt` (وفيه «الباب» `KoDoor`: الطباعة المباشرة بلا كروم)، والبطاقة `prnSetH` و`lblTile` بـ `store.js` |
| مبيعات الفرعين والربح | `branchApi` ← `report`، الكلفة `brCostGet`، `brAvg` |
| شكل المتجر على جهازو (ثيمات) | `kth…` |
| «تصنيفك على سوريا» (مع علم سوريا الجديد `SY_FLAG`) البسيط فوق بحسابي (الترتيب، المستوى، النقاط)، والدائرة ← تغيير الصورة | `accAv`، `accRkH`، `accRank` (store.js)، الشكل `.ark`. صفحة الصورة `mePage`، والتصنيف الكامل `rankPage` |
| الأسماء يلي بتطلع بالتوقعات والتعليقات والتقييمات: الأول والأخير بس | `pubName` (السيرفر)، `nm2` (store.js) |
| الجملة ما بتوقف وقت الرفع: نسخة محفوظة بجهاز التاجر، والجديد بيتبدّل لحالو | `wsFetch`، `wsNet`، `wsFresh`، `wsAgain` (store.js)، مخزن `ko-ws`. السيرفر: `wsRead`، `wsAllowed` (503 «لحظة» بدل قائمة فاضية). ملفات الكود: `prevOf`، `shellOld` (sw.js)، أول `lite.mjs`. الفحص: `node tools/wsafe/test.mjs` |
| منتج جملة ما ظهر: ليش؟ (`#/wholesale/~wait`)، والجاهز من الواتساب بينزل لحالو | `wsWt` (store.js) = `wsWait` (السيرفر)، `wsPublish`، `wsAudit` (كل ربع ساعة، ورسالة الواتساب)، `wsLost` |
| صور الواتساب يلي انحسبت مكررة (بصفحة «لسا ما ظهرت»)، و«مو مكررة، ضيفها» | `wsRej` (store.js). السيرفر: `bot-add`، `wsCmp` (نفس رقم الموديل ← مقارنة صور)، `wsWhichSame`، `wsRejAdd`، والأفعال `rejs`/`rejadd`/`rejno`. المخزن `wholesale:rej`. الفحص: `node tools/wsrej/test.mjs` |
| أرقام موديلات KO بالجملة (KO-2001 وطالع): التاجر بيشوف رقم KO بس، وصاحب المتجر من حسابو رقم KO والأساسي سوا، والبحث بأي واحد فيهن | السيرفر: `komGet`، `komTick` (مع النبض)، `komOrig`، `komClean`، `wsForTrader`. store.js: `wsKo`، `wsOg`، `wsMdH`، `wsMds`. الكاشير: `omH`، `omX`، `tOm` (branch.js). المخزن `wholesale:kom`. الفحص: `node tools/kom/test.mjs` |
| خصومات الجملة: الخصم العام (قيمة الطلبية)، التاجر الدائم، حماية الربح، وأقل طلبية جملة (225$). فوق الصفحة: `wsPerksH` | `wsOffers` (الأرقام الأساسية `WS_OFF1`)، `wsDiscW`، `wsCaps` (السيرفر)، `wsDiscOf`، `wsOrdH`، `wsNeed`، `wsMinH` (store.js). الأرقام من شباك «عروض الجملة». الفحص: `node tools/wsdisc/test.mjs` |
| زر الإعجاب (بصفحة المنتج بس، تحت الصورة) والعدد | `lkH`، `lkGo`، `lkSend` (store.js)، الشكل `.lk`. السيرفر: `likePost` (`/api/like`)، والجمع `likeTick`. الفحص: `node tools/like/test.mjs` |
| الشريط تحت بالنهائي: بلا سلة، والعملة والليلي ظاهرين | `renderBnav` (`kf`) |
| من الرئيسية متل الزبون، ومن «حسابي» متل ما هو | `vmSync` و`ownT` (store.js). كل صفحة بتتذكّر من وين انفتحت (`history.state.vm`)، والرابط المباشر = متل ما هو. زر «النهائي ⇄» وزر التعديل بيضلّو لأنو طلبهن بإيدو |
| تعديل سريع من صفحة المنتج | `ownEdit`، `ownStSheet` |

**الجملة:** `wholesalePage` (القائمة)، `wsCard` (البطاقة)، `wsProduct` (الصفحة)، وبالسيرفر `wholesaleApi`. السعر المحفوظ = سعر صاحب المتجر، و`wsMarkP` بيزيد عليه نسبة التاجر. صندوق الواتساب = `inbox`، المحذوف `wsTrash`، قراءة الصور `wsReadPhoto`.

**باقي السيرفر (`src/_worker.js`)**

| شو بدو | وين |
|---|---|
| الطلب وحفظو | `ordersPost`، رسالتو `orderText`، صورتو `orderShot` |
| واتساب لصاحب المتجر | `ownerNotify`، `botSign(env, "notify", …)` |
| «خبّرني لما يرجع» | `stockKick`، `stockRun`، `stockMsg` |
| إشعارات الموبايل | `pushApi`، `pushOne` |
| حظر رقم أو IP | `bansApi`، `banGate` |
| التوقعات والمباريات | `predSync` (المزامنة)، `predApi`، فلترة `predNo`، الأسماء بالعربي `src/teams-ar.txt` |
| التمارين والبرامج | `exlibApi`، `exlibAll`، والصفحة `exlib.js` و`exl…` بـ store.js |
| آخر الدراسات | `studiesApi`، `studiesTick` |
| بحث المجيب بالمنتجات | `catalogSearch`، `catalogApi` |
| الصور وتصغيرها | `imageGet`، `imagesGet` (`/imgs/540q80/…`)، التجهيز `imgWarmList` |
| النسخ الاحتياطية | `bkTick`، `backupsApi`، `snapshot` |
| عنوان الصفحة بغوغل | `pageSeo`، `seoData` |

## 5) كلمات صاحب المتجر

- **مفرق** = المتجر العادي للزباين. **جملة** = قسم التجار. **التنين** = المنتج بالقائمتين.
- **بضاعة / فرز** = صفحة `#/goods`. أسماء الأقسام والمورّدين خاصة: ممنوع تنكتب بالكود أو الملفات.
- **الكاشير / الفرع** = `/ar/branch`، فرعين: قدسيا (`q`) والمرجة (`m`).
- **المجيب / البوت** = ريبو raddad، مو هون. هون بس الروابط يلي بيستعملها.
- **اللوحة** = `/admin.html`. **حسابي** = صفحة الحساب بالمتجر، وفيها بطاقاتو الخاصة.
- **«ارفعها لحسابي»** = لصاحب المتجر بس، ما بتبيّن لحدا.
- **«لما قلك»** = جهّزها وخلّيها واقفة، وبتنفّذ بس يقول.

## 6) أشياء بتغلّط

- **التخزين (KV):** كتابة وحدة بالثانية لنفس المفتاح (`dcdSave` بتعيد لحالها)، والقراءة ممكن تكون قديمة لحد دقيقة. كذا حدا بيكتبو سوا: مفتاح لكل واحد، مو ملف مشترك.
- **حفظ المنتجات:** المفرق `saveProducts`، الجملة منتج منتج `brWsEdit` أو `dcdWs`. منتج جملة جديد: `wsAddMark` كمان (بيرجّعو إذا انمحى). حذف من الجملة: دايماً `wsTombSet` أو `dcdDrop`، وإلا بيرجع لحالو. ممنوع تكتب قائمة قديمة فوق الجديدة.
- **حقل جديد بالمنتج** ما بيطلع للزباين إلا إذا انضاف لـ `PUBLIC_FIELDS`. السعر للمسجّلين بس.
- **رابط `#/…`** بيصير `/ar/…` لحالو. صفحة جديدة: `route()` + `R_KNOWN` + `PAGES` بـ sw.js + `pageSeo` (التفاصيل بـ DESIGN.md، رقم 7).
- **المظهر من اللوحة:** إذا اللون أو الترتيب ما تغيّر بعد تعديل الكود، فهوي جاي من الإعدادات (`settings.design`).
- **نص بيطلع بمكانين:** كتير صفحات إلها نسخة من السيرفر (`ssr…`) ونسخة من store.js. عدّل التنين.
- أغلاط صارت من قبل: `HANDOFF.md` رقم 6.

<!-- تلقائي: من هون -->

من الكود يوم ko-v912. الأرقام = رقم السطر. إذا الكود تغيّر من بعدها، دوّر على اسم الدالة.

### صفحات المتجر (`src/assets/store.js`، دالة `route()`)

| الرابط | الدالة | السطر |
|---|---|---|
| `/ar` (الرئيسية) | `home` | 1151 |
| `/ar/browse` | `browse` | 6975 |
| `/ar/all` | `listing` | 1959 |
| `/ar/g` | `listing` | 1959 |
| `/ar/grp` | `grpPage` | 1293 |
| `/ar/p` | `product` | 2096 |
| `/ar/cart` | `cartView` | 5404 |
| `/ar/checkout` | `checkout` | 5640 |
| `/ar/done` | `done` | 981 |
| `/ar/search` | `search` | 6441 |
| `/ar/account` | `myOrder` `account` | 5337 · 5244 |
| `/ar/page` | `page` | 2406 |
| `/ar/games` | `gamesPage` | 6963 |
| `/ar/me` | `mePage` | 4214 |
| `/ar/rank` | `rankPage` | 5172 |
| `/ar/u` | `userPage` | 4227 |
| `/ar/predict` | `predictPage` | 2871 |
| `/ar/build` | `buildPage` | 2884 |
| `/ar/branch` | `branchPage` | 6914 |
| `/ar/goods` | `showPage` `goodsPage` | 6933 · 6926 |
| `/ar/decide` | `moneyPage` `decidePage` | 6947 · 6940 |
| `/ar/exlib` | `exlibPage` | 3386 |
| `/ar/o` | `orderPage` | 6278 |
| `/ar/idcard` | `home` `idWait` `idCard` | 1151 · 6789 · 6821 |

### لوحة التحكم (`src/admin.html` الشكل، `src/assets/admin.js` الكود)

| التبويب | الاسم | شكلو بـ admin.html | دوالو بـ admin.js |
|---|---|---|---|
| `dash` | الرئيسية | 80 | `renderDash` 173 |
| `orders` | الطلبات | 94 | `renderOrders` 1808 |
| `products` | المنتجات | 120 | `loadProducts` 1892 |
| `wholesale` | الجملة | 106 | `wsLoad` 270 |
| `collections` | المجموعات | 146 | `openSettings` 3044 |
| `customers` | العملاء | 173 | `loadCustomers` 503 |
| `bot` | المجيب K FAST | 905 | `kbotLoad` 3787 |
| `discounts` | الخصومات | 782 | `loadUsed` 926 |
| `appearance` | المظهر | 242 | `showAp` 146 · `apMobile` 117 · `apClose` 124 |
| `themes` | قوالب التصميم | 221 | `openSettings` 3044 |
| `pages` | الصفحات | 788 | `openSettings` 3044 |
| `promos` | الإعلانات الترويجية | 690 | `openSettings` 3044 |
| `push` | الإشعارات | 625 | `loadPush` 1666 |
| `reviews` | التقييمات | 211 | `loadReviews` 1745 |
| `carts` | السلّات المتروكة | 697 | `loadCarts` 983 · `loadLive` 1009 · `loadFunnel` 1027 |
| `subs` | الاشتراكات | 776 | `loadSubs` 1051 |
| `pred` | التوقعات | 710 | `max` 681 |
| `exlib` | التمارين | 714 | `loadExlib` 1078 · `progStat` 1265 · `refreshExlTranslation` 1197 |
| `reports` | التقارير | 917 | `renderReports` 673 |
| `general` | الإعدادات العامة | 794 | `loadStatus` 1412 |
| `delivery` | الشحن | 183 | `openSettings` 3044 |
| `payments` | الدفع | 200 | `openSettings` 3044 |
| `tax` | الضريبة | 841 | `openSettings` 3044 |
| `domain` | النطاق | 868 | `renderDomain` 1484 |
| `legal` | الصفحات القانونية | 885 | `renderLegal` 1436 |
| `apps` | التطبيقات | 890 | `loadStatus` 1412 · `renderBotLinks` 3798 |
| `images` | نقل الصور من Wuilt | 929 | `loadProducts` 1892 · `migStatus` 2326 |
| `staff` | الموظفون وربط المتجر | 851 | `loadStaff` 1380 · `loadStatus` 1412 |
| `dev` | أدوات المطورين | 858 | `openSettings` 3044 |

### روابط السيرفر (`src/_worker.js`، الراوتر بآخر الملف)

| الرابط | الدالة | سطرها |
|---|---|---|
| `/api/` | `resolveRole` | 42 |
| `/api/accounts` | `accountsList` | 2992 |
| `/api/accounts/idreq` | `acctIdReq` | 2981 |
| `/api/acct` | `banAlert` | 10382 |
| `/api/acct/logout` | `newKey` | 61 |
| `/api/admin/backup-download` | `backupsApi` | 7479 |
| `/api/admin/backups` | `backupsApi` | 7479 |
| `/api/admin/backups/daily` | `backupsApi` | 7479 |
| `/api/admin/backups/restore` | `backupsApi` | 7479 |
| `/api/admin/backups/restore-day` | `backupsApi` | 7479 |
| `/api/admin/products` | `getProducts` | 66 |
| `/api/admin/settings` | `getSettings` | 251 |
| `/api/ai/describe` | `aiDescribe` | 5565 |
| `/api/ai/image-edit` | `aiImageEdit` | 7005 |
| `/api/ai/spell` | `aiSpell` | 5623 |
| `/api/bans` | `bansApi` | 10376 |
| `/api/bot/job` | `botJob` | 1613 |
| `/api/bot/money` | `mnBot` | 6627 |
| `/api/bot/order` | `botOrder` | 638 |
| `/api/branch/` | `branchApi` | 3986 |
| `/api/cartlive` | `cartLiveSave` | 1322 |
| `/api/carts` | `cartSave` | 1308 |
| `/api/carts/` | `cartDelete` | 1354 |
| `/api/catalog` | `catalogApi` | 7136 |
| `/api/catalog.txt` | `catalogApi` | 7136 |
| `/api/catalog/search` | `catalogApi` | 7136 |
| `/api/coupon` | `couponCheck` | 1286 |
| `/api/customers` | `customersApi` | 3505 |
| `/api/customers/` | `customersApi` | 3505 |
| `/api/decide/` | `decideApi` | 4536 |
| `/api/diag` | `ownReq` | 957 |
| `/api/diag/purge` | `ownReq` | 957 |
| `/api/discounts/used` | `discountsUsed` | 1302 |
| `/api/exlib/` | `exlibApi` | 9674 |
| `/api/fn` | `fnApi` | 2676 |
| `/api/funnel` | `funnelApi` | 2689 |
| `/api/gallery/copy` | `galleryCopy` | 5805 |
| `/api/gallery/scan` | `galleryScan` | 5784 |
| `/api/goods/` | `goodsApi` | 4287 |
| `/api/hit` | `hitApi` | 2713 |
| `/api/hits` | `hitsApi` | 2724 |
| `/api/home/own` | `homeOwn` | 9614 |
| `/api/images` | `imageUpload` | 5483 |
| `/api/images/fetch` | `imageFetch` | 5940 |
| `/api/like` | `likePost` | 1108 |
| `/api/media` | `mediaUpload` | 5500 |
| `/api/money/` | `moneyApi` | 6633 |
| `/api/names` | `namesApi` | 8025 |
| `/api/nutri` | `acctFromReq` | 1439 |
| `/api/nutri/pic` | `acctFromReq` | 1439 |
| `/api/order-items` | `orderItemsGet` | 6942 |
| `/api/order-thumb` | `orderThumb` | 6991 |
| `/api/pred` | `predApi` | 2485 |
| `/api/pred-pics` | `ownReq` | 957 |
| `/api/pred/` | `predApi` | 2485 |
| `/api/pred/pass` | `hmac` | 1426 |
| `/api/product-info` | `productInfo` | 536 |
| `/api/products` | `productsGet` | 507 |
| `/api/push/` | `pushApi` | 6414 |
| `/api/rate` | `fxApi` | 6685 |
| `/api/reviews` | `reviewsPost` | 1198 |
| `/api/social/` | `socialApi` | 1032 |
| `/api/staff` | `staffApi` | 3532 |
| `/api/staff/` | `staffApi` | 3532 |
| `/api/status` | `statusApi` | 3556 |
| `/api/studies` | `ownReq` | 957 |
| `/api/studies/ext-img` | `studiesExtApi` | 9624 |
| `/api/studies/ext-next` | `studiesExtApi` | 9624 |
| `/api/studies/logo` | `ownReq` | 957 |
| `/api/studies/tick` | `ownReq` | 957 |
| `/api/subs` | `subsApi` | 2734 |
| `/api/telegram-test` | `telegramTest` | 3565 |
| `/api/track` | `orderTrack` | 1272 |
| `/api/wholesale` | `wholesaleApi` | 4841 |
| `/api/wholesale/bot-add` | `wholesaleApi` | 4841 |
| `/api/wholesale/claim` | `wholesaleApi` | 4841 |
| `/api/wholesale/extkey` | `wholesaleApi` | 4841 |
| `/api/wholesale/extlog` | `wholesaleApi` | 4841 |
| `/api/wholesale/extract` | `wholesaleApi` | 4841 |
| `/api/wholesale/notify` | `wholesaleApi` | 4841 |
| `/api/wholesale/origs` | `wholesaleApi` | 4841 |
| `/api/wholesale/own` | `wholesaleApi` | 4841 |
| `/api/wholesale/queue` | `wholesaleApi` | 4841 |
| `/api/wholesale/set-ed` | `wholesaleApi` | 4841 |
| `/api/wholesale/shot` | `wholesaleApi` | 4841 |
| `/api/wholesale/stats` | `wholesaleApi` | 4841 |
| `/api/wholesale/trash` | `wholesaleApi` | 4841 |
| `/api/wholesale/work` | `wholesaleApi` | 4841 |
| `/api/wuilt/collections` | `wuiltCollections` | 5696 |
| `/api/wuilt/products` | `wuiltProducts` | 5659 |
| `/api/yg` | `ygApi` | 6914 |
| `/id/` | `idReviewPage` | 2835 |
| `/img/` | `imageGet` | 5859 |
| `/imgs/` | `imagesGet` | 5876 |
| `/map` | `getSettings` | 251 |
| `/media/` | `mediaGet` | 5512 |
| `/p/` | `productByAlias` | 7529 |
| `/pimg` | `predImg` | 2648 |
| `/predict` | `pmOk` | 6486 |
| `/products.json` | `catalogApi` | 7136 |
| `/review` | `getSettings` | 251 |

### أقسام `src/_worker.js`

- 490: /api/products
- 569: discounts: automatic ones and coupon codes (same maths in the shop)
- 599: /api/orders
- 939: simple per-visitor limits (edge cache counters)
- 975: (صاحب المتجر 25/12/2026، رقم 28) التعليق يلي فيه إهانة أو رقم أو رابط بيستنّى موافقتو، والباقي بيطلع فوراً. رأي سلبي بل…
- 992: البروفايل والنقاط والتصنيف على سوريا والتعليقات (صاحب المتجر 18 تشرين التاني 2026)
- 1105: (v882) إعجابات المنتجات (صاحب المتجر 28/12/2026: «حط زر إعجاب للمنتجات»)
- 1129: product reviews: customers write, the owner approves in the dashboard
- 1271: order tracking for customers: order number + the phone used
- 1285: coupon check from the checkout page
- 1307: abandoned carts: saved when a visitor types a phone at checkout but doesn't finish
- 1360: customers: notes, tags, blocking, manual adds and imports (orders give the rest)
- 1361: customer accounts (needed to place an order)
- 1541: «خبّرني لما يرجع» (صاحب المتجر 6/12/2026، v551)
- 1598: منتجات من الواتساب (صاحب المتجر، 10 تشرين التاني 2026)
- 1758: الاشتراكات (صاحب المتجر، 9 تشرين التاني 2026): قائمة بلوحة التحكم + تذكير عالواتساب قبل التجديد بـ 3 أيام
- 1820: التوقعات (تجريبي، صاحب المتجر 16 تشرين التاني 2026)
- 1908: أسماء الفرق والمنتخبات والبلدان بالعربي (صاحب المتجر 25/12/2026، رقم 23)
- 1985: جوايز التوقعات (صاحب المتجر، 16 تشرين التاني 2026: ربحو بالقطعة 40% وتحت)
- 2295: ألعاب إلكترونية: PandaScore (CS2، VALORANT، EA FC). الخطة المجانية: المواعيد والنتايج ولوغوهات الفرق
- 2670: (16/12/2026) وين عم يوقف الزبون — صاحب المتجر: «ضيف العدّاد المجاني»
- 2702: views: how many times customers opened each product / section (صاحب المتجر، 16 تشرين التاني 2026)
- 2781: طلباتي: قائمة طلبات الزبون محفوظة بحسابو (acctord:<phone> = مفاتيح الطلبات، الأحدث أول)
- 3004: التسجيل والدخول بالواتساب (مساعدات لـ acctApi)
- 3531: staff accounts (owner only)
- 3614: /api/images
- 3616: مبيعات الفرعين + كاشير الباركود (24/12/2026، v827)
- 3725: الباركودات من الكاشير (v833، صاحب المتجر 24/12/2026): منتج بلا باركود، بضاعة وصلت (لون وقياس وعدد)، ومنتج جديد من صورة
- 3755: الكلفة ومتوسطها (v840، صاحب المتجر 24/12/2026: «إذا ضفت كمية جديدة وحصّلتها بسعر أقل، اجمع كل الكمية وقسّمها على عدد ال…
- 3901: الخط المفتوح (v900)
- 3941: كمبيوتر الطباعة (v892، صاحب المتجر 29/12/2026: «بدي بس افتح الموقع عالكمبيوتر التاني، وينعمل كلشي كلشي لحالو»)
- 3972: أخبار الفرعين لصاحب المتجر (25/12/2026)
- 4277: فرز البضاعة (24/12/2026، v839)
- 4338: عرض قسم من الجملة للزباين (v868، صاحب المتجر 27/12/2026: «كلشي بهالقسم زيد عليه 10% مربح واعرضو للزباين لما قلك»)
- 4409: «بدها نظرتك» (v864، صاحب المتجر 26/12/2026: «كلشي هيك خربطة أو ما عرفتو حطو بقائمة مخصصة بالموقع وعطيني تنبيه واتس وأنا…
- 4585: الجملة (1/12/2026، صاحب المتجر: «صفحة خاصة للجملة… هلق ما بدي ياها تظهر غير لرقم 0938986875»)
- 4683: أرقام موديلات KO (صاحب المتجر 28/12/2026)
- 4736: منتجات الجملة الجديدة: كلها لازم تظهر (v887، صاحب المتجر: «في منتجات جديدة جملة ما ظهرت، ليش؟ تأكد إنو كلشي عم ينرفع وع…
- 5496: /api/media: uploaded songs and videos
- 5563: /api/ai/describe: product description + specs written by Cloudflare Workers AI
- 5613: /api/ai/spell: spelling mistakes only (the Syrian dialect stays as it is)
- 5654: /api/gallery: extra product photos from the old Wuilt pages
- 6144: colour engine: every surface has its own background + text, and text is never allowed to vanish
- 6325: Web Push notifications (VAPID + RFC 8291 aes128gcm, WebCrypto only — free, no 3rd-party service)
- 6517: دفتر المصاريف (2/1/2027، صاحب المتجر: «كل يوم ابعت بعنا كذا، أمبير للمحل، أمبير للبيت، غراض… حطهم كل يوم بيومه، وآخر ال…
- 6647: dollar → Syrian pound (new) rate, read from sp-today.com and kept in KV
- 6697: the order as a message (Telegram): name / phone / where to / the order (+ link) / totals / note
- 6740: يلا غو: أجرة التوصيل التقريبية من ساحة قدسيا (صاحب المتجر، 6 تشرين التاني 2026)
- 7004: /api/ai/image-edit: edit a product photo with words (Google Gemini «Nano Banana»; needs GEMINI_API_KEY)
- 7055: router
- 7056: catalogue for the WhatsApp bot (and any other app): products with real photos, prices and links
- 7167: SEO: every product / category page gets its own title, description, link and structured data
- 7417: (v853) نسخة احتياطية كل يوم: الجملة، الطلبات، الحسابات، الفرعين، المنتجات والإعدادات
- 8019: (v856) تصليح أسماء منتجات دفعة وحدة، بعد موافقة صاحب المتجر
- 8265: مكتبة التمارين الخاصة (صاحب المتجر 21/11/2026)
- 8877: آخر الدراسات (صاحب المتجر 24/11/2026): منشورات متل فيسبوك
- 9038: صورة لكل دراسة (طلب صاحب المتجر 25/11/2026)
- 9311: صور حقيقية من Unsplash (25/11/2026، صاحب المتجر: «في صور فيها أخطاء باليدين والأصابع، جيبها جاهزة من الإنترنت»)
- 9549: لوغو المجلة بالدائرة جنب اسمها
- 9606: رئيسية صاحب المتجر بالنسخة النهائية (v872، 28/12/2026)

### أقسام `src/assets/store.js`

- 25: helpers
- 167: cart
- 271: settings
- 295: colour engine: every surface has its own background + text, and text is never allowed to vanish
- 358: clean addresses: /ar/cart instead of #/cart
- 379: زر الرجوع = خطوة وحدة لورا (21/11/2026)
- 599: data
- 647: (v882) زر الإعجاب للمنتجات (صاحب المتجر 28/12/2026)
- 669: views
- 718: home page: sections chosen in the dashboard
- 736: conversion helpers (all real data: the cart, the shipping threshold, the owner's own texts)
- 1910: bottom sheet (filter, sort, write a review)
- 1935: filters: brand, size, colour (read from the product names and options)
- 2373: "my account": orders made on this device + tracking by order number and phone
- 2414: customer account (needed before ordering)
- 3157: (v912) الرفعات الخاصة بصاحب المتجر (1/1/2027: «ما بدي الزباين تتأثر بأي رفع خاص فيني»)
- 3276: مكتبة التمارين الخاصة (صاحب المتجر 21/11/2026)
- 3443: مراجعة توزيع العضلات (صاحب المتجر 24/11/2026): #/exlib/review
- 3457: صور النساء (صاحب المتجر 23/11/2026): #/exlib/women، لحسابو بس
- 3580: برامج التمرين (صاحب المتجر 21/11/2026): #/exlib/programs ← #/exlib/programs/<رقم>
- 3994: برنامجي: كل زبون يعمل برنامجو من تمارين المكتبة، وبيصدّرو صور أو PDF (بالصور الثابتة بدل الفيديو)
- 4146: البروفايل، التصنيف على سوريا، والتعليقات متل الفيسبوك (صاحب المتجر 18 تشرين التاني 2026)
- 4245: الجملة (1/12/2026)
- 4246: الجملة (أعيد بناؤها 1/12/2026 v481)
- 4453: (v887) الجملة ما بتوقف أبداً
- 5460: «📍 موقعي الحالي» (صاحب المتجر 6/12/2026، v552): «بس اكبس على موقعي الحالي يفتح اللوكيشن ويحفظ مكاني، حتى بالتطبيق بأي…
- 6287: search: forgiving (typos, Syrian spellings, Arabic ↔ English brand names)
- 6455: router
- 6649: صفحة الدخول
- 6700: شاشة «الحساب موقوف» (28/11/2026): لما صاحب المتجر يحظر زبون من لوحة التحكم
- 6726: (v843) «أكّد رقمك»: حساب انعمل والبوت كان طافي (account.nv). منطلب الكود مرة وحدة، والزبون ما بيتعطّل: إذا البوت لسا طا…
- 6758: بطاقة «تأكيد الاسم» (صاحب المتجر 24/11/2026): اسم وهمي ← الاسم الحقيقي + صورة الهوية
- 6881: games
- 6972: bottom bar (phones): fully configurable from the dashboard
- 6974: #/browse: a fast, app-like page with every group and section
- 7103: currency: today's rate + the visitor's switch
- 7134: chrome
- 7223: products explorer: the page blurs, the main groups pop up; picking one lifts it to the top and its sections appear
- 7327: full-screen photo viewer: swipe between photos, pinch / double-tap to zoom the photo only
- 7426: reveal animations
- 7442: boot

### مفاتيح التخزين (KV) بالسيرفر

المفتاح ← أول سطر، وكم مرة

`acct:` 643×43 · `acct:botpub` 1666×2 · `acct:linkok:` 3409×3 · `acct:lpend:` 3462×5 · `acct:otpip:` 3382×4 · `acct:otpkey` 1498×3 · `acct:otpn:` 3382×4 · `acct:otpwait:` 3192×6 · `acct:pend:` 3393×7 · `acct:recent` 2765×4 · `acct:secret` 1386×2 · `acct:secrets` 1390 · `acct:st:` 234×2 · `acct:sus1` 2940×2 · `acct:sus2` 2950×2 · `acct:wadone:` 3299 · `acct:waearly:` 3282×3 · `acct:waip:` 3274×2 · `acct:waNames5` 2771×3 · `acct:wapend:` 3037×9 · `acctid:` 2987×6 · `acctord2:` 2785×4 · `acctsus:` 2927×3 · `bak:` 7496 · `bak:pre-` 7500×22 · `bak:pre-names1:products` 8007 · `bak:pre-pages1:settings` 8130 · `bak:pre-pages2:settings` 8143 · `bak:pre-photos1:products` 8200 · `bak:qdsync-` 8250 · `ban:ips` 10366×4 · `ban:log` 10375×3 · `ban:who` 10369×6 · `bk:` 4785×4 · `bk:20` 7483 · `bk:err` 8218 · `bk:job` 7435×3 · `bk:undo:` 7473 · `bot:catsig` 7133×2 · `brb:` 3703×10 · `brcfg:cost` 3761×2 · `brcfg:hid` 3845×2 · `brcfg:lbl` 3870×2 · `brcfg:pst` 3947×4 · `brcfg:seen` 3960×3 · `brcfg:staff` 3638×2 · `brd:` 3892×2 · `brj:` 3884 · `brk:` 3671×2 · `brk1:` 3865×4 · `brkg:` 3671×2 · `brl-at` 3979×2 · `brp:` 3840×8 · `brperf:` 4021×2 · `brs:` 3859×4 · `brsl:` 3997×3 · `brst:` 3993×3 · `brstn:` 3951×2 · `brx:` 3727×4 · `cart:` 883×4 · `cmt:tell` 988×2 · `customers` 833×9 · `dcd:ask` 4486×3 · `dcd:at` 4528×2 · `dcd:done` 4486×2 · `dcd:n` 4531×5 · `dcd:told` 4531×4 · `disc_used` 836×5 · `exlib:ar` 8456×7 · `exlib:ar_bak_import` 8739×2 · `exlib:arfail` 8562×6 · `exlib:arv` 8457×11 · `exlib:cfg` 8489×2 · `exlib:edits` 8455×5 · `exlib:f:` 8282×3 · `exlib:index` 8447×3 · `exlib:merge` 9726×3 · `exlib:pb` 9743×2 · `exlib:pcov` 4546×3 · `exlib:prog` 8645×5 · `exlib:progar` 8781 · `exlib:progarv` 8782 · `exlib:progdar` 8783 · `exlib:progdarv` 8784 · `exlib:progdfail` 8796 · `exlib:progfail` 8795 · `exlib:translation:lock` 8825×3 · `exlib:wsw` 9722×4 · `fx:usd` 4487×5 · `gds:bak` 4317×2 · `gds:cfg` 4286×2 · `gds:map` 4293×9 · `gds:show` 4359×3 · `hb:at` 8207×3 · `hits:` 2729 · `hk:done:1` 7981×2 · `img:` 1061×21 · `img:fd-` 9092×3 · `img:p` 9494×2 · `imgw:` 90×2 · `indexnow:last2` 6234×3 · `indexnow:result` 6240×2 · `ios:apps` 6447×3 · `jlogo3:` 9558×2 · `jlogo3:x:` 9560×2 · `lc:` 1343 · `lc:p:` 884 · `lc:s:` 883×2 · `led:` 6589×2 · `led:pend` 6594×2 · `likes` 1125×2 · `likes:at` 1126 · `likes:chg` 1116 · `lk:` 1115 · `locdiag:` 3104×3 · `locreq:` 3236×5 · `locres:` 3248×2 · `med:` 5509×2 · `mig:names1` 8001×2 · `mig:names1:h` 8004×2 · `mig:pages2` 8139×2 · `names:chk` 8037×2 · `names:done:` 8044 · `names:keep` 8043×3 · `note:` 10159×4 · `note:studies-all` 9588×2 · `nutri:` 10170×2 · `nutri:picq` 9111×2 · `order:` 933×3 · `orderid:` 871×6 · `ordershot:` 898×3 · `ordertg:` 6956×2 · `ordrid:` 607×2 · `pbpdf:` 9688×3 · `pimg:` 2644 · `pimg:idx` 2640×2 · `pred:ath` 2418×3 · `pred:board` 1008×8 · `pred:build` 2623×2 · `pred:cfg` 1960×6 · `pred:cp:` 1991 · `pred:errs` 2480×2 · `pred:infoerr` 2492×3 · `pred:matches` 1959×4 · `pred:me:` 1040×2 · `pred:n:` 2006 · `pred:nm` 2403×3 · `pred:pic2` 2327×4 · `pred:picks:` 1998 · `pred:pics:at` 9585×4 · `pred:sync` 2382×5 · `pred:tar` 1915×3 · `pred:wimg` 2408×3 · `pred:wn` 2436×3 · `products` 67×14 · `push:cfg` 6358×2 · `push:log` 6446×3 · `push:subs` 6359×4 · `push:vapid` 6349×2 · `qdsync:at` 8229×3 · `qdsync:last` 8233×2 · `reviews` 514×7 · `reviews:old` 1175×2 · `revs:at` 1178 · `revs:chg` 1193 · `rv:x:` 1079 · `sales` 887×4 · `settings` 197×46 · `simg:c:` 9281×3 · `soc:pts` 1008×4 · `staff` 49×4 · `stk:any` 1577×2 · `stk:due` 1578×5 · `stk:last` 1572 · `stk:lock` 1579×3 · `stkw:` 1558 · `studies:at` 8981×3 · `studies:bad` 8996×3 · `studies:err` 8987×4 · `studies:exj:` 9638×4 · `studies:ext:n` 9668×2 · `studies:idx` 8995×8 · `studies:imgs6` 9398×8 · `studies:list` 8982×2 · `studies:q` 8908×3 · `studies:seen` 8982 · `studies:ups:ok` 9440×2 · `studies:ups:rl2` 9382×2 · `studies:ups2:heal` 9401×2 · `studies:ups2:q:` 9471 · `studies:ups2:used` 9440×2 · `studies:ups2:ver` 9518×2 · `studies:wait` 8984×3 · `study:` 9023×18 · `subs` 1771×7 · `subs:seed2` 1783×2 · `subs:seed3` 1774×2 · `subs:seed4` 1776×2 · `subs:seed5` 1778×2 · `subs:tick` 1804×2 · `wadiag:` 3294×2 · `wholesale:` 4730×6 · `wholesale:adds` 4756×2 · `wholesale:aud` 4796×2 · `wholesale:bundles` 4656×2 · `wholesale:cfg` 4873×5 · `wholesale:chk` 5051×3 · `wholesale:claim:` 5163×3 · `wholesale:delph` 4504×10 · `wholesale:delu` 4776×3 · `wholesale:extkeys` 55×4 · `wholesale:extlog` 4913×4 · `wholesale:items` 784×57 · `wholesale:kom` 4691×3 · `wholesale:komAt` 4701×2 · `wholesale:lastwork` 5051 · `wholesale:markup` 4663×3 · `wholesale:newsAt` 5125 · `wholesale:notifyAt` 4929×2 · `wholesale:offers` 4612×3 · `wholesale:pend` 5051×5 · `wholesale:pendAt` 5339×2 · `wholesale:phones` 4659×3 · `wholesale:pub` 4740×3 · `wholesale:redoAt` 4905×2 · `wholesale:rej` 4778×5 · `wholesale:rej:` 5166 · `wholesale:sav:` 4969 · `wholesale:sold` 877×3 · `wholesale:tomb` 4503×9 · `wholesale:trash` 1754×8 · `wholesale:wait` 5057×4 · `wholesale:waseen2` 5009×2 · `wsl:` 876×4 · `yg:osm` 6854×4

### الملفات

| الملف | أسطر | شو هوي |
|---|---|---|
| `src/404.html` | 5 | الصفحة مو موجودة / KO SPORT |
| `src/_worker.js` | 10424 | KO SPORT — server code (Cloudflare Pages "advanced mode"). |
| `src/admin.html` | 1057 | لوحة تحكم KO SPORT |
| `src/cash.html` | 21 | كاشير KO SPORT |
| `src/exlib-print.html` | 60 | برنامجي — PDF |
| `src/exlib-up.html` | 110 | رفع مكتبة التمارين / KO SPORT |
| `src/go-sw.js` | 9 | (v838) على ko-sport.pages.dev بس، ومداه /go.html بس: كبسة «الكاشير» من التطبيق بتتحوّل على ko-sport.online من الجهاز فوراً، بلا م… |
| `src/go.html` | 35 | KO SPORT |
| `src/index.html` | 163 | KO SPORT / للمُعدات الرياضية الفاخرة |
| `src/labels.html` | 14 | لصاقات KO SPORT |
| `src/loc.html` | 307 | تحديد موقعك / KO SPORT |
| `src/predict.html` | 524 | توقّعات KO SPORT |
| `src/program-builder.html` | 759 | اعمل برنامجك / KO SPORT |
| `src/program-print.html` | 66 | طباعة البرنامج / KO SPORT |
| `src/sw.js` | 220 | KO SPORT service worker — fast repeat visits + offline fallback. |
| `src/teams-ar.txt` | 1406 | أسماء الفرق والمنتخبات والبلدان والمدن بالعربي لقسم التوقعات (صاحب المتجر 25/12/2026، رقم 23): الاسم الإنكليزي متل ما بيجي من الم… |
| `src/assets/admin.css` | 1172 |  |
| `src/assets/admin.js` | 4148 |  |
| `src/assets/branch.js` | 1181 | KO SPORT — مبيعات الفرعين وكاشير الباركود (صاحب المتجر 24/12/2026). |
| `src/assets/cash.css` | 43 | (v838) غلاف الكاشير السريع (cash.html). الهوية من predict.html بالحرف، وتحتها أسماء متغيّرات المتجر يلي بيستعملها branch.js |
| `src/assets/cash.js` | 105 | KO SPORT — غلاف الكاشير السريع (v838، صاحب المتجر 24/12/2026: «فتح الكاشير جداً بطيء، بدي أسرع شي بالعالم»). |
| `src/assets/decide.js` | 118 | KO SPORT — «بدها نظرتك» (صاحب المتجر 26/12/2026: «كلشي هيك خربطة أو ما عرفتو حطو بقائمة مخصصة بالموقع وعطيني تنبيه واتس وأنا بشوف… |
| `src/assets/exlib.js` | 288 | أيقونات مكتبة التمارين (21/11/2026): مجسّم للعضلة المشغّلة (بتنبض بالذهبي) ورمز لكل أداة. |
| `src/assets/foods.js` | 484 | أصناف التغذية الزيادة، والكوكتيلات، والوجبات الجاهزة (صاحب المتجر 28/12/2026: «ضيف أكلات أكتر من هيك بكتير وكوكتيلات ووجبات جاهزة… |
| `src/assets/fx.js` | 168 | KOFx — visual effects, animated backgrounds and the dark-mode button (settings: design.fx / bgfx / darkBtn / darkDefault / darkPo… |
| `src/assets/games.css` | 31 |  |
| `src/assets/games.js` | 89 | KOGames — small games page (memory, ball tap, wheel of fortune). Configured by design.games |
| `src/assets/goods.js` | 235 | KO SPORT — فرز البضاعة (صاحب المتجر 24/12/2026: «قسم كل البضاعة يلي بالموقع، جملة مع مفرق… وانتبه الفرز بس لإلي لازم يطلع»). |
| `src/assets/gshow.js` | 148 | KO SPORT — عرض قسم من الجملة للزباين (صاحب المتجر 27/12/2026: زيد عليه مربح واعرضو للزباين لما قلك). |
| `src/assets/gym.js` | 570 | قسم التمرين (صاحب المتجر 24/11/2026): مجسّم العضلات، التنين الأسود (المدرّب)، آخر الدراسات، والتغذية. |
| `src/assets/imgstudio.js` | 141 | KOStudio — product photo studio in the dashboard: |
| `src/assets/kohome.js` | 149 | KO SPORT — أقسام صاحب المتجر بالرئيسية (28/12/2026: «كلشي بحسابي تبع توقعات وتمرين وهالقصص كلا حطا بالواجهة الرئيسية بشكل احترافي… |
| `src/assets/lblart.js` | 3 | رسمات لصاقات KO SPORT (v894). الملف بيطلع من tools/labels/art.py، لا تعدّلو بالإيد. a = حدود التنين، f = نفسو والوجه أسود، c = وي… |
| `src/assets/lblart2.js` | 3 | رسمات لصاقات KO SPORT (v899). الملف بيطلع من tools/labels/art.py، لا تعدّلو بالإيد. d = التنين والباركود على قدّو، f = نفسو والوج… |
| `src/assets/lbledit.js` | 138 | KO SPORT — «تصميم اللصاقة» (v906، صاحب المتجر 1/1/2027: «بدي لوحة تحكم أتحكم وين يكون الكلام وحجمو، ووين السعر وحجمو، ووين الرموز… |
| `src/assets/media.js` | 434 | KO SPORT media engine |
| `src/assets/money.js` | 56 | KO SPORT — دفتر المصاريف (صاحب المتجر 2/1/2027). store.js بيحمّل هالملف بس لما يفتح #/decide/money، والسيرفر (moneyApi) بيتأكّد إ… |
| `src/assets/packs.js` | 82 | Complete store templates ("packs"): look + behaviour + home page + conversion features, from the first visit to the order. |
| `src/assets/print-setup.txt` | 265 | KO# |
| `src/assets/promo.css` | 65 | Promotional ads: popup / floating card / top banner |
| `src/assets/promo.js` | 153 | KOPromo — promotional ads set from the dashboard (popup / floating card / top banner) |
| `src/assets/pwa.js` | 158 | PWA: service worker, "install the app" bar, and push notifications |
| `src/assets/pwabar.css` | 28 | ---- PWA install / notifications bar (customisable from the dashboard) ---- |
| `src/assets/scan-worker.js` | 5 |  |
| `src/assets/setup.js` | 32 | KO SPORT — «شغّل الطابعة على هالكمبيوتر» (v892، صاحب المتجر 29/12/2026: «بدي بس افتح الموقع عالكمبيوتر التاني، وينعمل كلشي كلشي ل… |
| `src/assets/store.css` | 4594 |  |
| `src/assets/store.js` | 7559 | فاتورة ${esc(o.id)} |
| `src/assets/themes.js` | 58 | 50 design templates: each one = its own layout (header, hero, cards, categories, titles, footer, sizes, spacing, |
| `tools/acorn.mjs` | 11 | acorn 8.19.2 (MIT, https://github.com/acornjs/acorn) — قارئ جافاسكربت، بيستعملو tools/lite.mjs وقت البناء بس |
| `tools/ext-test.mjs` | 139 | فحص إضافة Gemini (extension/bg.js) بلا متصفح: متصفح وموقع وGemini وهميين، والوقت أسرع 100 مرة. |
| `tools/lab-boot.mjs` | 13 | تخزين وتشغيل محلي للسيرفر، مشترك بين التجارب (tools/decide/test.mjs وtools/show/test.mjs) |
| `tools/lite.mjs` | 172 | lite.mjs — نسختين من المتجر وقت البناء (v853، تقرير الفحص رقم 32: «كل صفحة بتنزّل يلي بدها ياه بس»): |
| `tools/map.mjs` | 25 | بيحدّث الجزء التلقائي من MAP.md (بين العلامتين) من الكود نفسو: node tools/map.mjs. بيشتغل لحالو مع كل release.sh |
| `tools/money-test.mjs` | 29 | تجربة دفتر المصاريف محلياً (رسالة البوت الموقّعة، والأسئلة، والصفحة): node build.mjs && node tools/money-test.mjs. كل الأرقام من… |
| `tools/pub.mjs` | 30 | (v912) حارس الزباين: الرفعة الخاصة بصاحب المتجر ممنوع تغيّر أي شي عند الزباين أو التجار. |
| `tools/race-test.mjs` | 165 | تجربة الكبسات بنفس اللحظة (25/12/2026): node tools/race-test.mjs [votes many change reviews social owner redeem fail] |
| `tools/release.sh` | 43 | رفع إصدار للموقع بأمر واحد (لأي حساب). في نوعين (v912، صاحب المتجر 1/1/2027: «ما بدي الزباين تتأثر بأي رفع خاص فيني»): |
| `tools/rewriter.mjs` | 17 | HTMLRewriter تبع Cloudflare جوّا Node (html-rewriter-wasm: نفس المحرّك). بلاه السيرفر محلياً بيرجّع index.html متل ما هي، بلا أول… |
| `tools/undef.mjs` | 12 | متغيّر بينكتب فيه وما إلو تعريف (v909): بملفات "use strict" بيوقف الصفحة بنص الشغل، و`node --check` ما بيشوفو. smoke.mjs بيشغّلو… |
| `tools/where.mjs` | 15 | «وين هالشي بالكود؟»: node tools/where.mjs "كلمة من الشاشة أو من الكود" [كم سطر] |
| `tools/wscheck-test.mjs` | 39 | فحص صور الجملة قبل الحفظ (set-ed وwsCheckPics) محلياً، مع Gemini وهمي: node build.mjs && node tools/wscheck-test.mjs |

<!-- تلقائي: لهون -->
