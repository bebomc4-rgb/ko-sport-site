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
| التوقعات والتمارين والدراسات والبروفايل **بالرئيسية** (النهائي بس) | الأماكن بـ `studioHome` (store.js)، المحتوى `kohome.js` ← `homeOwn` (`/api/home/own`). الفحص: `node tools/home/test.mjs` |
| التغذية: وجبات اليوم، إضافة وتعديل الأصناف (حبة أو غرام) | `nutri` بـ `gym.js`، شباك الوجبة `mealSheet`، الشكل `.kn-*` (store.css) |
| أقسام الرئيسية بالنهائي: كل 3 بينقلبو سوا، والسهم المتحرّك تحتهن | `stFlip` (store.js)، الشكل `.st-fc` و`.st-arr` (store.css) |
| «بدها نظرتك»، أسعار بالليرة، أسئلتنا إلو | `decide.js` ← `decideApi`، القواعد `dcdScan`، الواتساب `dcdTick` |
| كاشير الفروع، باركود، لصاقات، مخزون | `branch.js` (الشاشة)، `branchApi` وكل `br…` (السيرفر). اللصاقات: [PRINTING.md](PRINTING.md) |
| مبيعات الفرعين والربح | `branchApi` ← `report`، الكلفة `brCostGet`، `brAvg` |
| شكل المتجر على جهازو (ثيمات) | `kth…` |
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
- **حفظ المنتجات:** المفرق `saveProducts`، الجملة منتج منتج `brWsEdit` أو `dcdWs`. ممنوع تكتب قائمة قديمة فوق الجديدة.
- **حقل جديد بالمنتج** ما بيطلع للزباين إلا إذا انضاف لـ `PUBLIC_FIELDS`. السعر للمسجّلين بس.
- **رابط `#/…`** بيصير `/ar/…` لحالو. صفحة جديدة: `route()` + `R_KNOWN` + `PAGES` بـ sw.js + `pageSeo` (التفاصيل بـ DESIGN.md، رقم 7).
- **المظهر من اللوحة:** إذا اللون أو الترتيب ما تغيّر بعد تعديل الكود، فهوي جاي من الإعدادات (`settings.design`).
- **نص بيطلع بمكانين:** كتير صفحات إلها نسخة من السيرفر (`ssr…`) ونسخة من store.js. عدّل التنين.
- أغلاط صارت من قبل: `HANDOFF.md` رقم 6.

<!-- تلقائي: من هون -->

من الكود يوم ko-v877. الأرقام = رقم السطر. إذا الكود تغيّر من بعدها، دوّر على اسم الدالة.

### صفحات المتجر (`src/assets/store.js`، دالة `route()`)

| الرابط | الدالة | السطر |
|---|---|---|
| `/ar` (الرئيسية) | `home` | 1125 |
| `/ar/browse` | `browse` | 6788 |
| `/ar/all` | `listing` | 1932 |
| `/ar/g` | `listing` | 1932 |
| `/ar/grp` | `grpPage` | 1267 |
| `/ar/p` | `product` | 2069 |
| `/ar/cart` | `cartView` | 5230 |
| `/ar/checkout` | `checkout` | 5467 |
| `/ar/done` | `done` | 955 |
| `/ar/search` | `search` | 6267 |
| `/ar/account` | `myOrder` `account` | 5167 · 5087 |
| `/ar/page` | `page` | 2372 |
| `/ar/games` | `gamesPage` | 6776 |
| `/ar/me` | `mePage` | 4165 |
| `/ar/rank` | `rankPage` | 5015 |
| `/ar/u` | `userPage` | 4178 |
| `/ar/predict` | `predictPage` | 2837 |
| `/ar/build` | `buildPage` | 2850 |
| `/ar/branch` | `branchPage` | 6740 |
| `/ar/goods` | `showPage` `goodsPage` | 6759 · 6752 |
| `/ar/decide` | `decidePage` | 6766 |
| `/ar/exlib` | `exlibPage` | 3331 |
| `/ar/o` | `orderPage` | 6104 |
| `/ar/idcard` | `home` `idWait` `idCard` | 1125 · 6615 · 6647 |

### لوحة التحكم (`src/admin.html` الشكل، `src/assets/admin.js` الكود)

