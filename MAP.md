# خريطة الموقع: الكود والواجهات

> صاحب المتجر (27/12/2026): «افهم كود الموقع والواجهات، مشان لما قلك تعدّل أي شي تفهم صح وما تضل ساعات عم تضيف أو تصحّح».
> **هاد أول ملف بتفتحو قبل أي تعديل.** الجزء الأول مكتوب باليد، والتاني بيطلع لحالو من الكود مع كل رفع (`tools/map.mjs`).

## 1) الشغل بسرعة (لأي حساب Claude)

1. **لاقي المكان:** جدول «شو بدو ← وين» تحت، أو `node tools/where.mjs "الكلمة يلي عالشاشة"` (بيعطيك الملف والسطر والدالة).
2. **اقرا الدالة لحالها** ومين بيناديها (`grep` على اسمها). الملف كلو ما إلك فيه شي.
3. **عدّل.** شكل جديد: [DESIGN.md](DESIGN.md). شي لصاحب المتجر بس: القفل بمكانين، `ownReq` بالسيرفر و`route()` بـ store.js. وأداة أو ملاحظة إلو جوّا صفحة بيقدر يفتحها من الرئيسية كمان: `ownT()` مو `koOwn()` (شوف رقم 3).
4. **افحص على قد التعديل** (الجدول تحت)، مو أكتر. صاحب المتجر عم يستنّى.
5. **ارفع:** `bash tools/release.sh "English message" "سطر السجل بالعربي"`، وبعد دقيقتين تأكّد من `/sw.js` ومن الصفحة نفسها.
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
| مبيعات الفرعين والربح | `branchApi` ← `report`، الكلفة `brCostGet`، `brAvg` |
| شكل المتجر على جهازو (ثيمات) | `kth…` |
| «تصنيفك على سوريا» (مع علم سوريا الجديد `SY_FLAG`) البسيط فوق بحسابي (الترتيب، المستوى، النقاط)، والدائرة ← تغيير الصورة | `accAv`، `accRkH`، `accRank` (store.js)، الشكل `.ark`. صفحة الصورة `mePage`، والتصنيف الكامل `rankPage` |
| الأسماء يلي بتطلع بالتوقعات والتعليقات والتقييمات: الأول والأخير بس | `pubName` (السيرفر)، `nm2` (store.js) |
| الجملة ما بتوقف وقت الرفع: نسخة محفوظة بجهاز التاجر، والجديد بيتبدّل لحالو | `wsFetch`، `wsNet`، `wsFresh`، `wsAgain` (store.js)، مخزن `ko-ws`. السيرفر: `wsRead`، `wsAllowed` (503 «لحظة» بدل قائمة فاضية). ملفات الكود: `prevOf`، `shellOld` (sw.js)، أول `lite.mjs`. الفحص: `node tools/wsafe/test.mjs` |
| منتج جملة ما ظهر: ليش؟ (`#/wholesale/~wait`)، والجاهز من الواتساب بينزل لحالو | `wsWt` (store.js) = `wsWait` (السيرفر)، `wsPublish`، `wsAudit` (كل ربع ساعة، ورسالة الواتساب)، `wsLost` |
| خصومات الجملة: الخصم العام (قيمة الطلبية)، التاجر الدائم، حماية الربح. فوق الصفحة: `wsPerksH` | `wsOffers`، `wsDiscW`، `wsCaps` (السيرفر)، `wsDiscOf`، `wsOrdH` (store.js). الأرقام من شباك «عروض الجملة». الفحص: `node tools/wsdisc/test.mjs` |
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

من الكود يوم ko-v888. الأرقام = رقم السطر. إذا الكود تغيّر من بعدها، دوّر على اسم الدالة.

### صفحات المتجر (`src/assets/store.js`، دالة `route()`)

