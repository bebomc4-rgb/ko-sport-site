/* أيقونات مكتبة التمارين (21/11/2026): مجسّم للعضلة المشغّلة (بتنبض بالذهبي) ورمز لكل أداة.
   مرسومة بالكود (SVG)، بلا صور ولا مكتبات. بتنحمّل بس لما تنفتح #/exlib (store.js: exlLoad).
   window.KOExl.m(مفتاح العضلة) و window.KOExl.e(مفتاح الأداة) بيرجعو نص SVG. */
(function () {
  "use strict";
  // جسم بشري مبسّط (40×56): الرأس والجذع والأطراف بشفافية، والعضلة المشغّلة فوقو بصنف hi (لونو من CSS: --exl-hi)
  var BASE = '<g class="bd"><circle cx="20" cy="6" r="4.2"/><path d="M12 14.5Q20 12 28 14.5L26.5 34Q20 36.5 13.5 34Z"/>' +
    '<path fill="none" stroke-width="4.4" stroke-linecap="round" d="M9.5 16.5 6.5 27 5.5 38M30.5 16.5 33.5 27 34.5 38M16.5 37 15.5 46 15.5 55M23.5 37 24.5 46 24.5 55"/></g>';
  var ARMS_UP = '<path d="M8.8 19 7.2 25.5M31.2 19 32.8 25.5" fill="none" stroke-width="3.8"/>';
  var THIGH = '<path d="M16.3 39.5 15.7 45.5M23.7 39.5 24.3 45.5" fill="none" stroke-width="4.2"/>';
  var CALF = '<path d="M15.5 48.5 15.5 53.5M24.5 48.5 24.5 53.5" fill="none" stroke-width="3.6"/>';
  var FRONT = {
    Chest: '<ellipse cx="15.5" cy="19.5" rx="5" ry="3.6"/><ellipse cx="24.5" cy="19.5" rx="5" ry="3.6"/>',
    Shoulders: '<circle cx="10.2" cy="16.4" r="3.4"/><circle cx="29.8" cy="16.4" r="3.4"/>',
    Biceps: ARMS_UP, "Upper Arms": ARMS_UP,
    Forearms: '<path d="M6.2 29.5 5.5 37M33.8 29.5 34.5 37" fill="none" stroke-width="3.6"/>',
    Waist: '<rect x="16" y="24.5" width="8" height="10" rx="3"/>',
    Hips: '<ellipse cx="20" cy="36.5" rx="7.5" ry="3"/>',
    Quadriceps: THIGH, Thighs: THIGH, Calves: CALF,
    Neck: '<rect x="17.2" y="9.8" width="5.6" height="4.6" rx="2"/><path d="M14 14.5 20 13 26 14.5 20 16Z"/>'
  };
  var BACK = {
    Back: '<path d="M13 15.5Q20 13.5 27 15.5L25 31Q20 33 15 31Z"/>',
    Triceps: ARMS_UP,
    Hamstrings: THIGH
  };
  var SPECIAL = {
    Cardio: '<path class="hi pulse" d="M20 44C7 34 8 20 15.5 20 17.5 20 19.3 21.2 20 23 20.7 21.2 22.5 20 24.5 20 32 20 33 34 20 44Z"/>',
    "Full Body": '<g class="hi"><circle cx="20" cy="6" r="4.2"/><path d="M12 14.5Q20 12 28 14.5L26.5 34Q20 36.5 13.5 34Z"/><path fill="none" stroke-width="4.4" stroke-linecap="round" d="M9.5 16.5 6.5 27 5.5 38M30.5 16.5 33.5 27 34.5 38M16.5 37 15.5 46 15.5 55M23.5 37 24.5 46 24.5 55"/></g>',
    Plyometrics: '<g class="hi"><path d="M20 6 11 20h6v16h6V20h6Z"/><path fill="none" stroke-width="3" stroke-linecap="round" d="M7 47h26"/></g>',
    Stretching: '<g class="hi"><circle cx="20" cy="12" r="3.6"/><path fill="none" stroke-width="4" stroke-linecap="round" d="M20 19V37M20 23 10 9M20 23 30 9M20 37 13 53M20 37 27 53"/></g>',
    Yoga: '<g class="hi"><circle cx="20" cy="13" r="3.8"/><path fill="none" stroke-width="4" stroke-linecap="round" d="M20 20V33M20 24 11 37M20 24 29 37M7 45Q20 35 33 45"/></g>',
    Weightlifting: '<g class="hi"><path fill="none" stroke-width="3" stroke-linecap="round" d="M5 28H35"/><rect x="8" y="18" width="4" height="20" rx="1.5"/><rect x="28" y="18" width="4" height="20" rx="1.5"/><rect x="3" y="23" width="3.2" height="10" rx="1"/><rect x="33.8" y="23" width="3.2" height="10" rx="1"/></g>',
    Other: '<g class="hi"><circle cx="9" cy="28" r="3.2"/><circle cx="20" cy="28" r="3.2"/><circle cx="31" cy="28" r="3.2"/></g>'
  };
  // صور حقيقية (أيقونات صاحب المتجر 21/11/2026) بـ /assets/exl/: لما تتوفر صورة للمفتاح بتنعرض، وإلا بيرجع الرسم SVG
  var PM = { Back: "Back", Biceps: "Biceps", "Upper Arms": "Biceps", Calves: "Calves", Cardio: "Cardio", Chest: "Chest", Forearms: "Forearms", Hamstrings: "Hamstrings", Hips: "Hips", Glutes: "Hips", Neck: "Neck", Quadriceps: "Quadriceps", Thighs: "Quadriceps", Shoulders: "Shoulders", Triceps: "Triceps", Waist: "Waist" };
  var PE = { Band: "Band", Barbell: "Barbell", "Olympic barbell": "Barbell", "Battling Rope": "Battling_Rope", "Body weight": "Body_weight", "Bosu ball": "Bosu_ball", Cable: "Cable", Dumbbell: "Dumbbell", "EZ Barbell": "EZ_Barbell", Kettlebell: "Kettlebell", "Leverage machine": "Leverage_machine", "Medicine Ball": "Medicine_Ball", "Power Sled": "Power_Sled", "Resistance Band": "Resistance_Band", Roll: "Roll", Massage: "Roll", Rollball: "Rollball", Rope: "Rope", "Sled machine": "Sled_machine", "Smith machine": "Smith_machine", "Stability ball": "Stability_ball", Suspension: "Suspension", "Trap bar": "Trap_bar", Weighted: "Weighted", "Wheel roller": "Wheel_roller" };
  function ph(t, f) { return '<img class="exl-ph exl-p' + t + '" src="/assets/exl/' + t + "_" + f + '.webp?v=365" alt="" width="192" height="192" loading="lazy" decoding="async">'; }
  function m(k) {
    if (PM[k]) return ph("m", PM[k]);
    var inner;
    if (SPECIAL[k]) inner = SPECIAL[k];
    else if (BACK[k]) inner = BASE + '<g class="hi">' + BACK[k] + "</g>";
    else inner = BASE + '<g class="hi">' + (FRONT[k] || FRONT.Chest) + "</g>";
    return '<svg class="exl-sv exl-sm" viewBox="0 0 40 56" aria-hidden="true" focusable="false">' + inner + "</svg>";
  }
  var DB = '<path d="M8 12h8M5.5 8v8M8 6v12M18.5 8v8M16 6v12"/>';
  var E = {
    Barbell: '<path d="M3 12h18M6 7v10M18 7v10M3.5 9.5v5M20.5 9.5v5"/>',
    "Olympic barbell": '<path d="M2 12h20M7 5v14M17 5v14M4.5 8v8M19.5 8v8"/>',
    "EZ Barbell": '<path d="M3 12h3.5l2-2.5 3 5 3-5 2 2.5H21M5 8v8M19 8v8"/>',
    "Trap bar": '<path d="M7 5h10l3 7-3 7H7l-3-7zM2 12h2M20 12h2"/>',
    "Smith machine": '<path d="M5 3v18M19 3v18M2.5 14h19M9 14v-3M15 14v-3"/>',
    Dumbbell: DB,
    Hammer: '<rect x="5" y="4" width="14" height="5" rx="1"/><path d="M12 9v11"/>',
    Kettlebell: '<path d="M8.5 9.5V8a3.5 3.5 0 0 1 7 0v1.5"/><circle cx="12" cy="15" r="5.5"/>',
    Cable: '<circle cx="12" cy="5" r="2.5"/><path d="M12 7.5V15M9 15h6l-1 5h-4z"/>',
    "Leverage machine": '<path d="M4 20h16M7 20V6h6M7 12h10l3 4M17 12v8"/>',
    "Cardio machine": '<path d="M3 18h14l3-3M5 18v3M15 18v3M17 15V6h3"/><circle cx="10" cy="4.3" r="1.6"/><path d="M10 6.4 9.3 11l2.2 3-.5 3.8M9.3 11l-1.8 2.6L6 16.8M9.8 8l2.7 1.6M9.8 8 7.4 9.6"/>',
    "Sled machine": '<path d="M3 17h18M4 17c0 2 1 3 3 3M6 17l2-7h8l2 7M10 10V6M14 10V6"/>',
    "Power Sled": '<path d="M3 18h18M4 18c0 2 1 3 3 3M7 18l1.5-6h7L17 18M9 12V7M15 12V7M7 7h10"/>',
    Band: '<ellipse cx="12" cy="12" rx="8" ry="4.5"/><circle cx="4" cy="12" r="1.6"/><circle cx="20" cy="12" r="1.6"/>',
    "Resistance Band": '<circle cx="4" cy="12" r="2"/><circle cx="20" cy="12" r="2"/><path d="M6 12c1.5-4 3-4 4 0s2.5 4 4 0 2-4 4 0"/>',
    "Battling Rope": '<path d="M3 8c3-3 5 3 9 0s6-3 9 0M3 15c3-3 5 3 9 0s6-3 9 0"/>',
    Rope: '<path d="M4 20c2-8 6-2 8-8s5 0 8-8M3 21l2-2M19 5l2-2"/>',
    "Body weight": '<circle cx="12" cy="5" r="2.2"/><path d="M12 8v7M7 11l5-2 5 2M9 21l3-6 3 6"/>',
    Assisted: '<circle cx="9" cy="6" r="2"/><path d="M9 9v6M5 12l4-2 4 2M7 21l2-6 2 6M19 20V8M16 11l3-3 3 3"/>',
    "Bosu ball": '<path d="M3 17a9 8 0 0 1 18 0zM3 20h18"/>',
    "Medicine Ball": '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c-3 3-3 14 0 17M12 3.5c3 3 3 14 0 17"/>',
    "Stability ball": '<circle cx="12" cy="12" r="9"/><path d="M5 8c4 2 10 2 14 0M5 16c4-2 10-2 14 0"/>',
    Rollball: '<circle cx="12" cy="12" r="5.5"/><path d="M8 10c2 1 6 1 8 0"/>',
    Roll: '<rect x="3" y="8" width="18" height="8" rx="4"/><path d="M8 8v8M12 8v8M16 8v8"/>',
    Massage: '<rect x="3" y="8" width="18" height="8" rx="4"/><path d="M8 8v8M12 8v8M16 8v8"/>',
    Stick: '<path d="M4 20 20 4M3 21l2-2"/>',
    Suspension: '<path d="M12 3v3M5 6h14M7 6l-2 14M17 6l2 14M4.5 20h3M16.5 20h3"/>',
    "Vibrate Plate": '<rect x="4" y="14" width="16" height="4" rx="1.5"/><path d="M8 10V8M12 11V6M16 10V8"/>',
    Weighted: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.5"/>',
    "Wheel roller": '<circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="1.5"/><path d="M2 12h4M18 12h4"/>'
  };
  function e(k) {
    if (PE[k]) return ph("e", PE[k]);
    return '<svg class="exl-sv exl-se" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + (E[k] || DB) + "</svg>";
  }
  // ---------- أسماء أيام البرامج بالعربي (صاحب المتجر 25/12/2026، رقم 32) ----------
  // الأسماء بملف البرامج بكذا لغة (إنكليزي، إسباني، إيطالي، فرنسي، روسي…) وفيها أغلاط. منترجم الكلمات يلي منعرفها (W: عربي=كلمات)،
  // وإذا ما انفهم شي منكتب عضلات اليوم من تمارينو نفسها (mus). ما بيطلع ولا اسم بلغة أجنبية.
  // النوع: m عضلة، s تقسيمة، a نشاط، c كلمة بتنضاف للعضلة («تسخين الصدر»)، g هدف، q وصف، d يوم أسبوع، f تركيز، x ما إلها معنى لحالها
  var W = {
    m: "صدر=chest|pecs|pec|pecho|petto|peito|dada|pectoraux|pectoral|грудная|грудь|صدر;ظهر=back|espalda|schiena|dorsali|dos|costas|leda|leđa|спина|rug|ظهر;أعلى الظهر=upper back;أسفل الظهر=lower back;" +
      "الظهر العريض=lats|lat;أكتاف=shoulder|shoulders|delts|delt|deltoids|deltoid|hombro|hombros|spalle|ombro|ombros|epaule|epaules|epol|bahu|плечи|shldr|shldrs|sholder|sholders|soulder|soulders|boulder|اكتاف|أكتاف;" +
      "كتف جانبي=sd|side delts|side delt|lateral delts;كتف خلفي=rd|rear delts|rear delt|rear shoulders|arriere epaules|hombro posterior;كتف أمامي=front delts|front delt|hombro anterior|front shoulder;مدوّرات الكتف=rotator cuff|вращательная манжета;" +
      "بايسبس=biceps|bicep|bi|bis|bisep|bicipiti|bicipite|бицепсы|бицепс|بايسبس;ترايسبس=triceps|tricep|tri|tris|tricipiti|trisep|трицепсы|трицепс|ترايسبس;ذراع=arms|arm|armday|brazos|brazo|bras|braco|bracos|braccia|ruke|lengan|arme;" +
      "ساعد=forearm|forearms|antebrazo|antebrazos|wrist|wrists;قبضة=grip;بطن=abs|ab|abc|abdominals|abdominal|abdomen|abdominales|abdos|abdo|addome|addominali|buik|perut|trbuh|abdome|пресс|stomach|flat stomach|بطن;أسفل البطن=lower abs;" +
      "كور=core|lower core|deep core;خواصر=obliques|oblique|side abs;خصر=waist|slim waist|taille|taille fine;مؤخرة=glutes|glute|gluteus|butt|booty|gluteos|gluteo|fessier|fessiers|fesses|guza|culito|bottom|قلوتس|مؤخرة;أعلى المؤخرة=upper glutes;" +
      "فخذ خلفي=hamstrings|hamstring|hams|ham|hammies|harmstrings|femorales|femoral|isquiotibiales|posterior de coxa;فخذ أمامي=quads|quad|quadriceps|quadricep|cuadriceps|qualfs;سمانة=calves|calf|calfs|pantorrillas;فخاذ=thighs|thigh|cuisses|coxa|cosce;" +
      "فخذ داخلي=adductors|adductor|inner thigh|inner thighs;ورك=hips|hip;ترابيس=traps|trap|trapecios|trapecio;رقبة=neck|cou|cuello",
    s: "أرجل=legs|leg|legday|pierna|piernas|gambe|jambes|pernas|perna|noge|benen|kaki|patas|pata|ноги|ارجل|أرجل;دفع=push|pushes|empuje|empurrar|spinta|دفع;سحب=pull|pulls|jalon|traccion|tiron|puxar|trazione|سحب;" +
      "الجزء العلوي=upper body|upperbody|upper|full upper body|full upper|superior|superiores|tren superior|torso|upper limb|علوي;الجزء السفلي=lower body|lowerbody|lower boddy|lower|full lower body|full lower|inferior|inferiores|tren inferior|interior|lower limb|سفلي;" +
      "جسم كامل=full body|fullbody|full body workout|total body|tot body|whole body|total home|full|фулбоди|cuerpo completo;الجهة الأمامية=anterior;الجهة الخلفية=posterior|posterior chain|postior|posteriores",
    a: "كارديو=cardio|кардио|кардио тренировка;كارديو عالي الشدة=hiit|high intensity interval training;كارديو هادي=zone 2|zone 2 cardio;جري=run|jog|run jog|running|jogging;سباحة=swimming|swim;مشي=walking|walk;راحة=rest|full rest|day off|off|descanso|riposo|repos;" +
      "راحة نشطة=active rest|active recovery;استشفاء=recovery|restore;بيلاتس=pilates;يوغا=yoga;يوغا وبيلاتس=yogalates;ملاكمة=boxing|box;كيك بوكسينغ=kickboxing;هايروكس=hyrox;كالستنكس=calisthenics|cali|calistenia|cali statics;وزن الجسم=bodyweight|body weight;" +
      "سكوات=squat|squats;بنش=bench|bench press|spoto bench;ديدلفت=deadlift|deadlifts;ضغط أكتاف=ohp|shoulder press|overhead press;ضغط=press;رو=row|rows;سكوات وبنش وديدلفت=sbd;تمارين مساعدة=accessories|accesories|accessory;رشاقة=agility;سرعة=speed;" +
      "توازن=balance;ثبات=stability;لياقة=conditioning|conditie|condition|metcon;قفز=plyometrics|plyometric|plyometric drills|plyos|pylometrics|jumps|jump|peak jump;تحضير للكرة الطائرة=volleyball preparation|volleyball;قوام=posture;" +
      "تمارين وظيفية=functional|funcional|функционалка;قوة وظيفية=functional strength;سيركت=circuit|circuits;" +
      "رمي=throw;مهارات=skills|skill|skills work;تمارين مركّبة=compound|compound movements;عزل=isolation;أداء=performance|performance output;تخفيف الحمل=taper;تصريف لمفاوي=lymphatic;حماية من الدوران=anti rotation;تأهيل الأوتار=tendon rehab",
    c: "تسخين=warm up|warmup;إطالة=stretch|stretching|stretches|stresches|post lift stretch;مرونة=mobility|mobilit|flexibility|flow;تنشيط=activation;تأهيل=rehab;تقوية=strengthening;ألم=pain;استشفاء بعد=aftercare;عرض=width;سماكة=thickness",
    g: "حرق دهون=fat burn|fat burning|fat loss|fat removal|burn|shape burn;نحت=sculpt|sculpting|tone|toning|tonificante|shape|shape tone|shaping|sculpt maxing|toniques|galbe;قوة=strength|fuerza|force|strength training|strength building|heavy lifts;قوة قصوى=max strength|maximum strength;قوة انفجارية=power|explosive|explosiveness|explosion|strength and explosive;تضخيم=hypertrophy|hypotrophy|hipertrofia|ipertrofia|volume|volume building|volume buidling;" +
      "ضخ=pump|bombeo;تحديد=definizione|definition;تحمّل=endurance|stamina|muscle endurance",
    q: "تقيل=heavy|pesado|intense;خفيف=light|light volume|express;متوسط=medium;اختياري=optional|opzionale;بالبيت=at home|home|casa;بالنادي=at the gym|gym;إضافي=extra|xtra|bonus|additional;بديل=alternative|variation;مبتدئ=beginner|basic|foundation|foundations|essentials;" +
      "سوبرست=supersets|superset;لحد التعب=till failure|to failure;دمبل=dumbbell|dumbbells|dumbell|dumbells;كيتل بيل=kettlebell|kettle|kb;مطاط=band|bands;بلا أدوات=no equipment;الصبح=morning;قبل التمرين=pre workout|pre lift|before workout;بعد التمرين=post lift;" +
      "قبل كل تمرين=before every session;بعد كل تمرين=after every session;كل يوم=daily|everyday|dailys|مع كل يوم;قبل المباراة=before matchday;قبل السباق=before race|b 4 race;كثافة=density;بلا أرجل=except legs",
    d: "الاثنين=monday|mon|lunes|lunedi|segunda;الثلاثاء=tuesday|tue|tues|martes|martedi;الأربعاء=wednesday|wed|miercoles|mercoledi;الخميس=thursday|thu|thur|thurs|thrusday|jueves|giovedi;الجمعة=friday|fri|viernes|venerdi;السبت=saturday|sat|sabado|sabato;الأحد=sunday|sun|domingo|domenica",
    x: "-=before rest|for rest days|cardio de alta intensidad|for time",
    f: "تركيز=focus|focused|focus on|focused on|dominant|dominate|bias|enfasis|enfasis en|emphasis|emphasis on|foco|foco em|focus total"
  };
  var K = null, MAX = 1;
  // بلا تشكيل ولا همزات لاتينية (é ← e)، ليطابق شو ما كانت الكتابة
  function flat(v) { return String(v).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d"); }
  function dict() {
    if (K) return K; K = {};
    for (var t in W) W[t].split(";").forEach(function (r) { var j = r.indexOf("="), ar = r.slice(0, j); r.slice(j + 1).split("|").forEach(function (w) { w = flat(w); K[w] = [t, ar]; MAX = Math.max(MAX, w.split(" ").length); }); });
    return K;
  }
  var NUMW = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7 }, LET = { a: "أ", b: "ب", c: "ج", d: "د", e: "هـ" };
  var DAYW = /^(day|days|dia|giorno|jours?|d|j|dat|يوم|اليوم)$/, WKW = /^(weeks?|w|semanas?|semaines?|settimana)$/, WOW = /^(workouts?|woarkout|gym|wod|routine|session|template)$/, LVW = /^(level|progression|stage)$/, PHW = /^(fase|phase)$/, PTW = /^(part)$/, MOW = /^month$/;
  var cnt = function (n, one, two, few, many) { return n === 1 ? one : n === 2 ? two : n + " " + (n % 100 >= 3 && n % 100 <= 10 ? few : many); };
  var the = function (ar) { return ar.split(" و").map(function (g) { return /^ال| ال/.test(g) ? g : /^ضغط /.test(g) ? g.replace(/ (\S+)$/, " ال$1") : g.split(" ").map(function (w) { return /^ال/.test(w) ? w : "ال" + w; }).join(" "); }).join(" و"); };
  var uniq = function (L) { return L.filter(function (x, k) { return x && L.indexOf(x) === k; }); };
  // «1 لـ4» أو «1 و2»
  var span = function (one, many, two, N) { return N.length === 1 ? one + " " + N[0] : N.length > 2 ? many + " " + N.join(" و") : N.to && N[1] > N[0] + 1 ? many + " " + N[0] + " لـ" + N[1] : two + " " + N[0] + " و" + N[1]; };
  // عضلات اليوم من تمارينو: لحد 3، أو «الجزء العلوي» / «أرجل» / «جسم كامل»
  var MG = { Chest: "صدر", Back: "ظهر", Shoulders: "أكتاف", Biceps: "بايسبس", Triceps: "ترايسبس", Forearms: "ساعد", "Upper Arms": "ذراع", Quadriceps: "فخذ أمامي", Hamstrings: "فخذ خلفي", Hips: "مؤخرة", Glutes: "مؤخرة", Calves: "سمانة", Thighs: "فخاذ", Waist: "بطن", Cardio: "كارديو", Plyometrics: "قفز", Stretching: "إطالة", Yoga: "يوغا", Neck: "رقبة", "Full Body": "جسم كامل", Weightlifting: "رفع أثقال" };
  function mus(rows, EX) {
    var n = {}, tot = 0, up = 0, lo = 0;
    (rows || []).forEach(function (r) { var e = EX && EX[r[0]], g = e && String(e[0]).split(":")[0], a = MG[g]; if (!a) return; n[a] = (n[a] || 0) + 1; tot++; if (/^(Chest|Back|Shoulders|Biceps|Triceps|Forearms|Upper Arms)$/.test(g)) up++; if (/^(Quadriceps|Hamstrings|Hips|Glutes|Calves|Thighs)$/.test(g)) lo++; });
    if (!tot) return "";
    var L = Object.keys(n).sort(function (a, b) { return n[b] - n[a]; }), sum = function (k) { return L.slice(0, k).reduce(function (s, a) { return s + n[a]; }, 0); };
    if (up / tot >= 0.25 && lo / tot >= 0.25) return "جسم كامل";
    if (lo / tot >= 0.6) return (n["مؤخرة"] || 0) / lo >= 0.45 ? "مؤخرة وأرجل" : "أرجل";
    for (var k = 1; k <= 3; k++) if (sum(k) / tot >= 0.75) return L.slice(0, k).join(" و");
    return up / tot >= 0.6 ? "الجزء العلوي" : L.slice(0, 2).join(" و");
  }
  // raw = الاسم الأصلي، k = ترتيب اليوم بالبرنامج، rows/EX = تمارينو (للاحتياط)
  function day(raw, k, rows, EX) {
    var D = dict(), s = String(raw == null ? "" : raw);
    // الملف فيه رموز مكتوبة كنص: \u00e9 و \341
    s = s.replace(/\\+u\{?([0-9a-f]{4})\}?/gi, function (m0, h) { return String.fromCharCode(parseInt(h, 16)); }).replace(/\\+([0-3][0-7]{2})/g, function (m0, o) { return String.fromCharCode(parseInt(o, 8)); }).replace(/\\+[nrt]/g, " ");
    if (/[\u0600-\u06ff]/.test(s) && !/[a-z\u0400-\u04ff]/i.test(s) && /يوم|جزء/.test(s)) return s.replace(/[^\u0600-\u06ff\d\s:()،]/g, " ").replace(/\s+/g, " ").trim();
    s = flat(s); if (s.length > 70) s = s.split(/\s\d?\.\s|\.\s/)[0]; // فقرة كاملة مكتوبة محل الاسم
    s = s.slice(0, 110).replace(/🏠/g, " at home ").replace(/['’`´]s\b/g, "").replace(/['’`´"“”*]/g, " ").replace(/([a-z])\.\s*(?=[a-z])/g, "$1 , ")
      .replace(/(\d+)\s*(st|nd|rd|th)\b/g, "$1").replace(/\d+\s*[-–]?\s*\d*\s*sets?\b/g, " ").replace(/\b(day\s*\d+)\/\d+/g, "$1").replace(/\b\d+\/d split\b/g, " ").replace(/\b\d{1,2}[./]\d{1,2}([./]\d{2,4})?\b/g, " ")
      .replace(/(\d)\s*[-–—]\s*(?=\d)/g, "$1-").replace(/([a-z])(\d)/g, "$1 $2").replace(/(\d)([a-z])/g, "$1 $2").replace(/\s[-–—]+\s|[–—|~:_]|\/\/|(\d)\s*-\s+(?=\D)|-\s+(?=[a-z])/g, "$1 § ");
    var T = s.match(/[a-z\u00df-\u024f\u0400-\u04ff\u0600-\u06ff]+|\d+|[()§+&\/,\-]/g) || [];
    var G = [], cur, H = { d: [], n: [], w: [], wo: "", ph: "", mo: "", lv: "", pt: "" }, or = 0, jn = 0, last = "";
    var open = function (par, keep) { cur = { it: [], q: [], v: "", f: 0, par: par ? 1 : 0 }; G.push(cur); if (!keep) jn = or = 0; last = ""; };
    // أرقام بعد «day» أو «week»: 1-4 أو 1&2
    var nums = function (i) { var N = [], j = i, x; while (/^[#\-]$/.test(T[j] || "")) j++; while (j < T.length) { x = NUMW[T[j]] || (/^\d+$/.test(T[j]) ? +T[j] : 0); if (!x) break; N.push(x); if (/^[-&+,y]$/.test(T[j + 1] || "") && /^\d+$/.test(T[j + 2] || "")) { N.to = N.to || T[j + 1] === "-"; j += 2; } else { j++; break; } } return N.length ? [N, j] : null; };
    open(0);
    for (var i = 0; i < T.length; i++) {
      var t = T[i], nx = T[i + 1], r;
      if (t === "§") { open(cur.par); continue; }
      if (t === "(") { if (/^[a-e]$|^\d+$/.test(nx || "") && T[i + 2] === ")") { G[0].v = LET[nx] || nx; i += 2; continue; } open(1, 1); continue; }
      if (t === ")") { open(0); continue; }
      if (/^[+&\/,\-]$/.test(t) || /^(and|y|e|et|n|i|u|with|w|con|und|также)$/.test(t) && !(/^[we]$/.test(t) && (/^\d+$/.test(nx || "") || t === "e" && (nx == null || nx === "§" || nx === "(")))) { jn = 1; continue; }
      if (/^(or|o|ou)$/.test(t)) { or = 1; continue; }
      if (t === "#") continue;
      if (/^\d+$/.test(t) && /^min(utes|s)?$/.test(nx || "")) { cur.q.push(cnt(+t, "دقيقة", "دقيقتين", "دقايق", "دقيقة")); i++; continue; }
      if (/^\d+$/.test(t) && /^rounds?$/.test(nx || "")) { cur.q.push(cnt(+t, "جولة وحدة", "جولتين", "جولات", "جولة")); i++; continue; }
      r = null;
      if (DAYW.test(t) && (r = nums(i + 1))) {
        if (last && /^days?$/.test(t) && !jn && r[0].length === 1 && r[0][0] < 4 && r[0][0] !== k + 1 && !cur.it.some(function (x) { return x.a === "جسم كامل"; })) cur.v = r[0][0]; // «leg day 2» = تاني يوم أرجل، مو اليوم 2
        else if (!H.d.length) H.d = r[0];
        i = r[1] - 1; continue;
      }
      if (/^\d+$/.test(t) && /^day$/.test(nx || "") && !H.d.length) { H.d = [+t]; i++; continue; }
      if (WKW.test(t) && (r = nums(i + 1))) { H.w = r[0]; i = r[1] - 1; continue; }
      if (MOW.test(t) && (r = nums(i + 1))) { H.mo = r[0][0]; i = r[1] - 1; continue; }
      if (PHW.test(t) && (r = nums(i + 1))) { H.ph = r[0][0]; i = r[1] - 1; continue; }
      if (LVW.test(t) && (r = nums(T[i + 1] === "§" ? i + 2 : i + 1))) { H.lv = r[0][0]; i = r[1] - 1; continue; }
      if (PTW.test(t) && (r = nums(i + 1))) { H.pt = r[0][0]; i = r[1] - 1; continue; }
      if (WOW.test(t) && nx && (LET[nx] || /^\d+$/.test(nx)) && !H.wo) { H.wo = LET[nx] || nx; i++; continue; }
      var hit = null, len = 0;
      for (var w = Math.min(MAX + 2, T.length - i); w > 0 && !hit; w--) { var ph = T.slice(i, i + w).filter(function (x) { return x !== "-"; }).join(" "); if (T[i + w - 1] !== "-" && Object.prototype.hasOwnProperty.call(D, ph)) { hit = D[ph]; len = w; } }
      if (hit) {
        i += len - 1;
        if (hit[0] === "d") { if (H.n.indexOf(hit[1]) < 0) H.n.push(hit[1]); if (/^\d+$/.test(T[i + 1] || "")) i++; jn = or = 0; continue; }
        if (hit[0] === "x") { jn = or = 0; continue; }
        if (hit[0] === "q") { cur.q.push(hit[1]); continue; }
        if (hit[0] === "g" && !(G.length > 1 && G.some(function (g) { return g !== cur && g.it.length; }) && (cur.par || cur.f))) { cur.q.push(hit[1]); cur.g = 1; continue; }
        if (hit[0] === "f") {
          var m2 = i + 1; while (/^(on|en|em|in|su|the|§)$/.test(T[m2] || "")) m2++;
          var pre = T[m2] && T[m2] !== ")" && T[m2] !== "(" && D[T[m2]] && /[msa]/.test(D[T[m2]][0]) && (!cur.it.length || !jn && T[i + 1] !== "+" && T[i + 1] !== "&");
          if (pre && cur.it.length) open(cur.par);
          if (!pre && cur.it.length > 1 && cur.it[0].t === "s" && cur.it[1].t === "m") { var mv = cur.it.splice(1); open(cur.par); mv[0].j = 0; cur.it = mv; }
          cur.f = 1; if (pre) i = m2 - 1; continue;
        }
        // تقسيمة وبعدها عضلات بلا وصلة («upper body chest & back») = تفصيل
        if (last && !jn && !or && cur.it.length && cur.it[cur.it.length - 1].t === "s" && hit[0] === "m" && !cur.f) open(cur.par);
        if (!cur.it.length && !cur.q.length && (jn || or)) cur.c = 1; // «… + abs» بعد القوس = تكملة لليوم نفسو
        cur.it.push({ t: hit[0], a: hit[1], o: or, j: jn }); last = hit[1]; jn = or = 0; continue;
      }
      if (/^\d+$/.test(t)) { if (+t <= 20) { if (cur.it.length) cur.v = t; else if (G[0].it.length && !G[0].v) G[0].v = t; else if (T.length === 1 || !H.d.length && nx === "§") H.d = [+t]; } continue; }
      if (LET[t] && (nx == null || /^[§()\d\-]$/.test(nx) || D[nx] && D[nx][0] !== "q")) { if (cur.it.length) cur.v = LET[t] + (/^\d+$/.test(nx || "") ? nx : ""); else if (G[0].it.length) G[0].v = LET[t]; else if (!H.wo) H.wo = LET[t] + (/^\d+$/.test(nx || "") ? nx : ""); if (/^\d+$/.test(nx || "")) i++; }
    }
    // التركيب
    var txt = function (g) {
      var o = "", L = [];
      g.it.forEach(function (x, j) {
        var p = g.it[j - 1];
        if (L.some(function (y) { return y.a === x.a; })) return;
        // «chest warm-up» و«stretching lower body» ← «تسخين الصدر»، «إطالة الجزء السفلي»
        if (x.t === "c" && p && !x.j && p.t !== "c" && p.t !== "a") { var q0 = L.map(function (y) { return y.a; }).join(" و"); L = [{ a: x.a + " " + the(q0) }]; return; }
        if (p && p.t === "c" && !x.j && x.t !== "c" && x.t !== "a") { L[L.length - 1].a += " " + the(x.a); return; }
        L.push({ a: x.a, o: x.o });
      });
      L.forEach(function (x, j) { o += (j ? (x.o ? " أو " : " و") : "") + x.a; });
      if (g.f && o) o = "تركيز على " + the(o);
      if (g.v && o) o += L.length > 1 ? " (" + g.v + ")" : " " + g.v;
      return o;
    };
    G = G.filter(function (g) { return g.it.length || g.q.length; });
    var mi = G.findIndex(function (g) { return g.it.length; }), main = mi >= 0 ? G.splice(mi, 1)[0] : null, ex = [], qs = [], gl = "";
    if (main) {
      var pure = function (g) { return !g.f && g.it.length && g.it.every(function (x) { return x.t === "m"; }); };
      G = G.filter(function (g) { if (!g.f && g.c || !g.par && pure(main) && pure(g)) { g.it.forEach(function (x) { x.j = 1; main.it.push(x); }); main.q = main.q.concat(g.q); return false; } return true; });
      qs = main.q.slice();
      var bare = txt({ it: main.it });
      G.forEach(function (g) { var x = txt(g); if (x && x !== bare) ex.push(x); qs = qs.concat(g.q); });
    } else G.forEach(function (g) { if (g.g && !gl) gl = uniq(g.q).join(" و"); else qs = qs.concat(g.q); });
    var body = main ? txt(main) : gl || mus(rows, EX) || "تمرين متنوّع";
    if (H.ph) ex.push("المرحلة " + H.ph); if (H.lv) ex.push("المستوى " + H.lv); if (H.pt) ex.push("القسم " + H.pt);
    ex = uniq(ex.concat(qs.filter(function (q) { return !ex.some(function (x) { return x.indexOf(q) >= 0; }); }))).filter(function (x) { return x !== body; });
    if (ex.length) body += (/\)$/.test(body) ? " · " : " (") + ex.slice(0, 3).join("، ") + (/\)$/.test(body) ? "" : ")");
    var head = [];
    if (H.mo) head.push("الشهر " + H.mo);
    if (H.w.length) head.push(span("الأسبوع", "الأسابيع", "الأسبوعين", H.w));
    if (H.n.length) head.push(H.n.slice(0, 3).join(" و"));
    if (H.d.length) head.push(span("اليوم", "الأيام", "اليومين", H.d));
    if (H.wo && !H.d.length) head.push("التمرين " + H.wo);
    if (!head.length && !/قبل كل|بعد كل|اختياري|إضافي|كل يوم/.test(body)) head.push("اليوم " + (k + 1));
    return head.length ? head.join(" · ") + ": " + body : body;
  }
  // أسماء كل أيام البرنامج. اليوم يلي «قبل كل تمرين» أو «اختياري» ما بينعدّ يوم
  function days(L, EX) { var n = 0; return (L || []).map(function (d) { var x = day(d[0], n, d[1], EX); if (/^(الشهر|الأسب|الأس|الاثنين|الثلاثاء|الأربعاء|الخميس|الجمعة|السبت|الأحد|اليوم|الأيام|التمرين)/.test(x)) n++; return x; }); }
  // تمارين البرامج (EX: [عضلة، أداة، ملف، اسم]) ← تمارين المكتبة. الاسم أول شي، وبعدين الأداة والعضلة، وصورة رجل قبل صورة مرا.
  // كان بيفتّش بالعضلة الأصلية بس، فالتمرين يلي انتقل لعضلة تانية (متل «Push-up») يضل بلا صورة وبالإنكليزي
  function nk(v) { return String(v || "").toLowerCase().replace(/\((?:fe)?male\)|\(\s*version\s*\d+\s*\)/g, "").replace(/dumbell/g, "dumbbell").replace(/[^a-z0-9]+/g, ""); }
  function link(EX, L) {
    var by = {}; L.forEach(function (x) { var n = nk(x.n), a = by[n] = by[n] || []; a.push(x); if (x.on) (by[nk(x.on)] = by[nk(x.on)] || []).push(x); });
    return EX.map(function (e) {
      var c = by[nk(e[2])] || by[nk(e[3])] || by[nk(e[3]).replace(/s$/, "")]; if (!c) return null;
      var best = null, bs = -1;
      c.forEach(function (x) {
        var g = function (v) { return String(v || "").split(":")[0]; }, q = e[1] && (x.oe || x.e) === e[1] || x.e === e[1] || /band/i.test(e[1]) && /band/i.test(x.e), mu = g(x.om || x.m0 || x.m) === e[0] || g(x.m) === e[0];
        var sc = (q ? 8 : 0) + (mu ? 4 : 0) + (x.sw === "-" ? 0 : 2) + (x.sw ? 0 : 1) + (x.v ? 1 : 0);
        if (!q && !mu && e[1] && c.length > 1) return;
        if (sc > bs) { bs = sc; best = x; }
      });
      return best;
    });
  }
  // تمارين بالبرامج مو موجودة بالمكتبة: اسمها بالعربي حسب رقمها بملف البرامج (1967 تمرين). ملف جديد بعدد تاني = بيطلع الاسم الأصلي
  var PX = "318=ميلان جانبي للخواصر واقفاً;361=هيب ثراست بالدمبل;394=تعليق عالبار;404=ضغط صدر بمطاط المقاومة جالساً;432=كرنش دراجة;437=ركض مكوكي;504=ضغط مرتفع مع قفزة;516=لانج كيرتسي منزلق بمنشفة;522=التفاف روسي مع حركة القطع;681=بلانك مع ضم الركب بالتناوب;683=لمس القدم مستلقي بالتناوب;688=كرنش 90 درجة بركبة وحدة;746=رفع الرجل واقفاً بمطاط المقاومة;1004=جلوس عالحيط;1041=رفع الأكتاف بستة اتجاهات;1067=جسر المؤخرة مع ضم الفخاد;1068=ثني الورك مستلقي بمطاط المقاومة;1076=كيك باك ترايسبس بالدمبل واقفاً;1170=تسخين;1184=رفع الرجل عالجنب عالركب (فاير هايدرنت);1225=هيب ثراست بالدمبل برجل وحدة;1234=لمس القدم مستلقي: رجل وبعدين رجلين;1236=بلانك معكوس مع رفع الرجلين بالتناوب;1238=بول أوفر بالدمبل والإيدين مثنية;1252=ثبات بسكوات غوبلت بالكيتل بيل;1254=ثبات مع الكيتل بيل;1301=سحب خلفي للكتف;1454=سحب منحني بقبضة واسعة عالسميث;1458=كيرل رسغ ببار EZ;1459=كيرل رسغ عكسي ببار EZ;1463=سحب ميدوز منحني بالدمبل;1465=ديدلفت روماني برجل وحدة;1469=ضغط صدر بالدمبل بقبضة محايدة;1553=سكوات بيستول بالكرسي;1598=سكوات ضيق بوزن الجسم;1599=سحب للوسط بحبال التعليق;1628=بطن كامل مع وقوف;1638=ثني الركب بالتناوب (بيلاتس);1639=لمس القدم (بيلاتس);1640=تمرين الصدفة (بيلاتس);1641=تحضير السبّاح (بيلاتس);1642=إطالة المؤخرة على شكل 4;1644=تدوير الرقبة مستلقي;1645=مشي بالكعبين للفخد الخلفي;1647=إطالة البريتزل;1649=رفع الإيدين عالحيط (ملاك الحيط);1650=التفاف العمود الفقري مستلقي;1652=وضعية الكوبرا;1687=وقوف عالإيدين عالحيط;1688=ضغط واقفاً عالإيدين عالحيط;1689=وضعية الغراب;1690=من وضعية الغراب للوقوف عالإيدين;1716=تعليق عالبار;1717=شراغ بالتعليق عالبار;1725=رفع أمامي بالكيبل والحبل;1730=تدوير الإيدين مع رفع الركبة;1737=خطوات جانبية بمطاط المقاومة;1738=جسر المؤخرة المرتفع بمطاط المقاومة;1739=سكوات سومو غوبلت;1740=هيب ثراست بوزن الجسم مع مطاط;1741=جسر المؤخرة بمطاط المقاومة (لحد التعب);1742=رفع الرجل عالجنب مستلقي بمطاط المقاومة (لحد التعب);1743=رفع مشط القدم بوزن;1744=إبعاد الرجلين جالساً بمطاط المقاومة;1746=فروغ بامب (جسر الضفدع);1747=جسر المؤخرة مع فتح الرجلين بمطاط المقاومة (لحد التعب);1748=تمرين الصدفة بمطاط المقاومة (لحد التعب);1749=سكوات بالبار;1750=هيب ثراست برجل وحدة;1751=مد الظهر على بنش مائل;1752=ثني الفخد الخلفي مستلقي عالبنش;1753=إبعاد الرجلين جالساً بمطاط المقاومة (لحد التعب);1754=هيب ثراست مع فتح الرجلين بمطاط المقاومة;1755=فروغ بامب ثراست بمطاط المقاومة;1756=رفع الرجل عالجنب مستلقي بمطاط المقاومة (لحد التعب);1757=جسر المؤخرة المرتفع بمطاط المقاومة (لحد التعب);1758=خطوات تشا تشا بمطاط المقاومة;1759=لانج لورا بالدمبل;1761=هيب ثراست بمطاط المقاومة (لحد التعب);1762=جسر المؤخرة المرتفع مع فتح الرجلين بمطاط المقاومة;1763=هيب ثراست بمطاط المقاومة;1764=رفع الرجل عالجنب مستلقي بمطاط المقاومة;1765=ديدلفت سومو بالبار مع وقفة;1766=ديدلفت بالبار عن منصة;1767=سكوات بالبار مع وقفة;1768=جسر المؤخرة المرتفع مع فتح الرجلين بمطاط المقاومة (لحد التعب);1769=جسر المؤخرة بمطاط المقاومة;1770=فروغ بامب ثراست بمطاط المقاومة (لحد التعب);1771=إبعاد الرجلين جالساً مع ميلان لورا بمطاط المقاومة;1772=لانج لورا بالدمبل عن منصة;1839=تقوية قبضة الإيد;1949=تعليق عالبار مع ثبات;1961=ضغط مع سحب";
  function names(EX, hit) { var o = {}; if (EX.length === 1967) PX.split(";").forEach(function (r) { var j = r.indexOf("="); o[r.slice(0, j)] = r.slice(j + 1); }); return hit.map(function (x, i) { return (x && x.a) || o[i] || ""; }); }
  // تمرين وقتو مو تكرار (كارديو، إطالة، بلانك…): طبيعي يكون بلا عدد
  function timed(e) { return /^(Cardio|Stretching|Yoga)$/.test(e[0]) || /^(Cardio machine|Roll|Rollball|Vibrate Plate|Battling Rope)$/.test(e[1]) || /plank|\bhold|\bhang\b|stretch|\brun\b|running|\bwalk|\bjog|\bbike|cycling|jump rope|rope jump|skipping|treadmill|elliptical|stair|rowing machine|swim|battling|foam|massage|isometric|wall ?sit|vacuum|farmer|\bcarry|sprint|jumping jack|mountain climber|\bpose\b|yoga|breath|warm.?up|march|high knee|crawl|\bsled\b|boxing|punch|\bjab\b|shadow|cardio/i.test(e[2] + " " + e[3]); }
  var hasN = function (v) { return String(v == null ? "" : v).split(/[\/,،]+/).some(function (x) { return x.trim() && !/^0+(:0+)?$/.test(x.trim()); }); };
  // كم تمرين ناقصو عدد التكرار (رقم 32: البرنامج الناقص بينخفى لحد ما يكمل). برنامج أكتر من تلتو بلا أي رقم كمان ناقص
  function miss(p, EX) {
    var n = 0, a = 0, b = 0;
    (p.w || []).forEach(function (d) { (d[1] || []).forEach(function (x) { n++; if (hasN(x[2])) return; if (timed(EX[x[0]] || [])) b++; else a++; }); });
    return !n ? 1 : a || (b > n * 0.34 ? b : 0);
  }
  window.KOExl = { m: m, e: e, day: day, days: days, link: link, names: names, miss: miss, timed: timed };

  // تنبيه صحي ثابت (25/12/2026): سطر واحد تحت عنوان كل صفحات التمارين (المكتبة، العضلات، البرامج، برنامجي)، وبيتوسّع بكبسة (رقم 36). نفسو بـ gym.js للدراسات والتغذية، والشكل بـ store.css (.kg-note).
  // هالصفحات بتنرسم من كذا مكان بـ store.js، فبدل ما ينكتب بكل وحدة: أول ما تنرسم صفحة من القسم منحط السطر تحت عنوانها (قبل ما تبيّن عالشاشة).
  // هالملف ما بينزل إلا لما ينفتح القسم، فما إلو أثر على باقي الموقع
  var NOTE = '<details class="kg-note"><summary><span aria-hidden="true">🩺</span><b>للتوعية بس، ومو بديل عن الطبيب</b><i aria-hidden="true"></i></summary><p>إذا عندك إصابة أو مرض أو عم تاخد دوا، اسأل طبيبك أو مختص قبل ما تطبّق.</p></details>';
  var app = document.getElementById("app");
  function put() {
    var h = app.querySelector(".exl:not(.exw) .page-title"); // .exw و /review أدوات لصاحب المتجر
    if (h && !app.querySelector(".kg-note") && !/\/exlib\/review/.test(location.href)) h.insertAdjacentHTML("afterend", NOTE);
  }
  if (app && window.MutationObserver) { new MutationObserver(put).observe(app, { childList: true }); put(); }
})();