| التبويب | الاسم | شكلو بـ admin.html | دوالو بـ admin.js |
|---|---|---|---|
| `dash` | الرئيسية | 80 | `renderDash` 173 |
| `orders` | الطلبات | 94 | `renderOrders` 1805 |
| `products` | المنتجات | 120 | `loadProducts` 1889 |
| `wholesale` | الجملة | 106 | `wsLoad` 269 |
| `collections` | المجموعات | 146 | `openSettings` 3041 |
| `customers` | العملاء | 173 | `loadCustomers` 500 |
| `bot` | المجيب K FAST | 905 | `kbotLoad` 3784 |
| `discounts` | الخصومات | 782 | `loadUsed` 923 |
| `appearance` | المظهر | 242 | `showAp` 146 · `apMobile` 117 · `apClose` 124 |
| `themes` | قوالب التصميم | 221 | `openSettings` 3041 |
| `pages` | الصفحات | 788 | `openSettings` 3041 |
| `promos` | الإعلانات الترويجية | 690 | `openSettings` 3041 |
| `push` | الإشعارات | 625 | `loadPush` 1663 |
| `reviews` | التقييمات | 211 | `loadReviews` 1742 |
| `carts` | السلّات المتروكة | 697 | `loadCarts` 980 · `loadLive` 1006 · `loadFunnel` 1024 |
| `subs` | الاشتراكات | 776 | `loadSubs` 1048 |
| `pred` | التوقعات | 710 | `max` 678 |
| `exlib` | التمارين | 714 | `loadExlib` 1075 · `progStat` 1262 · `refreshExlTranslation` 1194 |
| `reports` | التقارير | 917 | `renderReports` 670 |
| `general` | الإعدادات العامة | 794 | `loadStatus` 1409 |
| `delivery` | الشحن | 183 | `openSettings` 3041 |
| `payments` | الدفع | 200 | `openSettings` 3041 |
| `tax` | الضريبة | 841 | `openSettings` 3041 |
| `domain` | النطاق | 868 | `renderDomain` 1481 |
| `legal` | الصفحات القانونية | 885 | `renderLegal` 1433 |
| `apps` | التطبيقات | 890 | `loadStatus` 1409 · `renderBotLinks` 3795 |
| `images` | نقل الصور من Wuilt | 929 | `loadProducts` 1889 · `migStatus` 2323 |
| `staff` | الموظفون وربط المتجر | 851 | `loadStaff` 1377 · `loadStatus` 1409 |
| `dev` | أدوات المطورين | 858 | `openSettings` 3041 |

### روابط السيرفر (`src/_worker.js`، الراوتر بآخر الملف)