| الرابط | الدالة | السطر |
|---|---|---|
| `/ar` (الرئيسية) | `home` | 1151 |
| `/ar/browse` | `browse` | 6915 |
| `/ar/all` | `listing` | 1959 |
| `/ar/g` | `listing` | 1959 |
| `/ar/grp` | `grpPage` | 1293 |
| `/ar/p` | `product` | 2096 |
| `/ar/cart` | `cartView` | 5358 |
| `/ar/checkout` | `checkout` | 5594 |
| `/ar/done` | `done` | 981 |
| `/ar/search` | `search` | 6394 |
| `/ar/account` | `myOrder` `account` | 5292 · 5201 |
| `/ar/page` | `page` | 2406 |
| `/ar/games` | `gamesPage` | 6903 |
| `/ar/me` | `mePage` | 4193 |
| `/ar/rank` | `rankPage` | 5129 |
| `/ar/u` | `userPage` | 4206 |
| `/ar/predict` | `predictPage` | 2871 |
| `/ar/build` | `buildPage` | 2884 |
| `/ar/branch` | `branchPage` | 6867 |
| `/ar/goods` | `showPage` `goodsPage` | 6886 · 6879 |
| `/ar/decide` | `decidePage` | 6893 |
| `/ar/exlib` | `exlibPage` | 3365 |
| `/ar/o` | `orderPage` | 6231 |
| `/ar/idcard` | `home` `idWait` `idCard` | 1151 · 6742 · 6774 |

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
| `/api/accounts` | `accountsList` | 2991 |
| `/api/accounts/idreq` | `acctIdReq` | 2980 |
| `/api/acct` | `banAlert` | 9991 |
| `/api/acct/logout` | `newKey` | 61 |
| `/api/admin/backup-download` | `backupsApi` | 7100 |
| `/api/admin/backups` | `backupsApi` | 7100 |
| `/api/admin/backups/daily` | `backupsApi` | 7100 |
| `/api/admin/backups/restore` | `backupsApi` | 7100 |
| `/api/admin/backups/restore-day` | `backupsApi` | 7100 |
| `/api/admin/products` | `getProducts` | 66 |
| `/api/admin/settings` | `getSettings` | 251 |
| `/api/ai/describe` | `aiDescribe` | 5321 |
| `/api/ai/image-edit` | `aiImageEdit` | 6626 |
| `/api/ai/spell` | `aiSpell` | 5379 |
| `/api/bans` | `bansApi` | 9985 |
| `/api/bot/job` | `botJob` | 1612 |
| `/api/bot/order` | `botOrder` | 638 |
| `/api/branch/` | `branchApi` | 3861 |
| `/api/cartlive` | `cartLiveSave` | 1321 |
| `/api/carts` | `cartSave` | 1307 |
| `/api/carts/` | `cartDelete` | 1353 |
| `/api/catalog` | `catalogApi` | 6757 |
| `/api/catalog.txt` | `catalogApi` | 6757 |
| `/api/catalog/search` | `catalogApi` | 6757 |
| `/api/coupon` | `couponCheck` | 1285 |
| `/api/customers` | `customersApi` | 3504 |
| `/api/customers/` | `customersApi` | 3504 |
| `/api/decide/` | `decideApi` | 4362 |
| `/api/diag` | `ownReq` | 956 |
| `/api/diag/purge` | `ownReq` | 956 |
| `/api/discounts/used` | `discountsUsed` | 1301 |
| `/api/exlib/` | `exlibApi` | 9285 |
| `/api/fn` | `fnApi` | 2675 |
| `/api/funnel` | `funnelApi` | 2688 |
| `/api/gallery/copy` | `galleryCopy` | 5561 |
| `/api/gallery/scan` | `galleryScan` | 5540 |
| `/api/goods/` | `goodsApi` | 4113 |
| `/api/hit` | `hitApi` | 2712 |
| `/api/hits` | `hitsApi` | 2723 |
| `/api/home/own` | `homeOwn` | 9225 |
| `/api/images` | `imageUpload` | 5239 |
| `/api/images/fetch` | `imageFetch` | 5696 |
| `/api/like` | `likePost` | 1107 |
| `/api/media` | `mediaUpload` | 5256 |
| `/api/names` | `namesApi` | 7646 |
| `/api/nutri` | `acctFromReq` | 1438 |
| `/api/nutri/pic` | `acctFromReq` | 1438 |
| `/api/order-items` | `orderItemsGet` | 6564 |
| `/api/order-thumb` | `orderThumb` | 6612 |
| `/api/pred` | `predApi` | 2484 |
| `/api/pred-pics` | `ownReq` | 956 |
| `/api/pred/` | `predApi` | 2484 |
| `/api/pred/pass` | `hmac` | 1425 |
| `/api/product-info` | `productInfo` | 536 |
| `/api/products` | `productsGet` | 507 |
| `/api/push/` | `pushApi` | 6170 |
| `/api/rate` | `fxApi` | 6307 |
| `/api/reviews` | `reviewsPost` | 1197 |
| `/api/social/` | `socialApi` | 1031 |
| `/api/staff` | `staffApi` | 3531 |
| `/api/staff/` | `staffApi` | 3531 |
| `/api/status` | `statusApi` | 3555 |
| `/api/studies` | `ownReq` | 956 |
| `/api/studies/ext-img` | `studiesExtApi` | 9235 |
| `/api/studies/ext-next` | `studiesExtApi` | 9235 |
| `/api/studies/logo` | `ownReq` | 956 |
| `/api/studies/tick` | `ownReq` | 956 |
| `/api/subs` | `subsApi` | 2733 |
| `/api/telegram-test` | `telegramTest` | 3564 |
| `/api/track` | `orderTrack` | 1271 |
| `/api/wholesale` | `wholesaleApi` | 4618 |
| `/api/wholesale/bot-add` | `wholesaleApi` | 4618 |
| `/api/wholesale/claim` | `wholesaleApi` | 4618 |
| `/api/wholesale/extkey` | `wholesaleApi` | 4618 |
| `/api/wholesale/extlog` | `wholesaleApi` | 4618 |
| `/api/wholesale/extract` | `wholesaleApi` | 4618 |
| `/api/wholesale/notify` | `wholesaleApi` | 4618 |
| `/api/wholesale/origs` | `wholesaleApi` | 4618 |
| `/api/wholesale/own` | `wholesaleApi` | 4618 |
| `/api/wholesale/queue` | `wholesaleApi` | 4618 |
| `/api/wholesale/set-ed` | `wholesaleApi` | 4618 |
| `/api/wholesale/shot` | `wholesaleApi` | 4618 |
| `/api/wholesale/stats` | `wholesaleApi` | 4618 |
| `/api/wholesale/trash` | `wholesaleApi` | 4618 |
| `/api/wholesale/work` | `wholesaleApi` | 4618 |
| `/api/wuilt/collections` | `wuiltCollections` | 5452 |
| `/api/wuilt/products` | `wuiltProducts` | 5415 |
| `/api/yg` | `ygApi` | 6536 |
| `/id/` | `idReviewPage` | 2834 |
| `/img/` | `imageGet` | 5615 |
| `/imgs/` | `imagesGet` | 5632 |
| `/map` | `getSettings` | 251 |
| `/media/` | `mediaGet` | 5268 |
| `/p/` | `productByAlias` | 7150 |
| `/pimg` | `predImg` | 2647 |
| `/predict` | `pmOk` | 6242 |
| `/products.json` | `catalogApi` | 6757 |
| `/review` | `getSettings` | 251 |

