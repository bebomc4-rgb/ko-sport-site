// أصناف التغذية الزيادة، والكوكتيلات، والوجبات الجاهزة (صاحب المتجر 28/12/2026: «ضيف أكلات أكتر من هيك بكتير وكوكتيلات ووجبات جاهزة»).
// بيتحمّل مع صفحة التغذية بس (gym.js). كل سطر: مفتاح|اسم|كلمات بحث|سعرات|بروتين|كربو|دهون (لكل 100 غ)|الحصة|كم غرام. المفتاح محفوظ بيوميات الزبون: ممنوع يتغيّر أو ينمسح.
// صورة الصنف: src/assets/food/<المفتاح>.webp، ومصدرها بـ foods-src.json. old = أرقام FOODS القديمة بـ gym.js حسب القسم
window.KOFood = {
  cats: [["cooked", "طبخات"], ["grain", "رز وبرغل ومعكرونة"], ["meat", "لحمة ودجاج"], ["fish", "سمك"], ["dairy", "بيض وألبان"], ["bread", "خبز ومعجنات"], ["legume", "بقوليات"], ["salad", "سلطات ومقبلات"], ["soup", "شوربات"], ["fast", "سندويش وأكل سريع"], ["veg", "خضار"], ["fruit", "فواكه"], ["nut", "مكسرات"], ["sweet", "حلويات"], ["drink", "مشروبات"], ["supp", "مكمّلات"], ["sauce", "زيوت وصلصات"]],
  old: {cooked: "18 23 24 27 28 29 30 88 89", grain: "4 5 6 7 8 9", meat: "35 36 37 38 39 40 41 42 43 113", fish: "44 45 46 47 48", dairy: "49 50 51 52 53 54 55 56 57 58 59 60", bread: "0 1 2 3 32 33 34", legume: "13 14 15 16 19 31", salad: "25 26 61 83", soup: "17 90", fast: "20 21 22 111 112", veg: "10 11 12 80 81 82 84 85 86 87", fruit: "69 70 71 72 73 74 75 76 77 78 79", nut: "64 65 66 67 68", sweet: "96 97 98 99 100 101 102 103 104 105", drink: "91 92 93 94 95", supp: "106 107 108 109 110", sauce: "62 63 114 115"},
  add: {
    cooked: `
maqluba|مقلوبة|maqluba|160|7|19|6|صحن|350
kiblab|كبة لبنية|kibbeh labaniyeh|140|7|13|7|صحن|350
kibgr|كبة مشوية|grilled kibbeh|240|13|19|12.5|قرص|120
shakri|شاكرية|shakriyeh لبن إمّو|115|8|5|7|صحن|350
musakhan|مسخّن|musakhan|240|12|22|12|قطعة|250
kofta|كفتة بالصينية|kofta tray|190|11|7|13|قطعة|200
dawood|داوود باشا|dawood basha meatballs|165|9|8|11|صحن|250
cherryk|كباب كرز|cherry kebab|215|13|14|12|صحن|250
ouzi|أوزي|ouzi صرّة|210|9|23|9|قطعة|250
mandi|مندي دجاج|mandi|170|10|20|5.5|صحن|400
biryani|برياني دجاج|chicken biryani|165|8.5|21|5|صحن|350
chpot|دجاج بالفرن مع بطاطا|baked chicken potato صينية|150|11|10|7.5|صحن|350
sayad|صيّادية|sayadieh رز وسمك|160|10|20|4.5|صحن|350
beefst|يخنة لحمة|beef stew|105|9|6|5|صحن|300
curry|دجاج بالكاري|chicken curry|130|12|5|7|صحن|300
chcream|دجاج بالكريمة والفطر|creamy mushroom chicken|155|14|4|9.5|صحن|250
beanst|فاصوليا بالبندورة|bean stew يخنة|95|5|13|2.8|صحن|300
harak|حراق إصبعو|harak osbao|150|6|23|4|صحن|250
kibraw|كبة نية|kibbeh nayyeh|155|14|13|5|صحن صغير|120
loubieh|لوبية بزيت|loubieh green beans لوبيا فاصوليا خضرا|90|2|8|5.8|صحن|250
greenbm|فاصوليا خضرا باللحمة|green beans with meat يخنة|85|5|7|4.5|صحن|300
peast|يخنة بازلا باللحمة|pea stew بازيلا|95|5.5|10|4|صحن|300
potst|يخنة بطاطا باللحمة|potato stew|95|5|10|4|صحن|300
spinst|يخنة سبانخ باللحمة|spinach stew|85|5.5|5|5|صحن|300
mfarak|مفركة كوسا باللحمة|mfarakeh zucchini|110|6|6|7|صحن|250
moussaka|مسقّعة|moussaka بيتنجان|110|3|9|7.5|صحن|250
tabbakh|طبّاخ روحو|ratatouille خضرة|60|1.6|7|3.2|صحن|300
sheikhm|شيخ المحشي|sheikh al mahshi|120|6|8|7.5|صحن|300
mahegg|محشي باذنجان|stuffed eggplant بيتنجان|110|4.5|14|4.5|حبة|130
mahpep|محشي فليفلة|stuffed peppers|105|4.5|14|4|حبة|180
mahcab|محشي ملفوف|cabbage rolls يبرق|115|4.5|15|4.5|5 أصابع|150
shishb|شيش برك|shish barak|135|7|15|5|صحن|300`,
    grain: `
ricev|رز بشعيرية|vermicelli rice شعرية|155|3|29|2.8|صحن|200
riceb|رز أسمر مطبوخ|brown rice|123|2.7|26|1|صحن|200
ricepea|رز ببازلا|rice with peas بازيلا|145|4|26|3|صحن|300
ricefr|رز مقلي بالخضرة|fried rice صيني|165|4.5|26|4.5|صحن|250
bulgurt|برغل ببندورة|bulgur tomato pilaf|125|3|21|3.2|صحن|250
quinoa|كينوا مطبوخة|quinoa|120|4.4|21|1.9|كاسة|185
couscous|كسكس|couscous|112|3.8|23|0.2|كاسة|160
pastared|معكرونة بصلصة حمرا|pasta tomato sauce سباغيتي مكرونة|135|4.5|24|2.5|صحن|300
bolog|معكرونة بولونيز (لحمة)|bolognese سباغيتي مكرونة|150|8|17|5.5|صحن|300
bechamel|معكرونة بالبشاميل|bechamel pasta مكرونة|175|8|17|8.5|قطعة|250
alfredo|فيتوتشيني ألفريدو|alfredo معكرونة مكرونة|205|6.5|19|11.5|صحن|300
macch|معكرونة وجبنة|mac and cheese مكرونة|165|7|19|6.5|صحن|250
lasagna|لازانيا|lasagna|150|9|13|7|قطعة|250
pastaw|معكرونة قمح كامل|wholewheat pasta أسمر|149|6|30|1.7|صحن|200
indomie|إندومي (كيس)|instant noodles نودلز شعيرية سريعة|455|9|63|18.5|كيس|75
noodles|نودلز بالخضرة|stir fried noodles|130|4|20|4|صحن|300
sushi|سوشي|sushi|145|5.5|26|2|6 قطع|180`,
    meat: `
roastch|فروج مشوي|roast chicken دجاج فحم|239|27|0|14|ربع فروج|180
boilch|صدر دجاج مسلوق|boiled chicken breast|150|30|0|3|قطعة|150
wings|جوانح دجاج|chicken wings جناحات|254|24|1|17|4 قطع|120
nuggets|ناغتس دجاج|chicken nuggets|290|15|16|18.5|6 حبات|100
strips|كريسبي دجاج|chicken strips ستربس|275|19|15|15|قطعة|50
schnitzel|اسكالوب دجاج|schnitzel سكالوب|240|21|12|12|قطعة|150
shwch|شاورما دجاج (لحم بس)|chicken shawarma meat|195|24|2.5|10|حصة|150
shwbf|شاورما لحمة (لحم بس)|beef shawarma meat|235|22|2|15.5|حصة|150
fajita|فاهيتا دجاج|chicken fajita|130|13|6|6|صحن|250
turkey|ديك رومي مشوي|roast turkey حبش|189|29|0|7.5|حصة|120
turkeys|ديك رومي مدخّن|smoked turkey slices حبش|104|17|4|2|3 شرائح|60
gizzard|قوانص|chicken gizzards|154|30|0|2.7|حصة|120
shaqaf|شقف مشوية|shish kebab meat cubes لحمة|230|25|1|14|سيخ|90
steak|ستيك لحمة|steak|244|27|0|15|قطعة|200
chops|ريَش غنم|lamb chops|294|25|0|21.5|ريشة|70
leglamb|فخذ غنم بالفرن|roast lamb leg|258|26|0|17|حصة|150
liver|كبدة غنم|liver سودة|175|27|5|4.7|حصة|120
sujuk|سجق|sujuk نقانق|380|19|2|33|حصة|60
basturma|بسطرمة|pastirma|240|29|3|12|شريحة|15
mortad|مرتديلا|mortadella|285|14|3.5|24|شريحة|25
frank|نقانق (هوت دوغ)|frankfurter سوسيس|290|11|3|26|حبة|50`,
    fish: `
fishfr|سمك مقلي|fried fish|232|17|12|13|قطعة|150
fillet|فيليه سمك أبيض|white fish fillet هامور|105|23|0|1.2|قطعة|150
trout|سمك ترويت|trout|168|24|0|7.5|قطعة|150
mackerel|سمك إسقمري (ماكريل)|mackerel|262|24|0|18|قطعة|120
smokeds|سلمون مدخّن|smoked salmon|117|18|0|4.5|3 شرائح|60
shrimp|قريدس مسلوق أو مشوي|shrimp جمبري روبيان|99|24|0.2|0.3|10 حبات|100
shrimpf|قريدس مقلي|fried shrimp جمبري|242|21|11|12|10 حبات|120
calamari|كاليماري مقلي|fried calamari حبار|175|18|8|7.5|صحن|150
fishfing|أصابع سمك|fish fingers|238|13|21|11|4 حبات|110
fishchip|سمك وبطاطا|fish and chips|215|10|20|10.5|صحن|350`,
    dairy: `
yolk|صفار بيض|egg yolk|322|16|3.6|27|صفار|17
omelv|أومليت بالخضرة|vegetable omelette بيض عجة|140|9.5|3|10|قرص|150
omelc|أومليت بالجبنة|cheese omelette بيض عجة|215|14|2|17|قرص|150
shakshuka|شكشوكة (جظمظ)|shakshuka بيض ببندورة|95|5.5|5.5|6|صحن|250
eggpot|بيض ببطاطا|eggs and potatoes مفركة|155|6|14|8.5|صحن|250
eggsuj|بيض بالسجق|eggs with sujuk|280|16|2|23|صحن|150
halloumi|جبنة حلوم|halloumi|321|22|2|25|شريحة|30
feta|جبنة فيتا|feta|264|14|4|21|قطعة|30
mozz|جبنة موزاريلا|mozzarella|280|28|3.1|17|حصة|30
cheddar|جبنة شيدر|cheddar|402|25|1.3|33|شريحة|20
kashk|جبنة قشقوان|kashkaval|380|25|1.5|31|شريحة|30
braided|جبنة مشلّلة|braided string cheese مجدولة|320|22|2|25|جدلة|40
shank|شنكليش|shanklish سوركة|250|22|5|16|قطعة|40
parmesan|جبنة بارميزان|parmesan|431|38|4|29|ملعقة كبيرة|5
triangle|جبنة مثلثات|cream cheese triangles كيري|235|9|6|19.5|مثلث|17
creamch|جبنة كريمية|cream cheese فيلادلفيا|342|6|4|34|ملعقة كبيرة|15
ashta|قشطة|ashta clotted cream قيمر|200|4.5|6|18|ملعقة كبيرة|25
cream|كريمة طبخ|cooking cream|195|2.7|3.7|19|ملعقة كبيرة|15
milk2|حليب قليل الدسم|low fat milk|50|3.4|4.8|2|كاسة|240
milkp|حليب بودرة|milk powder نيدو|496|26|38|27|ملعقة كبيرة|8
condmilk|حليب مكثّف محلّى|condensed milk|321|8|54|8.7|ملعقة كبيرة|20
milkalm|حليب لوز بلا سكر|almond milk|15|0.6|0.3|1.2|كاسة|240
milksoy|حليب صويا|soy milk|43|3.3|3.5|1.8|كاسة|240
milkoat|حليب شوفان|oat milk|47|1|7.4|1.5|كاسة|240
milkchoc|حليب بالشوكولا|chocolate milk|83|3.2|10.4|3.4|كاسة|240
yogfruit|لبن بالفواكه|fruit yogurt زبادي|95|4|16|1.6|علبة|125
yoglow|لبن قليل الدسم|low fat yogurt زبادي|58|5.3|7|1|كاسة|200
yogprot|لبن بروتين (سكير)|skyr protein yogurt|62|10.5|4|0.3|علبة|170`,
    bread: `
saj|خبز صاج|saj markook مرقوق شراك|285|9|58|1.5|رغيف|80
tandoor|خبز تنور|tandoor bread|280|9|57|1.6|رغيف|100
toast|توست أبيض|white toast bread|265|9|49|3.2|شريحة|28
baguette|خبز فرنسي (باغيت)|baguette|270|9|55|1.5|قطعة|60
barleyb|خبز شعير|barley bread|250|8|49|2.5|قطعة|60
tortilla|خبز تورتيلا|tortilla wrap|305|8|50|8|رغيف|50
bun|خبز برغر|burger bun|280|9|50|4.5|خبزة|60
garlicb|خبز بالتوم|garlic bread ثوم|350|8|42|17|شريحة|35
naan|خبز نان|naan|310|9.6|51|7.5|قطعة|90
croissant|كرواسان|croissant|406|8.2|46|21|حبة|60
chocroll|كرواسان شوكولا|pain au chocolat باتيه|425|7.5|47|23|حبة|70
fmeat|فطيرة لحمة|meat fatayer فطاير|270|11|30|12|حبة|70
fspin|فطيرة سبانخ|spinach fatayer فطاير|250|6.5|32|11|حبة|60
fcheese|فطيرة جبنة|cheese fatayer فطاير|300|11|33|14|حبة|60
mmuh|مناقيش محمّرة|muhammara manakish فطيرة|300|6.5|40|13|قطعة|110
lahmacun|لحم بعجين|lahmacun لحمة بعجين|230|10|29|8|قطعة|130
borek|بوريك جبنة|borek burek برك|330|10|28|20|قطعة|100
samosa|سمبوسك لحمة|samosa sambousek سمبوسة|300|9|28|17|حبة|35
samcheese|سمبوسك جبنة|cheese sambousek سمبوسة رقاقات|320|10|28|19|حبة|30
arayes|عرايس لحمة|arayes|290|15|22|16|قطعة|90
maarouk|معروك|maarouk sweet bread|320|8|55|8|قرص|100
rusk|قرشلّة (بقسماط)|rusk بقصمات|407|11|73|7.5|حبة|10
cornf|كورن فليكس|corn flakes|357|7.5|80|0.4|كاسة|30
granola|غرانولا|granola|470|10|62|20|نص كاسة|45
muesli|موسلي|muesli|370|10|66|6|نص كاسة|45
oatmilk0|شوفان مطبوخ بحليب|oatmeal porridge|95|4|14|2.6|زبدية|250
pancake|بان كيك|pancakes|227|6.4|28|10|حبة|40
waffle|وافل|waffles|291|7.9|33|14|حبة|75
crepe|كريب سادة|crepes|220|7|28|8.5|حبة|70
frtoast|فرنش توست|french toast|229|7.7|25|11|شريحة|65`,
    legume: `
msabbaha|مسبّحة|msabbaha حمص|170|7|17|9|صحن|200
foulo|فول بزيت|foul olive oil|135|7|16|5|صحن|250
foult|فول بلبن وطحينة|foul tahini لبن|150|7.5|16|6.5|صحن|250
fattehm|فتة باللحمة|fatteh with meat|210|10|18|11|صحن|300
balila|بليلة (حمص بكمّون)|balila|155|8|25|3|كاسة|200
kidney|فاصوليا حمرا مسلوقة|kidney beans|127|8.7|22.8|0.5|كاسة|170
whiteb|فاصوليا بيضا مسلوقة|white beans|139|9.7|25|0.4|كاسة|170
lupin|ترمس|lupini beans|119|15.6|9.9|2.9|كاسة|165
peas|بازلا مسلوقة|peas بازيلا|84|5.4|15.6|0.4|كاسة|160
edamame|إدمامي (صويا خضرا)|edamame|121|12|9|5|كاسة|155
tofu|توفو|tofu|76|8|1.9|4.5|قطعة|120`,
    salad: `
greens|سلطة خضرا بزيت|green salad oil|75|1.1|4.5|6|صحن|200
arabs|سلطة عربية ناعمة|arabic salad|60|1.1|5|4.2|صحن|200
greeks|سلطة يونانية|greek salad|105|3.5|5|8|صحن|250
caesar|سلطة سيزر|caesar salad|160|5|7|12.5|صحن|200
caesarch|سلطة سيزر بالدجاج|chicken caesar salad|155|12|6|9.5|صحن|300
tunas|سلطة تونة|tuna salad|130|12|5|7|صحن|250
russians|سلطة روسية|olivier salad|180|4|11|13.5|صحن|200
potatos|سلطة بطاطا|potato salad|130|2|15|7|صحن|200
coleslaw|سلطة ملفوف (كول سلو)|coleslaw|150|1|13|11|صحن صغير|120
beets|سلطة شوندر|beet salad شمندر|80|1.6|9|4.3|صحن|150
arugs|سلطة جرجير|arugula salad|85|2.3|4|7|صحن|120
quinoas|سلطة كينوا|quinoa salad|130|4|17|5|صحن|200
pastas|سلطة معكرونة|pasta salad مكرونة|180|5|21|8.5|صحن|200
cacik|لبن وخيار|cacik yogurt cucumber|50|3|4|2.4|صحن|200
mutabbal|متبّل باذنجان|mutabbal بيتنجان|130|3|8|10|صحن صغير|120
babagh|بابا غنوج|baba ghanoush بيتنجان|95|1.8|8|6.5|صحن صغير|120
muham|محمّرة|muhammara|290|5|20|21.5|ملعقتين كبار|40
makdous|مكدوس|makdous|290|4.5|8|27|حبة|40
toum|تومية|toum garlic sauce ثومية|600|1|8|63|ملعقة كبيرة|15
guac|غواكامولي|guacamole أفوكادو|157|2|8.5|14.5|ملعقتين كبار|40`,
    soup: `
vegsoup|شوربة خضرة|vegetable soup|38|1.3|6|0.9|زبدية|300
mushsoup|شوربة فطر بالكريمة|mushroom soup|65|1.7|5.5|4.2|زبدية|300
tomsoup|شوربة بندورة|tomato soup|45|1|7.5|1.3|زبدية|300
noodsoup|شوربة دجاج بشعيرية|chicken noodle soup شعرية|50|3.5|5.5|1.5|زبدية|300
cornsoup|شوربة ذرة|corn soup درة|60|2.5|9|1.6|زبدية|300
onsoup|شوربة بصل|onion soup|45|1.5|4.5|2.3|زبدية|300
pumpsoup|شوربة يقطين|pumpkin soup قرع|45|1|6.5|1.8|زبدية|300
freeksoup|شوربة فريكة|freekeh soup|60|3.5|9|1.3|زبدية|300`,
    fast: `
friessw|سندويشة بطاطا|fries sandwich|255|5|36|10|سندويشة|220
taouksw|سندويشة شيش طاووق|shish taouk sandwich|190|13|20|6.5|سندويشة|250
kebabsw|سندويشة كباب|kebab sandwich|245|12|22|12|سندويشة|250
crispysw|سندويشة كريسبي|crispy chicken sandwich|260|12|26|12|سندويشة|230
zinger|برغر دجاج (زنجر)|chicken burger zinger|255|13|25|11.5|سندويشة|220
cheeseb|تشيز برغر|cheeseburger|265|14|22|13.5|سندويشة|210
doubleb|دبل برغر|double burger|270|16|17|15|سندويشة|290
hotdog|سندويشة هوت دوغ|hot dog نقانق|250|10|19|15|سندويشة|150
sujuksw|سندويشة سجق|sujuk sandwich|300|12|26|17|سندويشة|180
grcheese|توست جبنة|grilled cheese sandwich|330|13|29|18|سندويشة|120
club|كلوب سندويش|club sandwich|230|13|20|11|سندويشة|250
tunasw|سندويشة تونة|tuna sandwich|215|12|23|8.5|سندويشة|200
eggsw|سندويشة بيض|egg sandwich|235|11|22|11|سندويشة|180
mortsw|سندويشة مرتديلا|mortadella sandwich|260|10|28|12|سندويشة|180
labnehsw|سندويشة لبنة|labneh sandwich|250|8|33|10|سندويشة|150
zaatarsw|سندويشة زيت وزعتر|zaatar oil sandwich|380|7|41|21|سندويشة|100
wrap|راب دجاج|chicken wrap|205|13|21|7.5|سندويشة|230
doner|دونر|doner kebab sandwich|225|12|22|10|سندويشة|300
pizzam|بيتزا مارغريتا|pizza margherita جبنة|250|11|32|9|شقفة|110
pizzap|بيتزا ببروني|pepperoni pizza|290|12.5|30|13|شقفة|110
pizzav|بيتزا خضرة|vegetable pizza|235|10|30|8.5|شقفة|120
taco|تاكو|taco|215|10|20|11|حبة|100
burrito|بوريتو|burrito|200|9|24|7.5|حبة|280
nachos|ناتشوز بالجبنة|nachos|345|8|36|19|صحن|150
chfries|بطاطا بالجبنة|cheese fries|290|6.5|30|16|صحن|200`,
    veg: `
pepper|فليفلة حلوة|bell pepper فلفل|29|1|6|0.2|حبة|120
zucch|كوسا|zucchini|17|1.2|3.1|0.3|حبة|150
eggpl|باذنجان مشوي|eggplant بيتنجان|35|0.9|8|0.2|حبة|200
eggplfr|باذنجان مقلي|fried eggplant بيتنجان|190|1.5|9|17|صحن|150
caulif|زهرة|cauliflower قرنبيط|25|1.9|5|0.3|كاسة|100
cauliffr|زهرة مقلية|fried cauliflower قرنبيط|150|3|9|11.5|صحن|150
cabbage|ملفوف|cabbage|25|1.3|5.8|0.1|كاسة|90
onion|بصل|onion|40|1.1|9.3|0.1|حبة|110
sprong|بصل أخضر|spring onion|32|1.8|7.3|0.2|عرقين|30
garlic|توم|garlic ثوم|149|6.4|33|0.5|سن|3
mushroom|فطر|mushrooms|22|3.1|3.3|0.3|كاسة|70
corn|عرنوس ذرة|corn cob درة|96|3.4|21|1.5|عرنوس|150
cornc|ذرة معلّبة|canned sweet corn درة|86|2.9|18|1.2|نص كاسة|80
beet|شوندر|beetroot شمندر|44|1.7|10|0.2|حبة|80
radish|فجل|radish|16|0.7|3.4|0.1|5 حبات|50
celery|كرفس|celery|16|0.7|3|0.2|عود|40
parsley|بقدونس|parsley|36|3|6.3|0.8|نص ضمة|30
mint|نعنع|mint نعناع|44|3.3|8.4|0.7|ضمة صغيرة|15
arugula|جرجير|arugula rocket|25|2.6|3.7|0.7|ضمة|40
chard|سلق|swiss chard|19|1.8|3.7|0.2|كاسة|75
pumpkin|يقطين (قرع)|pumpkin|26|1|6.5|0.1|كاسة|120
okra|بامية خضرا|okra|33|1.9|7.5|0.2|كاسة|100
artich|أرضي شوكي|artichoke|53|2.9|12|0.3|قرص|90
aspar|هليون|asparagus|22|2.4|4.1|0.2|6 عيدان|90
cherryt|بندورة كرزية|cherry tomatoes|18|0.9|3.9|0.2|8 حبات|100
bakedp|بطاطا مشوية|baked potato|93|2.5|21|0.1|حبة|170
mashed|بطاطا مهروسة (بوريه)|mashed potatoes|113|2|17|4.2|صحن|200
batharra|بطاطا حرّة|batata harra|190|3|24|9.5|صحن|150
wedges|بطاطا ودجز|potato wedges|180|3|27|7|صحن|150
onrings|حلقات بصل مقلية|onion rings|332|4.6|38|18|6 حبات|60
grveg|خضرة مشوية|grilled vegetables|70|1.8|8|3.7|صحن|200
stveg|خضرة مسلوقة|steamed vegetables سوتيه|50|2.6|9.5|0.3|صحن|200
pickle|مخلل خيار|pickles|12|0.5|2.4|0.2|حبة|35`,
    fruit: `
kiwi|كيوي|kiwi|61|1.1|15|0.5|حبة|75
pineapple|أناناس|pineapple|50|0.5|13|0.1|شقفتين|165
mango|مانجا|mango|60|0.8|15|0.4|حبة|200
melon|شمّام (بطيخ أصفر)|cantaloupe melon|34|0.8|8|0.2|شقفة|200
cherry|كرز|cherries|63|1.1|16|0.2|كاسة|140
plum|خوخ|plum|46|0.7|11|0.3|حبة|66
peach|درّاق|peach|42|0.9|9.5|0.3|حبة|150
pear|إجاص (نجاص)|pear|57|0.4|15|0.1|حبة|178
grapefr|كريفون|grapefruit|42|0.8|11|0.1|نص حبة|125
mandarin|مندرين (يوسفي)|mandarin|53|0.8|13|0.3|حبة|88
lemon|ليمون|lemon حامض|29|1.1|9|0.3|حبة|60
blueb|توت أزرق|blueberries|57|0.7|14|0.3|كاسة|148
raspb|توت أحمر|raspberries فرامبواز|52|1.2|12|0.7|كاسة|123
mulb|توت شامي|mulberry|43|1.4|10|0.4|كاسة|140
greeng|جارنك (جانرك)|green plum|46|0.7|11|0.3|5 حبات|100
persim|كاكا|persimmon خرما|70|0.6|18|0.2|حبة|168
guava|جوافة|guava|68|2.6|14|1|حبة|100
loquat|أكيدنيا|loquat أسكدنيا|47|0.4|12|0.2|4 حبات|80
pricklyp|صبّارة|prickly pear تين شوكي|41|0.7|9.6|0.5|حبة|100
papaya|بابايا|papaya|43|0.5|11|0.3|كاسة|145
coconut|جوز هند|coconut|354|3.3|15|33|قطعة|45
quince|سفرجل|quince|57|0.4|15|0.1|حبة|92
nectar|نكتارين|nectarine|44|1.1|10.6|0.3|حبة|140
raisin|زبيب|raisins|299|3.1|79|0.5|حفنة|40
prune|خوخ مجفّف|prunes برقوق|240|2.2|64|0.4|4 حبات|35
dapricot|مشمش مجفّف|dried apricots|241|3.4|63|0.5|5 حبات|40
dfig|تين مجفّف|dried figs|249|3.3|64|0.9|3 حبات|40
frsalad|سلطة فواكه|fruit salad|57|0.7|14|0.2|كاسة|180`,
    nut: `
cashew|كاجو|cashews|553|18|30|44|حفنة|28
peanut|فستق عبيد|peanuts فول سوداني|567|26|16|49|حفنة|28
hazel|بندق|hazelnuts|628|15|17|61|حفنة|28
pine|صنوبر|pine nuts|673|14|13|68|ملعقة كبيرة|10
pumpks|بزر أبيض (قرع)|pumpkin seeds|559|30|11|49|حفنة|28
wmseed|بزر أسود (بطيخ)|watermelon seeds|557|28|15|47|حفنة|28
mixnut|مكسرات مشكّلة|mixed nuts|607|20|21|54|حفنة|30
qudama|قضامة|roasted chickpeas leblebi|380|20|58|7|حفنة|30
chestnut|كستنا مشوية|roasted chestnuts|245|3.2|53|2.2|5 حبات|45
chia|بذور شيا|chia seeds|486|17|42|31|ملعقة كبيرة|12
flax|بذور كتّان|flax seeds|534|18|29|42|ملعقة كبيرة|10
sesame|سمسم|sesame|573|18|23|50|ملعقة كبيرة|9
almondb|زبدة لوز|almond butter|614|21|19|56|ملعقة كبيرة|16`,
    sweet: `
maamdate|معمول بتمر|maamoul dates عجوة|420|6|62|17|حبة|35
maamnut|معمول بجوز أو فستق|maamoul nuts|460|7.5|54|25|حبة|35
barazek|برازق|barazek|470|9|55|24|حبة|20
ghraybeh|غريبة|ghraybeh|520|5.5|57|30|حبة|20
qatayef|قطايف بقشطة|qatayef عصافيري|250|5|38|9|حبة|45
warbat|وربات بقشطة|warbat|320|5|38|17|قطعة|80
znoud|زنود الست|znoud el sit|330|4.5|38|18|حبة|70
halawetj|حلاوة الجبن|halawet el jibn|290|7|40|12|قطعة|70
awameh|عوّامة|lokma luqaimat لقيمات|330|4|52|12|5 حبات|75
halva|حلاوة طحينية|halva|500|12|52|29|قطعة|30
lokum|راحة|turkish delight ملبن|360|0.5|89|0.2|حبة|15
qamar|قمر الدين (لفايف)|apricot leather|300|2|74|0.5|قطعة|40
ricepud|رز بحليب|rice pudding|120|3.3|20|3|صحن صغير|180
muhal|مهلبية|muhallabia|115|3|17|4|صحن صغير|180
custard|كاسترد|custard|120|3.5|17|4.3|صحن صغير|180
caramel|كريم كراميل|creme caramel|145|4|23|4.2|حبة|120
jelly|جيلي|jelly|74|1.5|17|0|كاسة|130
arabic|بوظة عربية|arabic ice cream|220|4|26|11|حصة|100
icecream|آيس كريم|ice cream بوظة|207|3.5|24|11|طابة|66
darkch|شوكولا داكنة|dark chocolate|580|7.5|46|42|مربعين|20
nutella|نوتيلا|nutella|539|6.3|57.5|31|ملعقة كبيرة|19
choccake|كيك شوكولا|chocolate cake كاتو|390|5|52|18|قطعة|90
sponge|كيك سادة|sponge cake كاتو|330|5.5|52|11|قطعة|70
cheesec|تشيز كيك|cheesecake|321|5.5|26|22|قطعة|110
brownie|براوني|brownie|440|5|55|23|قطعة|50
donut|دونات|donut|420|5|50|22|حبة|60
cookie|كوكيز|chocolate chip cookie|488|5.5|64|24|حبة|30
muffin|مافن|muffin|375|5|53|16|حبة|80
tiramisu|تيراميسو|tiramisu|290|5|28|17|قطعة|120
cinnamon|سينابون|cinnamon roll قرفة|350|5.5|52|13.5|حبة|110
applepie|فطيرة تفاح|apple pie|237|2|34|11|قطعة|125
wafer|ويفر|wafer|510|5|64|26|3 أصابع|30
teabisc|بسكويت شاي|tea biscuits|450|7|75|13|4 حبات|28
ricecake|رايس كيك|rice cakes مقرمشات رز|387|8|81|2.8|حبة|9
granbar|بار غرانولا|granola bar شوفان|450|8|65|18|قطعة|35`,
    drink: `
tea0|شاي بلا سكر|tea|1|0|0.3|0|كاسة|250
greentea|شاي أخضر|green tea|1|0.2|0|0|كاسة|250
mate|متّة بلا سكر|yerba mate|2|0.1|0.4|0|كاسة|250
zhourat|زهورات|herbal tea|1|0|0.2|0|كاسة|250
blackcof|قهوة سودا (أميركانو)|black coffee|2|0.2|0|0|كاسة|240
cappuc|كابتشينو|cappuccino|40|2.2|3.8|1.8|كاسة|240
latte|لاتيه|latte|55|3|4.6|2.8|كاسة|350
icedcof|آيس كوفي|iced coffee قهوة باردة|45|1.5|6.5|1.5|كاسة|350
hotchoc|هوت شوكليت|hot chocolate كاكاو سخن|77|3.5|10.7|2.3|كاسة|250
teamilk|شاي بحليب|milk tea|35|1.2|5|1.1|كاسة|250
lemonade|ليمون ونعنع|lemonade mint ليموناضة|46|0.1|11.5|0|كاسة|300
applej|عصير تفاح|apple juice|46|0.1|11|0.1|كاسة|240
grapej|عصير عنب|grape juice|60|0.4|15|0.1|كاسة|240
pomj|عصير رمان|pomegranate juice|54|0.2|13|0.3|كاسة|240
carrotj|عصير جزر|carrot juice|41|1|9.3|0.2|كاسة|240
mangoj|عصير مانجا|mango juice نكتار|55|0.2|13.5|0.1|كاسة|240
tamarind|تمر هندي|tamarind drink|56|0.2|14|0|كاسة|250
licorice|عرق سوس|licorice drink|20|0|5|0|كاسة|250
jallab|جلّاب|jallab|75|0.2|19|0|كاسة|250
qamarj|شراب قمر الدين|apricot drink|62|0.4|15|0.1|كاسة|250
sahlab|سحلب|sahlab salep|95|3|15|2.6|كاسة|250
coladiet|كولا بلا سكر|diet cola دايت زيرو|0|0|0|0|علبة|330
soda|سفن أب|lemon lime soda سبرايت|41|0|10.5|0|علبة|330
energy|مشروب طاقة|energy drink|45|0|11|0|علبة|250
sportsd|مشروب رياضي|sports drink إيزوتونيك|26|0|6.5|0|قنينة|500
cocow|مي جوز الهند|coconut water|19|0.7|3.7|0.2|كاسة|240
shakestr|ميلك شيك فريز|strawberry milkshake|112|3.4|18|3|كاسة|300
shakech|ميلك شيك شوكولا|chocolate milkshake|119|3|21|2.7|كاسة|300`,
    supp: `
isolate|واي آيزوليت|whey isolate|370|88|3|1|سكوب|30
plantp|بروتين نباتي|plant vegan protein|375|75|8|5|سكوب|33
collagen|كولاجين|collagen|360|90|0|0|سكوب|10
omega3|أوميغا 3|omega 3 fish oil زيت سمك|900|0|0|100|كبسولة|1`,
    sauce: `
sunoil|زيت قلي (دوّار الشمس)|sunflower oil|884|0|0|100|ملعقة كبيرة|14
cocooil|زيت جوز الهند|coconut oil|892|0|0|99|ملعقة كبيرة|14
butter|زبدة|butter|717|0.9|0.1|81|ملعقة كبيرة|14
ghee|سمنة عربية|ghee سمن|876|0.3|0|99.5|ملعقة كبيرة|13
zaatar|زعتر بسمسم|zaatar|380|12|34|22|ملعقة كبيرة|8
pomol|دبس رمان|pomegranate molasses|290|0.5|72|0.2|ملعقة كبيرة|20
datemol|دبس تمر|date molasses دبس عنب|290|1|73|0.2|ملعقة كبيرة|20
tompaste|دبس بندورة|tomato paste رب|90|4.3|19|0.5|ملعقة كبيرة|16
mustard|خردل|mustard|66|4.4|5.8|4|ملعقة صغيرة|5
soysauce|صلصة صويا|soy sauce|53|8|5|0.6|ملعقة كبيرة|16
bbq|صلصة باربكيو|bbq sauce|172|0.8|41|0.6|ملعقة كبيرة|17
ranch|صلصة رانش|ranch dressing|430|1.3|6|45|ملعقة كبيرة|15
tarator|طرطور|tarator tahini sauce طحينة|250|6|9|21.5|ملعقة كبيرة|15
vinegar|خل تفاح|apple cider vinegar|21|0|0.9|0|ملعقة كبيرة|15
cocoa|كاكاو بودرة|cocoa powder|228|20|58|14|ملعقة كبيرة|5`,
  },
  // كوكتيل: مفتاح|اسم|كلمات بحث|المقادير (مفتاح:غرام). القيم بتنحسب من المقادير، والحصة كاسة
  ck: `
ck1|كوكتيل فريز وموز بحليب|strawberry banana milk smoothie|f75:120,f70:100,f58:150,f96:10
ck2|كوكتيل أفوكادو وعسل|avocado milk smoothie|f79:100,f58:220,f96:21
ck3|كوكتيل أفوكادو بالقشطة والفستق|avocado ashta royal|f79:120,f58:150,ashta:40,f96:21,f67:10
ck4|كوكتيل مانجا|mango smoothie|mango:220,f58:100,f96:10
ck5|كوكتيل رويال (فواكه وقشطة وعسل)|royal fruit cocktail layers|f75:90,f70:70,mango:90,kiwi:40,ashta:40,f96:21,f67:8
ck6|كوكتيل موز وحليب وتمر|banana date milk|f70:120,f58:250,f69:32
ck7|كوكتيل موز وواي وزبدة فستق|protein banana peanut butter shake|f70:120,f58:250,f106:30,f64:32
ck8|كوكتيل بروتين بالشوكولا|chocolate protein shake|f106:30,f58:250,f70:80,cocoa:8
ck9|كوكتيل شوفان وموز|oat banana smoothie|f9:40,f70:120,f58:250,f96:10
ck10|كوكتيل توتيات ولبن|berry yogurt smoothie توت|blueb:70,raspb:60,f75:90,f57:120,f96:10
ck11|كوكتيل أناناس ومانجا|tropical pineapple mango|pineapple:140,mango:130,f91:100
ck12|كوكتيل برتقال وجزر|orange carrot juice|f91:170,carrotj:120
ck13|كوكتيل رمان وفريز|pomegranate strawberry|pomj:180,f75:110
ck14|كوكتيل أخضر (سبانخ وتفاح وكيوي)|green smoothie|f85:40,f71:140,kiwi:75,f80:60,lemon:15
ck15|كوكتيل كيوي وتفاح|kiwi apple smoothie|kiwi:150,f71:130,f96:10
ck16|كوكتيل بطيخ ونعنع|watermelon mint juice|f74:320,mint:4,lemon:12
ck17|كوكتيل درّاق ومشمش|peach apricot smoothie|peach:170,f76:70,f91:90
ck18|كوكتيل تمر وحليب ولوز|dates almond milk|f69:48,f58:260,f65:14
ck19|كوكتيل شوندر وجزر وتفاح|beet carrot apple juice شمندر|beet:80,carrotj:130,applej:100
ck20|كوكتيل جوافة بحليب|guava milk|guava:150,f58:150,f96:10
ck21|كوكتيل نوتيلا وموز|nutella banana shake|f70:120,f58:230,nutella:25
ck22|كوكتيل قهوة وبروتين|coffee protein shake|f106:30,blackcof:120,f58:180,f70:60
ck23|جاينر بيت (تضخيم)|homemade mass gainer|f58:400,f9:60,f70:120,f64:32,f96:21,f106:30
ck24|فخفخينا (فواكه وبوظة)|fakhfakhina fruit ice cream|frsalad:200,icecream:66,ashta:30,f96:10,f67:8
ck25|ليمون وعسل ونعنع|lemon honey mint زنجبيل|lemon:40,f96:21,mint:3,_w:240`,
  // أصناف ما لقينا إلها صورة حقيقية: السيرفر بيرسمهن مرة وحدة (nutriPicTick)، ووصف كل وحدة بـ foods-ai.json
  ai: "f2 f15 f16 f33 f40 f50 f57 f107 f108 f110 barleyb fspin fcheese mmuh samcheese ricepea pastaw balila lupin boilch shwch chops frank fishfr omelv eggpot triangle cream yogfruit arugula stveg kibgr dawood cherryk chpot loubieh greenbm peast spinst greens caesarch arugs quinoas mutabbal freeksoup friessw taouksw kebabsw crispysw sujuksw labnehsw zaatarsw almondb znoud mangoj tamarind licorice isolate plantp collagen bbq ck2 ck3 ck5 ck6 ck8 ck11 ck13 ck16 ck17 ck18 ck20 ck21 ck23 ck24",
  // وجبة جاهزة: اسم|علامات|الأصناف. b فطور، l غدا، d عشا، s سناك، p بروتين عالي، c خفيفة، g تضخيم، v بلا لحمة
  meals: `
ترويقة شامية|b|f49:100,f52:60,f0:70,f81:120,f80:120,f61:40
فول وخبز|bv|foulo:250,f0:70,f81:60,sprong:30,pickle:35
لبنة وزيت وزعتر|bv|f52:60,zaatar:8,f62:14,f0:70,f80:120
بيض مقلي وخبز أسمر|b|f51:150,f1:70,f81:120,f82:50
أومليت بروتين|bp|omelv:150,f50:99,f1:70,f80:120
شوفان بروتين|bp|f9:60,f59:250,f106:30,f70:120,f64:16
شوفان بالفواكه والجوز|bv|f9:50,f58:240,f75:100,f66:14,f96:10
شكشوكة وخبز|b|shakshuka:300,f0:70,f52:30
حمص وخبز|bv|f14:150,f0:105,pickle:35,f81:60
فتة حمص كاملة|bv|f31:350,sprong:30,radish:50
منقوشة زعتر وعيران|bv|f32:120,f60:250,f81:60
توست أفوكادو وبيض|b|f1:70,f79:100,f49:100,cherryt:50
لبن يوناني وغرانولا|bsv|f57:200,granola:45,blueb:70,f96:10
حلوم وخبز وخضرة|bdv|halloumi:60,f0:70,f80:120,f81:120
بيض بالسجق وخبز|b|eggsuj:150,f0:70,f81:60
فطور تضخيم|bg|f51:150,f9:80,f58:300,f70:120,f64:32
دجاج ورز وسلطة|lp|f37:200,f4:250,f83:200
دجاج وبطاطا حلوة وبروكلي|lpc|f37:200,f12:200,f84:150
سلمون ورز وهليون|lp|f45:180,f5:200,aspar:90
ستيك وبطاطا مشوية|lp|steak:200,bakedp:250,grveg:150
كبسة دجاج كاملة|l|f30:400,cacik:150,arabs:150
مقلوبة ولبن وسلطة|l|maqluba:400,f56:200,arabs:100
مجدرة ولبن وسلطة|lv|f18:300,f56:200,arabs:150
ملوخية ورز ودجاج|l|f89:300,ricev:200,f38:120
بامية ورز|lv|f88:300,ricev:200
فاصوليا ورز|lv|beanst:300,ricev:200
يخنة بازلا ورز|l|peast:300,ricev:200
شاكرية ورز|l|shakri:350,ricev:200
كباب وحمص وسلطة|lp|f36:200,f14:100,arabs:150,f0:70
شيش طاووق ورز وتومية|lp|f35:240,ricev:200,f83:150,toum:15
كفتة وسلطة وخبز|l|kofta:300,f83:150,f0:70
معكرونة ودجاج بصلصة حمرا|lp|pastared:300,f37:150,parmesan:10
سباغيتي بولونيز وسلطة|l|bolog:400,greens:150
محشي كوسا وورق عنب ولبن|l|f27:360,f28:100,f56:150
صحن شاورما دجاج|lp|shwch:200,f11:120,f0:70,pickle:70,toum:20
صيّادية وطرطور وسلطة|l|sayad:400,arabs:150,tarator:30
برغل ودجاج ولبن|lp|bulgurt:300,f38:150,f56:150
كبة بالصينية ولبن وخيار|l|f24:250,cacik:200,f83:150
غدا تضخيم|lgp|f4:400,f37:250,f79:100,f62:14
معكرونة ولحمة مفرومة (تضخيم)|lgp|f8:350,f42:200,parmesan:15
تشيز برغر وبطاطا وكول سلو|lg|cheeseb:210,wedges:200,coleslaw:120
وجبة بروستد|l|f39:300,f11:150,coleslaw:120,toum:20
بيتزا وسلطة|ld|pizzav:240,greens:150
سلطة تونة وخبز أسمر|dcp|tunas:300,f1:35
صدر دجاج وسلطة|dcp|f37:200,greens:250
سمك مشوي وخضرة|dcp|f44:200,grveg:200,lemon:20
أومليت وسلطة|dc|omelv:200,arabs:200
جبنة قريش وخضرة|dcpv|f55:200,f80:120,cherryt:100,f1:35
شوربة عدس وفتوش|dcv|f17:350,f26:150
شوربة دجاج وخبز أسمر|dc|noodsoup:350,f1:35
بيض مسلوق وخضرة|dc|f49:150,f80:120,f81:120,f1:35
قريدس وكينوا وبروكلي|dcp|shrimp:200,quinoa:185,f84:100
سيزر بالدجاج|dp|caesarch:350
راب دجاج وسلطة|dp|wrap:230,f83:150
فلافل بالخبز وطرطور|dlv|f19:85,f0:70,tarator:30,f81:60,pickle:35
عدس ورز وسلطة|lv|f16:200,f4:200,f83:150
فاصوليا حمرا وذرة وأفوكادو|lv|kidney:170,cornc:80,f79:100,f4:150
موز وزبدة فستق|sv|f70:120,f64:32
تفاح ولوز|sv|f71:180,f65:28
تمر ولبن|sv|f69:40,f56:200
واي وموز وحليب|sp|f106:30,f59:250,f70:120
لبن وتوت وعسل|sv|f57:170,blueb:80,f96:10
خضرة وحمص|scv|f86:140,f80:120,f14:80
قبل التمرين (سريع)|sv|f70:120,f69:24,blackcof:240
بعد التمرين (سريع)|sp|f106:30,f70:120,ricecake:36,f96:21
بار بروتين وقهوة|sp|f109:60,blackcof:240
قبل النوم (كازين طبيعي)|sp|f55:200,f66:14
فواكه ومكسرات|sv|frsalad:200,mixnut:30`,
};