| الرابط | الدالة | سطرها |
|---|---|---|
| `/api/` | `resolveRole` | 42 |
| `/api/accounts` | `accountsList` | 2974 |
| `/api/accounts/idreq` | `acctIdReq` | 2963 |
| `/api/acct` | `banAlert` | 9808 |
| `/api/acct/logout` | `newKey` | 61 |
| `/api/admin/backup-download` | `backupsApi` | 6975 |
| `/api/admin/backups` | `backupsApi` | 6975 |
| `/api/admin/backups/daily` | `backupsApi` | 6975 |
| `/api/admin/backups/restore` | `backupsApi` | 6975 |
| `/api/admin/backups/restore-day` | `backupsApi` | 6975 |
| `/api/admin/products` | `getProducts` | 66 |
| `/api/admin/settings` | `getSettings` | 251 |
| `/api/ai/describe` | `aiDescribe` | 5196 |
| `/api/ai/image-edit` | `aiImageEdit` | 6501 |
| `/api/ai/spell` | `aiSpell` | 5254 |
| `/api/bans` | `bansApi` | 9802 |
| `/api/bot/job` | `botJob` | 1595 |
| `/api/bot/order` | `botOrder` | 637 |
| `/api/branch/` | `branchApi` | 3844 |
| `/api/cartlive` | `cartLiveSave` | 1304 |
| `/api/carts` | `cartSave` | 1290 |
| `/api/carts/` | `cartDelete` | 1336 |
| `/api/catalog` | `catalogApi` | 6632 |
| `/api/catalog.txt` | `catalogApi` | 6632 |
| `/api/catalog/search` | `catalogApi` | 6632 |
| `/api/coupon` | `couponCheck` | 1268 |
| `/api/customers` | `customersApi` | 3487 |
| `/api/customers/` | `customersApi` | 3487 |
| `/api/decide/` | `decideApi` | 4345 |
| `/api/diag` | `ownReq` | 952 |
| `/api/diag/purge` | `ownReq` | 952 |
| `/api/discounts/used` | `discountsUsed` | 1284 |
| `/api/exlib/` | `exlibApi` | 9108 |
| `/api/fn` | `fnApi` | 2658 |
| `/api/funnel` | `funnelApi` | 2671 |
| `/api/gallery/copy` | `galleryCopy` | 5436 |
| `/api/gallery/scan` | `galleryScan` | 5415 |
| `/api/goods/` | `goodsApi` | 4096 |
| `/api/hit` | `hitApi` | 2695 |
| `/api/hits` | `hitsApi` | 2706 |
| `/api/home/own` | `homeOwn` | 9045 |
| `/api/images` | `imageUpload` | 5114 |
| `/api/images/fetch` | `imageFetch` | 5571 |
| `/api/media` | `mediaUpload` | 5131 |
| `/api/names` | `namesApi` | 7521 |
| `/api/nutri` | `acctFromReq` | 1421 |
| `/api/order-items` | `orderItemsGet` | 6439 |
| `/api/order-thumb` | `orderThumb` | 6487 |
| `/api/pred` | `predApi` | 2467 |
| `/api/pred-pics` | `ownReq` | 952 |
| `/api/pred/` | `predApi` | 2467 |
| `/api/pred/pass` | `hmac` | 1408 |
| `/api/product-info` | `productInfo` | 535 |
| `/api/products` | `productsGet` | 507 |
| `/api/push/` | `pushApi` | 6045 |
| `/api/rate` | `fxApi` | 6182 |
| `/api/reviews` | `reviewsPost` | 1179 |
| `/api/social/` | `socialApi` | 1024 |
| `/api/staff` | `staffApi` | 3514 |
| `/api/staff/` | `staffApi` | 3514 |
| `/api/status` | `statusApi` | 3538 |
| `/api/studies` | `ownReq` | 952 |
| `/api/studies/ext-img` | `studiesExtApi` | 9058 |
| `/api/studies/ext-next` | `studiesExtApi` | 9058 |
| `/api/studies/logo` | `ownReq` | 952 |
| `/api/studies/tick` | `ownReq` | 952 |
| `/api/subs` | `subsApi` | 2716 |
| `/api/telegram-test` | `telegramTest` | 3547 |
| `/api/track` | `orderTrack` | 1254 |
| `/api/wholesale` | `wholesaleApi` | 4503 |
| `/api/wholesale/bot-add` | `wholesaleApi` | 4503 |
| `/api/wholesale/claim` | `wholesaleApi` | 4503 |
| `/api/wholesale/extkey` | `wholesaleApi` | 4503 |
| `/api/wholesale/extlog` | `wholesaleApi` | 4503 |
| `/api/wholesale/extract` | `wholesaleApi` | 4503 |
| `/api/wholesale/notify` | `wholesaleApi` | 4503 |
| `/api/wholesale/origs` | `wholesaleApi` | 4503 |
| `/api/wholesale/own` | `wholesaleApi` | 4503 |
| `/api/wholesale/queue` | `wholesaleApi` | 4503 |
| `/api/wholesale/set-ed` | `wholesaleApi` | 4503 |
| `/api/wholesale/shot` | `wholesaleApi` | 4503 |
| `/api/wholesale/stats` | `wholesaleApi` | 4503 |
| `/api/wholesale/trash` | `wholesaleApi` | 4503 |
| `/api/wholesale/work` | `wholesaleApi` | 4503 |
| `/api/wuilt/collections` | `wuiltCollections` | 5327 |
| `/api/wuilt/products` | `wuiltProducts` | 5290 |
| `/api/yg` | `ygApi` | 6411 |
| `/id/` | `idReviewPage` | 2817 |
| `/img/` | `imageGet` | 5490 |
| `/imgs/` | `imagesGet` | 5507 |
| `/map` | `getSettings` | 251 |
| `/media/` | `mediaGet` | 5143 |
| `/p/` | `productByAlias` | 7025 |
| `/pimg` | `predImg` | 2630 |
| `/predict` | `pmOk` | 6117 |
| `/products.json` | `catalogApi` | 6632 |
| `/review` | `getSettings` | 251 |

### أقسام `src/_worker.js`