### أقسام `src/_worker.js`

- 490: /api/products
- 569: discounts: automatic ones and coupon codes (same maths in the shop)
- 599: /api/orders
- 938: simple per-visitor limits (edge cache counters)
- 974: (صاحب المتجر 25/12/2026، رقم 28) التعليق يلي فيه إهانة أو رقم أو رابط بيستنّى موافقتو، والباقي بيطلع فوراً. رأي سلبي بل…
- 991: البروفايل والنقاط والتصنيف على سوريا والتعليقات (صاحب المتجر 18 تشرين التاني 2026)
- 1104: (v882) إعجابات المنتجات (صاحب المتجر 28/12/2026: «حط زر إعجاب للمنتجات»)
- 1128: product reviews: customers write, the owner approves in the dashboard
- 1270: order tracking for customers: order number + the phone used
- 1284: coupon check from the checkout page
- 1306: abandoned carts: saved when a visitor types a phone at checkout but doesn't finish
- 1359: customers: notes, tags, blocking, manual adds and imports (orders give the rest)
- 1360: customer accounts (needed to place an order)
- 1540: «خبّرني لما يرجع» (صاحب المتجر 6/12/2026، v551)
- 1597: منتجات من الواتساب (صاحب المتجر، 10 تشرين التاني 2026)
- 1757: الاشتراكات (صاحب المتجر، 9 تشرين التاني 2026): قائمة بلوحة التحكم + تذكير عالواتساب قبل التجديد بـ 3 أيام
- 1819: التوقعات (تجريبي، صاحب المتجر 16 تشرين التاني 2026)
- 1907: أسماء الفرق والمنتخبات والبلدان بالعربي (صاحب المتجر 25/12/2026، رقم 23)
- 1984: جوايز التوقعات (صاحب المتجر، 16 تشرين التاني 2026: ربحو بالقطعة 40% وتحت)
- 2294: ألعاب إلكترونية: PandaScore (CS2، VALORANT، EA FC). الخطة المجانية: المواعيد والنتايج ولوغوهات الفرق
- 2669: (16/12/2026) وين عم يوقف الزبون — صاحب المتجر: «ضيف العدّاد المجاني»
- 2701: views: how many times customers opened each product / section (صاحب المتجر، 16 تشرين التاني 2026)
- 2780: طلباتي: قائمة طلبات الزبون محفوظة بحسابو (acctord:<phone> = مفاتيح الطلبات، الأحدث أول)
- 3003: التسجيل والدخول بالواتساب (مساعدات لـ acctApi)
- 3530: staff accounts (owner only)
- 3613: /api/images
- 3615: مبيعات الفرعين + كاشير الباركود (24/12/2026، v827)
- 3712: الباركودات من الكاشير (v833، صاحب المتجر 24/12/2026): منتج بلا باركود، بضاعة وصلت (لون وقياس وعدد)، ومنتج جديد من صورة
- 3742: الكلفة ومتوسطها (v840، صاحب المتجر 24/12/2026: «إذا ضفت كمية جديدة وحصّلتها بسعر أقل، اجمع كل الكمية وقسّمها على عدد ال…
- 3847: أخبار الفرعين لصاحب المتجر (25/12/2026)
- 4103: فرز البضاعة (24/12/2026، v839)
- 4164: عرض قسم من الجملة للزباين (v868، صاحب المتجر 27/12/2026: «كلشي بهالقسم زيد عليه 10% مربح واعرضو للزباين لما قلك»)
- 4235: «بدها نظرتك» (v864، صاحب المتجر 26/12/2026: «كلشي هيك خربطة أو ما عرفتو حطو بقائمة مخصصة بالموقع وعطيني تنبيه واتس وأنا…
- 4411: الجملة (1/12/2026، صاحب المتجر: «صفحة خاصة للجملة… هلق ما بدي ياها تظهر غير لرقم 0938986875»)
- 4533: منتجات الجملة الجديدة: كلها لازم تظهر (v887، صاحب المتجر: «في منتجات جديدة جملة ما ظهرت، ليش؟ تأكد إنو كلشي عم ينرفع وع…
- 5252: /api/media: uploaded songs and videos
- 5319: /api/ai/describe: product description + specs written by Cloudflare Workers AI
- 5369: /api/ai/spell: spelling mistakes only (the Syrian dialect stays as it is)
- 5410: /api/gallery: extra product photos from the old Wuilt pages
- 5900: colour engine: every surface has its own background + text, and text is never allowed to vanish
- 6081: Web Push notifications (VAPID + RFC 8291 aes128gcm, WebCrypto only — free, no 3rd-party service)
- 6269: dollar → Syrian pound (new) rate, read from sp-today.com and kept in KV
- 6319: the order as a message (Telegram): name / phone / where to / the order (+ link) / totals / note
- 6362: يلا غو: أجرة التوصيل التقريبية من ساحة قدسيا (صاحب المتجر، 6 تشرين التاني 2026)
- 6625: /api/ai/image-edit: edit a product photo with words (Google Gemini «Nano Banana»; needs GEMINI_API_KEY)
- 6676: router
- 6677: catalogue for the WhatsApp bot (and any other app): products with real photos, prices and links
- 6788: SEO: every product / category page gets its own title, description, link and structured data
- 7038: (v853) نسخة احتياطية كل يوم: الجملة، الطلبات، الحسابات، الفرعين، المنتجات والإعدادات
- 7640: (v856) تصليح أسماء منتجات دفعة وحدة، بعد موافقة صاحب المتجر
- 7886: مكتبة التمارين الخاصة (صاحب المتجر 21/11/2026)
- 8498: آخر الدراسات (صاحب المتجر 24/11/2026): منشورات متل فيسبوك
- 8659: صورة لكل دراسة (طلب صاحب المتجر 25/11/2026)
- 8922: صور حقيقية من Unsplash (25/11/2026، صاحب المتجر: «في صور فيها أخطاء باليدين والأصابع، جيبها جاهزة من الإنترنت»)
- 9160: لوغو المجلة بالدائرة جنب اسمها
- 9217: رئيسية صاحب المتجر بالنسخة النهائية (v872، 28/12/2026)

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
- 3255: مكتبة التمارين الخاصة (صاحب المتجر 21/11/2026)
- 3422: مراجعة توزيع العضلات (صاحب المتجر 24/11/2026): #/exlib/review
- 3436: صور النساء (صاحب المتجر 23/11/2026): #/exlib/women، لحسابو بس
- 3559: برامج التمرين (صاحب المتجر 21/11/2026): #/exlib/programs ← #/exlib/programs/<رقم>
- 3973: برنامجي: كل زبون يعمل برنامجو من تمارين المكتبة، وبيصدّرو صور أو PDF (بالصور الثابتة بدل الفيديو)
- 4125: البروفايل، التصنيف على سوريا، والتعليقات متل الفيسبوك (صاحب المتجر 18 تشرين التاني 2026)
- 4224: الجملة (1/12/2026)
- 4225: الجملة (أعيد بناؤها 1/12/2026 v481)
- 4413: (v887) الجملة ما بتوقف أبداً
- 5414: «📍 موقعي الحالي» (صاحب المتجر 6/12/2026، v552): «بس اكبس على موقعي الحالي يفتح اللوكيشن ويحفظ مكاني، حتى بالتطبيق بأي…
- 6240: search: forgiving (typos, Syrian spellings, Arabic ↔ English brand names)
- 6408: router
- 6602: صفحة الدخول
- 6653: شاشة «الحساب موقوف» (28/11/2026): لما صاحب المتجر يحظر زبون من لوحة التحكم
- 6679: (v843) «أكّد رقمك»: حساب انعمل والبوت كان طافي (account.nv). منطلب الكود مرة وحدة، والزبون ما بيتعطّل: إذا البوت لسا طا…
- 6711: بطاقة «تأكيد الاسم» (صاحب المتجر 24/11/2026): اسم وهمي ← الاسم الحقيقي + صورة الهوية
- 6834: games
- 6912: bottom bar (phones): fully configurable from the dashboard
- 6914: #/browse: a fast, app-like page with every group and section
- 7043: currency: today's rate + the visitor's switch
- 7074: chrome
- 7163: products explorer: the page blurs, the main groups pop up; picking one lifts it to the top and its sections appear
- 7267: full-screen photo viewer: swipe between photos, pinch / double-tap to zoom the photo only
- 7366: reveal animations
- 7382: boot

### مفاتيح التخزين (KV) بالسيرفر

المفتاح ← أول سطر، وكم مرة

`acct:` 643×43 · `acct:botpub` 1665×2 · `acct:linkok:` 3408×3 · `acct:lpend:` 3461×5 · `acct:otpip:` 3381×4 · `acct:otpkey` 1497×3 · `acct:otpn:` 3381×4 · `acct:otpwait:` 3191×6 · `acct:pend:` 3392×7 · `acct:recent` 2764×4 · `acct:secret` 1385×2 · `acct:secrets` 1389 · `acct:st:` 234×2 · `acct:sus1` 2939×2 · `acct:sus2` 2949×2 · `acct:wadone:` 3298 · `acct:waearly:` 3281×3 · `acct:waip:` 3273×2 · `acct:waNames5` 2770×3 · `acct:wapend:` 3036×9 · `acctid:` 2986×6 · `acctord2:` 2784×4 · `acctsus:` 2926×3 · `bak:` 7117 · `bak:pre-` 7121×22 · `bak:pre-names1:products` 7628 · `bak:pre-pages1:settings` 7751 · `bak:pre-pages2:settings` 7764 · `bak:pre-photos1:products` 7821 · `bak:qdsync-` 7871 · `ban:ips` 9975×4 · `ban:log` 9984×3 · `ban:who` 9978×6 · `bk:` 4562×4 · `bk:20` 7104 · `bk:err` 7839 · `bk:job` 7056×3 · `bk:undo:` 7094 · `bot:catsig` 6754×2 · `brb:` 3700×8 · `brcfg:cost` 3748×2 · `brcfg:staff` 3636×2 · `brj:` 4013 · `brk:` 3669×2 · `brk1:` 3835×2 · `brkg:` 3669×2 · `brl-at` 3854×2 · `brp:` 3826×8 · `brperf:` 3883×2 · `brx:` 3714×4 · `cart:` 883×4 · `cmt:tell` 987×2 · `customers` 833×9 · `dcd:ask` 4312×3 · `dcd:at` 4354×2 · `dcd:done` 4312×2 · `dcd:n` 4357×5 · `dcd:told` 4357×4 · `disc_used` 836×5 · `exlib:ar` 8077×7 · `exlib:ar_bak_import` 8360×2 · `exlib:arfail` 8183×6 · `exlib:arv` 8078×11 · `exlib:cfg` 8110×2 · `exlib:edits` 8076×5 · `exlib:f:` 7903×3 · `exlib:index` 8068×3 · `exlib:merge` 9337×3 · `exlib:pb` 9354×2 · `exlib:pcov` 4372×3 · `exlib:prog` 8266×5 · `exlib:progar` 8402 · `exlib:progarv` 8403 · `exlib:progdar` 8404 · `exlib:progdarv` 8405 · `exlib:progdfail` 8417 · `exlib:progfail` 8416 · `exlib:translation:lock` 8446×3 · `exlib:wsw` 9333×4 · `fx:usd` 4313×4 · `gds:bak` 4143×2 · `gds:cfg` 4112×2 · `gds:map` 4119×9 · `gds:show` 4185×3 · `hb:at` 7828×3 · `hits:` 2728 · `hk:done:1` 7602×2 · `img:` 1060×21 · `img:fd-` 8713×3 · `img:p` 9105×2 · `imgw:` 90×2 · `indexnow:last2` 5990×3 · `indexnow:result` 5996×2 · `ios:apps` 6203×3 · `jlogo3:` 9169×2 · `jlogo3:x:` 9171×2 · `lc:` 1342 · `lc:p:` 884 · `lc:s:` 883×2 · `likes` 1124×2 · `likes:at` 1125 · `likes:chg` 1115 · `lk:` 1114 · `locdiag:` 3103×3 · `locreq:` 3235×5 · `locres:` 3247×2 · `med:` 5265×2 · `mig:names1` 7622×2 · `mig:names1:h` 7625×2 · `mig:pages2` 7760×2 · `names:chk` 7658×2 · `names:done:` 7665 · `names:keep` 7664×3 · `note:` 9768×4 · `note:studies-all` 9199×2 · `nutri:` 9779×2 · `nutri:picq` 8732×2 · `order:` 933×3 · `orderid:` 871×6 · `ordershot:` 898×3 · `ordertg:` 6577×2 · `ordrid:` 607×2 · `pbpdf:` 9299×3 · `pimg:` 2643 · `pimg:idx` 2639×2 · `pred:ath` 2417×3 · `pred:board` 1007×8 · `pred:build` 2622×2 · `pred:cfg` 1959×6 · `pred:cp:` 1990 · `pred:errs` 2479×2 · `pred:infoerr` 2491×3 · `pred:matches` 1958×4 · `pred:me:` 1039×2 · `pred:n:` 2005 · `pred:nm` 2402×3 · `pred:pic2` 2326×4 · `pred:picks:` 1997 · `pred:pics:at` 9196×4 · `pred:sync` 2381×5 · `pred:tar` 1914×3 · `pred:wimg` 2407×3 · `pred:wn` 2435×3 · `products` 67×14 · `push:cfg` 6114×2 · `push:log` 6202×3 · `push:subs` 6115×4 · `push:vapid` 6105×2 · `qdsync:at` 7850×3 · `qdsync:last` 7854×2 · `reviews` 514×7 · `reviews:old` 1174×2 · `revs:at` 1177 · `revs:chg` 1192 · `rv:x:` 1078 · `sales` 887×4 · `settings` 197×46 · `simg:c:` 8892×3 · `soc:pts` 1007×4 · `staff` 49×4 · `stk:any` 1576×2 · `stk:due` 1577×5 · `stk:last` 1571 · `stk:lock` 1578×3 · `stkw:` 1557 · `studies:at` 8602×3 · `studies:bad` 8617×3 · `studies:err` 8608×4 · `studies:exj:` 9249×4 · `studies:ext:n` 9279×2 · `studies:idx` 8616×8 · `studies:imgs6` 9009×8 · `studies:list` 8603×2 · `studies:q` 8529×3 · `studies:seen` 8603 · `studies:ups:ok` 9051×2 · `studies:ups:rl2` 8993×2 · `studies:ups2:heal` 9012×2 · `studies:ups2:q:` 9082 · `studies:ups2:used` 9051×2 · `studies:ups2:ver` 9129×2 · `studies:wait` 8605×3 · `study:` 8644×18 · `subs` 1770×7 · `subs:seed2` 1782×2 · `subs:seed3` 1773×2 · `subs:seed4` 1775×2 · `subs:seed5` 1777×2 · `subs:tick` 1803×2 · `wadiag:` 3293×2 · `wholesale:` 4527×6 · `wholesale:adds` 4553×2 · `wholesale:aud` 4573×2 · `wholesale:bundles` 4482×2 · `wholesale:cfg` 4650×5 · `wholesale:chk` 4821×3 · `wholesale:claim:` 4921×3 · `wholesale:delph` 4330×8 · `wholesale:extkeys` 55×4 · `wholesale:extlog` 4690×4 · `wholesale:items` 784×56 · `wholesale:lastwork` 4821 · `wholesale:markup` 4489×3 · `wholesale:newsAt` 4883 · `wholesale:notifyAt` 4706×2 · `wholesale:offers` 4438×3 · `wholesale:pend` 4821×4 · `wholesale:pendAt` 5097×2 · `wholesale:phones` 4485×3 · `wholesale:pub` 4537×3 · `wholesale:redoAt` 4682×2 · `wholesale:rej:` 4924 · `wholesale:sav:` 4746 · `wholesale:sold` 877×3 · `wholesale:tomb` 4329×9 · `wholesale:trash` 1753×9 · `wholesale:wait` 4827×4 · `wholesale:walog` 5181×2 · `wholesale:waseen` 4782×2 · `wsl:` 876×4 · `yg:osm` 6476×4

### الملفات

| الملف | أسطر | شو هوي |
|---|---|---|
| `src/404.html` | 5 | الصفحة مو موجودة / KO SPORT |
| `src/_worker.js` | 10033 | KO SPORT — server code (Cloudflare Pages "advanced mode"). |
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
| `src/assets/branch.js` | 893 | KO SPORT — مبيعات الفرعين وكاشير الباركود (صاحب المتجر 24/12/2026). |
| `src/assets/cash.css` | 43 | (v838) غلاف الكاشير السريع (cash.html). الهوية من predict.html بالحرف، وتحتها أسماء متغيّرات المتجر يلي بيستعملها branch.js |
| `src/assets/cash.js` | 91 | KO SPORT — غلاف الكاشير السريع (v838، صاحب المتجر 24/12/2026: «فتح الكاشير جداً بطيء، بدي أسرع شي بالعالم»). |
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
| `src/assets/media.js` | 434 | KO SPORT media engine |
| `src/assets/packs.js` | 82 | Complete store templates ("packs"): look + behaviour + home page + conversion features, from the first visit to the order. |
| `src/assets/promo.css` | 65 | Promotional ads: popup / floating card / top banner |
| `src/assets/promo.js` | 153 | KOPromo — promotional ads set from the dashboard (popup / floating card / top banner) |
| `src/assets/pwa.js` | 158 | PWA: service worker, "install the app" bar, and push notifications |
| `src/assets/pwabar.css` | 28 | ---- PWA install / notifications bar (customisable from the dashboard) ---- |
| `src/assets/scan-worker.js` | 5 |  |
| `src/assets/store.css` | 4589 |  |
| `src/assets/store.js` | 7497 | فاتورة ${esc(o.id)} |
| `src/assets/themes.js` | 58 | 50 design templates: each one = its own layout (header, hero, cards, categories, titles, footer, sizes, spacing, |
| `tools/acorn.mjs` | 11 | acorn 8.19.2 (MIT, https://github.com/acornjs/acorn) — قارئ جافاسكربت، بيستعملو tools/lite.mjs وقت البناء بس |
| `tools/ext-test.mjs` | 139 | فحص إضافة Gemini (extension/bg.js) بلا متصفح: متصفح وموقع وGemini وهميين، والوقت أسرع 100 مرة. |
| `tools/lab-boot.mjs` | 13 | تخزين وتشغيل محلي للسيرفر، مشترك بين التجارب (tools/decide/test.mjs وtools/show/test.mjs) |
| `tools/lite.mjs` | 172 | lite.mjs — نسختين من المتجر وقت البناء (v853، تقرير الفحص رقم 32: «كل صفحة بتنزّل يلي بدها ياه بس»): |
| `tools/map.mjs` | 25 | بيحدّث الجزء التلقائي من MAP.md (بين العلامتين) من الكود نفسو: node tools/map.mjs. بيشتغل لحالو مع كل release.sh |
| `tools/race-test.mjs` | 165 | تجربة الكبسات بنفس اللحظة (25/12/2026): node tools/race-test.mjs [votes many change reviews social owner redeem fail] |
| `tools/release.sh` | 22 | رفع إصدار للموقع بأمر واحد (لأي حساب): bash tools/release.sh "رسالة commit بالإنكليزي" "سطر سجل التعديلات بالعربي" |
| `tools/where.mjs` | 15 | «وين هالشي بالكود؟»: node tools/where.mjs "كلمة من الشاشة أو من الكود" [كم سطر] |
| `tools/wscheck-test.mjs` | 39 | فحص صور الجملة قبل الحفظ (set-ed وwsCheckPics) محلياً، مع Gemini وهمي: node build.mjs && node tools/wscheck-test.mjs |

<!-- تلقائي: لهون -->