- 490: /api/products
- 568: discounts: automatic ones and coupon codes (same maths in the shop)
- 598: /api/orders
- 934: simple per-visitor limits (edge cache counters)
- 970: (صاحب المتجر 25/12/2026، رقم 28) التعليق يلي فيه إهانة أو رقم أو رابط بيستنّى موافقتو، والباقي بيطلع فوراً. رأي سلبي بل…
- 987: البروفايل والنقاط والتصنيف العالمي والتعليقات (صاحب المتجر 18 تشرين التاني 2026)
- 1110: product reviews: customers write, the owner approves in the dashboard
- 1253: order tracking for customers: order number + the phone used
- 1267: coupon check from the checkout page
- 1289: abandoned carts: saved when a visitor types a phone at checkout but doesn't finish
- 1342: customers: notes, tags, blocking, manual adds and imports (orders give the rest)
- 1343: customer accounts (needed to place an order)
- 1523: «خبّرني لما يرجع» (صاحب المتجر 6/12/2026، v551)
- 1580: منتجات من الواتساب (صاحب المتجر، 10 تشرين التاني 2026)
- 1740: الاشتراكات (صاحب المتجر، 9 تشرين التاني 2026): قائمة بلوحة التحكم + تذكير عالواتساب قبل التجديد بـ 3 أيام
- 1802: التوقعات (تجريبي، صاحب المتجر 16 تشرين التاني 2026)
- 1890: أسماء الفرق والمنتخبات والبلدان بالعربي (صاحب المتجر 25/12/2026، رقم 23)
- 1967: جوايز التوقعات (صاحب المتجر، 16 تشرين التاني 2026: ربحو بالقطعة 40% وتحت)
- 2277: ألعاب إلكترونية: PandaScore (CS2، VALORANT، EA FC). الخطة المجانية: المواعيد والنتايج ولوغوهات الفرق
- 2652: (16/12/2026) وين عم يوقف الزبون — صاحب المتجر: «ضيف العدّاد المجاني»
- 2684: views: how many times customers opened each product / section (صاحب المتجر، 16 تشرين التاني 2026)
- 2763: طلباتي: قائمة طلبات الزبون محفوظة بحسابو (acctord:<phone> = مفاتيح الطلبات، الأحدث أول)
- 2986: التسجيل والدخول بالواتساب (مساعدات لـ acctApi)
- 3513: staff accounts (owner only)
- 3596: /api/images
- 3598: مبيعات الفرعين + كاشير الباركود (24/12/2026، v827)
- 3695: الباركودات من الكاشير (v833، صاحب المتجر 24/12/2026): منتج بلا باركود، بضاعة وصلت (لون وقياس وعدد)، ومنتج جديد من صورة
- 3725: الكلفة ومتوسطها (v840، صاحب المتجر 24/12/2026: «إذا ضفت كمية جديدة وحصّلتها بسعر أقل، اجمع كل الكمية وقسّمها على عدد ال…
- 3830: أخبار الفرعين لصاحب المتجر (25/12/2026)
- 4086: فرز البضاعة (24/12/2026، v839)
- 4147: عرض قسم من الجملة للزباين (v868، صاحب المتجر 27/12/2026: «كلشي بهالقسم زيد عليه 10% مربح واعرضو للزباين لما قلك»)
- 4218: «بدها نظرتك» (v864، صاحب المتجر 26/12/2026: «كلشي هيك خربطة أو ما عرفتو حطو بقائمة مخصصة بالموقع وعطيني تنبيه واتس وأنا…
- 4394: الجملة (1/12/2026، صاحب المتجر: «صفحة خاصة للجملة… هلق ما بدي ياها تظهر غير لرقم 0938986875»)
- 5127: /api/media: uploaded songs and videos
- 5194: /api/ai/describe: product description + specs written by Cloudflare Workers AI
- 5244: /api/ai/spell: spelling mistakes only (the Syrian dialect stays as it is)
- 5285: /api/gallery: extra product photos from the old Wuilt pages
- 5775: colour engine: every surface has its own background + text, and text is never allowed to vanish
- 5956: Web Push notifications (VAPID + RFC 8291 aes128gcm, WebCrypto only — free, no 3rd-party service)
- 6144: dollar → Syrian pound (new) rate, read from sp-today.com and kept in KV
- 6194: the order as a message (Telegram): name / phone / where to / the order (+ link) / totals / note
- 6237: يلا غو: أجرة التوصيل التقريبية من ساحة قدسيا (صاحب المتجر، 6 تشرين التاني 2026)
- 6500: /api/ai/image-edit: edit a product photo with words (Google Gemini «Nano Banana»; needs GEMINI_API_KEY)
- 6551: router
- 6552: catalogue for the WhatsApp bot (and any other app): products with real photos, prices and links
- 6663: SEO: every product / category page gets its own title, description, link and structured data
- 6913: (v853) نسخة احتياطية كل يوم: الجملة، الطلبات، الحسابات، الفرعين، المنتجات والإعدادات
- 7515: (v856) تصليح أسماء منتجات دفعة وحدة، بعد موافقة صاحب المتجر
- 7759: مكتبة التمارين الخاصة (صاحب المتجر 21/11/2026)
- 8371: آخر الدراسات (صاحب المتجر 24/11/2026): منشورات متل فيسبوك
- 8532: صورة لكل دراسة (طلب صاحب المتجر 25/11/2026)
- 8765: صور حقيقية من Unsplash (25/11/2026، صاحب المتجر: «في صور فيها أخطاء باليدين والأصابع، جيبها جاهزة من الإنترنت»)
- 8980: لوغو المجلة بالدائرة جنب اسمها
- 9037: رئيسية صاحب المتجر بالنسخة النهائية (v872، 28/12/2026)

### أقسام `src/assets/store.js`

- 25: helpers
- 166: cart
- 267: settings
- 291: colour engine: every surface has its own background + text, and text is never allowed to vanish
- 354: clean addresses: /ar/cart instead of #/cart
- 375: زر الرجوع = خطوة وحدة لورا (21/11/2026)
- 595: data
- 643: views
- 692: home page: sections chosen in the dashboard
- 710: conversion helpers (all real data: the cart, the shipping threshold, the owner's own texts)
- 1883: bottom sheet (filter, sort, write a review)
- 1908: filters: brand, size, colour (read from the product names and options)
- 2339: "my account": orders made on this device + tracking by order number and phone
- 2380: customer account (needed before ordering)
- 3221: مكتبة التمارين الخاصة (صاحب المتجر 21/11/2026)
- 3388: مراجعة توزيع العضلات (صاحب المتجر 24/11/2026): #/exlib/review
- 3402: صور النساء (صاحب المتجر 23/11/2026): #/exlib/women، لحسابو بس
- 3525: برامج التمرين (صاحب المتجر 21/11/2026): #/exlib/programs ← #/exlib/programs/<رقم>
- 3939: برنامجي: كل زبون يعمل برنامجو من تمارين المكتبة، وبيصدّرو صور أو PDF (بالصور الثابتة بدل الفيديو)
- 4091: البروفايل، التصنيف العالمي، والتعليقات متل الفيسبوك (صاحب المتجر 18 تشرين التاني 2026)
- 4196: الجملة (1/12/2026)
- 4197: الجملة (أعيد بناؤها 1/12/2026 v481)
- 5287: «📍 موقعي الحالي» (صاحب المتجر 6/12/2026، v552): «بس اكبس على موقعي الحالي يفتح اللوكيشن ويحفظ مكاني، حتى بالتطبيق بأي…
- 6113: search: forgiving (typos, Syrian spellings, Arabic ↔ English brand names)
- 6281: router
- 6475: صفحة الدخول
- 6526: شاشة «الحساب موقوف» (28/11/2026): لما صاحب المتجر يحظر زبون من لوحة التحكم
- 6552: (v843) «أكّد رقمك»: حساب انعمل والبوت كان طافي (account.nv). منطلب الكود مرة وحدة، والزبون ما بيتعطّل: إذا البوت لسا طا…
- 6584: بطاقة «تأكيد الاسم» (صاحب المتجر 24/11/2026): اسم وهمي ← الاسم الحقيقي + صورة الهوية
- 6707: games
- 6785: bottom bar (phones): fully configurable from the dashboard
- 6787: #/browse: a fast, app-like page with every group and section
- 6914: currency: today's rate + the visitor's switch
- 6945: chrome
- 7034: products explorer: the page blurs, the main groups pop up; picking one lifts it to the top and its sections appear
- 7138: full-screen photo viewer: swipe between photos, pinch / double-tap to zoom the photo only
- 7237: reveal animations
- 7253: boot

### مفاتيح التخزين (KV) بالسيرفر

المفتاح ← أول سطر، وكم مرة

`acct:` 642×43 · `acct:botpub` 1648×2 · `acct:linkok:` 3391×3 · `acct:lpend:` 3444×5 · `acct:otpip:` 3364×4 · `acct:otpkey` 1480×3 · `acct:otpn:` 3364×4 · `acct:otpwait:` 3174×6 · `acct:pend:` 3375×7 · `acct:recent` 2747×4 · `acct:secret` 1368×2 · `acct:secrets` 1372 · `acct:st:` 234×2 · `acct:sus1` 2922×2 · `acct:sus2` 2932×2 · `acct:wadone:` 3281 · `acct:waearly:` 3264×3 · `acct:waip:` 3256×2 · `acct:waNames5` 2753×3 · `acct:wapend:` 3019×9 · `acctid:` 2969×6 · `acctord2:` 2767×4 · `acctsus:` 2909×3 · `bak:` 6992 · `bak:pre-` 6996×22 · `bak:pre-names1:products` 7503 · `bak:pre-pages1:settings` 7626 · `bak:pre-pages2:settings` 7639 · `bak:pre-photos1:products` 7696 · `bak:qdsync-` 7744 · `ban:ips` 9792×4 · `ban:log` 9801×3 · `ban:who` 9795×6 · `bk:` 6944×3 · `bk:20` 6979 · `bk:err` 7713 · `bk:job` 6931×3 · `bk:undo:` 6969 · `bot:catsig` 6629×2 · `brb:` 3683×8 · `brcfg:cost` 3731×2 · `brcfg:staff` 3619×2 · `brj:` 3996 · `brk:` 3652×2 · `brk1:` 3818×2 · `brkg:` 3652×2 · `brl-at` 3837×2 · `brp:` 3809×8 · `brperf:` 3866×2 · `brx:` 3697×4 · `cart:` 879×4 · `cmt:tell` 983×2 · `customers` 829×9 · `dcd:ask` 4295×3 · `dcd:at` 4337×2 · `dcd:done` 4295×2 · `dcd:n` 4340×5 · `dcd:told` 4340×4 · `disc_used` 832×5 · `exlib:ar` 7950×7 · `exlib:ar_bak_import` 8233×2 · `exlib:arfail` 8056×6 · `exlib:arv` 7951×11 · `exlib:cfg` 7983×2 · `exlib:edits` 7949×5 · `exlib:f:` 7776×3 · `exlib:index` 7941×3 · `exlib:merge` 9160×3 · `exlib:pb` 9177×2 · `exlib:pcov` 4355×3 · `exlib:prog` 8139×5 · `exlib:progar` 8275 · `exlib:progarv` 8276 · `exlib:progdar` 8277 · `exlib:progdarv` 8278 · `exlib:progdfail` 8290 · `exlib:progfail` 8289 · `exlib:translation:lock` 8319×3 · `exlib:wsw` 9156×4 · `fx:usd` 4296×4 · `gds:bak` 4126×2 · `gds:cfg` 4095×2 · `gds:map` 4102×7 · `gds:show` 4168×3 · `hb:at` 7703×3 · `hits:` 2711 · `hk:done:1` 7477×2 · `img:` 1053×21 · `img:p` 8925×2 · `imgw:` 90×2 · `indexnow:last2` 5865×3 · `indexnow:result` 5871×2 · `ios:apps` 6078×3 · `jlogo3:` 8989×2 · `jlogo3:x:` 8991×2 · `lc:` 1325 · `lc:p:` 880 · `lc:s:` 879×2 · `locdiag:` 3086×3 · `locreq:` 3218×5 · `locres:` 3230×2 · `med:` 5140×2 · `mig:names1` 7497×2 · `mig:names1:h` 7500×2 · `mig:pages2` 7635×2 · `names:chk` 7533×2 · `names:done:` 7540 · `names:keep` 7539×3 · `note:` 9591×4 · `note:studies-all` 9019×2 · `nutri:` 9601×2 · `order:` 929×3 · `orderid:` 867×6 · `ordershot:` 894×3 · `ordertg:` 6452×2 · `ordrid:` 606×2 · `pbpdf:` 9122×3 · `pimg:` 2626 · `pimg:idx` 2622×2 · `pred:ath` 2400×3 · `pred:board` 1003×8 · `pred:build` 2605×2 · `pred:cfg` 1942×6 · `pred:cp:` 1973 · `pred:errs` 2462×2 · `pred:infoerr` 2474×3 · `pred:matches` 1941×4 · `pred:me:` 1032×2 · `pred:n:` 1988 · `pred:nm` 2385×3 · `pred:pic2` 2309×4 · `pred:picks:` 1980 · `pred:pics:at` 9016×4 · `pred:sync` 2364×5 · `pred:tar` 1897×3 · `pred:wimg` 2390×3 · `pred:wn` 2418×3 · `products` 67×14 · `push:cfg` 5989×2 · `push:log` 6077×3 · `push:subs` 5990×4 · `push:vapid` 5980×2 · `qdsync:at` 7723×3 · `qdsync:last` 7727×2 · `reviews` 514×7 · `reviews:old` 1156×2 · `revs:at` 1159 · `revs:chg` 1174 · `rv:x:` 1084 · `sales` 512×5 · `settings` 197×46 · `simg:c:` 8735×3 · `soc:pts` 1003×4 · `staff` 49×4 · `stk:any` 1559×2 · `stk:due` 1560×5 · `stk:last` 1554 · `stk:lock` 1561×3 · `stkw:` 1540 · `studies:at` 8475×3 · `studies:bad` 8490×3 · `studies:err` 8481×4 · `studies:exj:` 9072×4 · `studies:ext:n` 9102×2 · `studies:idx` 8489×8 · `studies:imgs6` 8840×7 · `studies:list` 8476×2 · `studies:q` 8402×3 · `studies:seen` 8476 · `studies:ups:ok` 8871×2 · `studies:ups:rl2` 8824×2 · `studies:ups2:fail2` 8840 · `studies:ups2:fail3` 8840×5 · `studies:ups2:q:` 8902 · `studies:ups2:used` 8871×2 · `studies:ups2:ver` 8949×2 · `studies:wait` 8478×3 · `study:` 8517×17 · `subs` 1753×7 · `subs:seed2` 1765×2 · `subs:seed3` 1756×2 · `subs:seed4` 1758×2 · `subs:seed5` 1760×2 · `subs:tick` 1786×2 · `wadiag:` 3276×2 · `wholesale:` 4510×5 · `wholesale:bundles` 4444×2 · `wholesale:cfg` 4535×5 · `wholesale:chk` 4703×3 · `wholesale:claim:` 4802×3 · `wholesale:delph` 4313×7 · `wholesale:extkeys` 55×4 · `wholesale:extlog` 4573×4 · `wholesale:items` 783×51 · `wholesale:lastwork` 4703 · `wholesale:markup` 4451×3 · `wholesale:newsAt` 4764 · `wholesale:notifyAt` 4589×2 · `wholesale:offers` 4417×3 · `wholesale:pend` 4703×4 · `wholesale:pendAt` 4972×2 · `wholesale:phones` 4447×2 · `wholesale:redoAt` 4565×2 · `wholesale:rej:` 4805 · `wholesale:sav:` 4629 · `wholesale:sold` 873×3 · `wholesale:tomb` 4312×8 · `wholesale:trash` 1736×8 · `wholesale:wait` 4709×4 · `wholesale:walog` 5056×2 · `wholesale:waseen` 4665×2 · `wsl:` 872×4 · `yg:osm` 6351×4

### الملفات

| الملف | أسطر | شو هوي |
|---|---|---|
| `src/404.html` | 5 | الصفحة مو موجودة / KO SPORT |
| `src/_worker.js` | 9850 | KO SPORT — server code (Cloudflare Pages "advanced mode"). |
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
| `src/sw.js` | 209 | KO SPORT service worker — fast repeat visits + offline fallback. |
| `src/teams-ar.txt` | 1406 | أسماء الفرق والمنتخبات والبلدان والمدن بالعربي لقسم التوقعات (صاحب المتجر 25/12/2026، رقم 23): الاسم الإنكليزي متل ما بيجي من الم… |
| `src/assets/admin.css` | 1172 |  |
| `src/assets/admin.js` | 4145 |  |
| `src/assets/branch.js` | 893 | KO SPORT — مبيعات الفرعين وكاشير الباركود (صاحب المتجر 24/12/2026). |
| `src/assets/cash.css` | 43 | (v838) غلاف الكاشير السريع (cash.html). الهوية من predict.html بالحرف، وتحتها أسماء متغيّرات المتجر يلي بيستعملها branch.js |
| `src/assets/cash.js` | 91 | KO SPORT — غلاف الكاشير السريع (v838، صاحب المتجر 24/12/2026: «فتح الكاشير جداً بطيء، بدي أسرع شي بالعالم»). |
| `src/assets/decide.js` | 118 | KO SPORT — «بدها نظرتك» (صاحب المتجر 26/12/2026: «كلشي هيك خربطة أو ما عرفتو حطو بقائمة مخصصة بالموقع وعطيني تنبيه واتس وأنا بشوف… |
| `src/assets/exlib.js` | 288 | أيقونات مكتبة التمارين (21/11/2026): مجسّم للعضلة المشغّلة (بتنبض بالذهبي) ورمز لكل أداة. |
| `src/assets/fx.js` | 168 | KOFx — visual effects, animated backgrounds and the dark-mode button (settings: design.fx / bgfx / darkBtn / darkDefault / darkPo… |
| `src/assets/games.css` | 31 |  |
| `src/assets/games.js` | 89 | KOGames — small games page (memory, ball tap, wheel of fortune). Configured by design.games |
| `src/assets/goods.js` | 235 | KO SPORT — فرز البضاعة (صاحب المتجر 24/12/2026: «قسم كل البضاعة يلي بالموقع، جملة مع مفرق… وانتبه الفرز بس لإلي لازم يطلع»). |
| `src/assets/gshow.js` | 148 | KO SPORT — عرض قسم من الجملة للزباين (صاحب المتجر 27/12/2026: زيد عليه مربح واعرضو للزباين لما قلك). |
| `src/assets/gym.js` | 471 | قسم التمرين (صاحب المتجر 24/11/2026): مجسّم العضلات، التنين الأسود (المدرّب)، آخر الدراسات، والتغذية. |
| `src/assets/imgstudio.js` | 141 | KOStudio — product photo studio in the dashboard: |
| `src/assets/kohome.js` | 145 | KO SPORT — أقسام صاحب المتجر بالرئيسية (28/12/2026: «كلشي بحسابي تبع توقعات وتمرين وهالقصص كلا حطا بالواجهة الرئيسية بشكل احترافي… |
| `src/assets/media.js` | 434 | KO SPORT media engine |
| `src/assets/packs.js` | 82 | Complete store templates ("packs"): look + behaviour + home page + conversion features, from the first visit to the order. |
| `src/assets/promo.css` | 65 | Promotional ads: popup / floating card / top banner |
| `src/assets/promo.js` | 153 | KOPromo — promotional ads set from the dashboard (popup / floating card / top banner) |
| `src/assets/pwa.js` | 158 | PWA: service worker, "install the app" bar, and push notifications |
| `src/assets/pwabar.css` | 28 | ---- PWA install / notifications bar (customisable from the dashboard) ---- |
| `src/assets/scan-worker.js` | 5 |  |
| `src/assets/store.css` | 4568 |  |
| `src/assets/store.js` | 7368 | فاتورة ${esc(o.id)} |
| `src/assets/themes.js` | 58 | 50 design templates: each one = its own layout (header, hero, cards, categories, titles, footer, sizes, spacing, |
| `tools/acorn.mjs` | 11 | acorn 8.19.2 (MIT, https://github.com/acornjs/acorn) — قارئ جافاسكربت، بيستعملو tools/lite.mjs وقت البناء بس |
| `tools/ext-test.mjs` | 136 | فحص إضافة Gemini (extension/bg.js) بلا متصفح: متصفح وموقع وGemini وهميين، والوقت أسرع 100 مرة. |
| `tools/lab-boot.mjs` | 13 | تخزين وتشغيل محلي للسيرفر، مشترك بين التجارب (tools/decide/test.mjs وtools/show/test.mjs) |
| `tools/lite.mjs` | 157 | lite.mjs — نسختين من المتجر وقت البناء (v853، تقرير الفحص رقم 32: «كل صفحة بتنزّل يلي بدها ياه بس»): |
| `tools/map.mjs` | 25 | بيحدّث الجزء التلقائي من MAP.md (بين العلامتين) من الكود نفسو: node tools/map.mjs. بيشتغل لحالو مع كل release.sh |
| `tools/race-test.mjs` | 165 | تجربة الكبسات بنفس اللحظة (25/12/2026): node tools/race-test.mjs [votes many change reviews social owner redeem fail] |
| `tools/release.sh` | 22 | رفع إصدار للموقع بأمر واحد (لأي حساب): bash tools/release.sh "رسالة commit بالإنكليزي" "سطر سجل التعديلات بالعربي" |
| `tools/where.mjs` | 15 | «وين هالشي بالكود؟»: node tools/where.mjs "كلمة من الشاشة أو من الكود" [كم سطر] |
| `tools/wscheck-test.mjs` | 39 | فحص صور الجملة قبل الحفظ (set-ed وwsCheckPics) محلياً، مع Gemini وهمي: node build.mjs && node tools/wscheck-test.mjs |

<!-- تلقائي: لهون -->
