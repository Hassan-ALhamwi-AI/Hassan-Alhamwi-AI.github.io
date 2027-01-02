/*
 * بوابة الحماية متعدّدة المستأجرين (SaaS) + حماية النسخ + المحرّك التشخيصيّ + لوحة تحكّم الهاتف (auth.js)
 * منصّة الأستاذ حسّان الحموي التعليميّة الذكيّة
 */
(function () {
  "use strict";

  const WORKER_BASE = (
    (window.PLATFORM_CATALOG && window.PLATFORM_CATALOG.workerUrl) ||
    "https://long-dream-8fc1.hassan23121998.workers.dev"
  ).replace(/\/+$/, "");

  const DEFAULT_BRANDING = {
    title: "مِنصَّةُ الأستاذِ حسَّان الحموي التَّعليميَّة الذَّكيَّة",
    avatar: "teacher.webp",
    whatsappDirect: "https://wa.me/963994083796",
    whatsappSubs: "https://wa.me/963953801873",
  };

  const CODE_KEY = "ha_access_code";
  const DEVICE_KEY = "ha_device_id";
  const TENANT_KEY = "ha_selected_tenant";
  const origFetch = window.fetch.bind(window);
  let activeSession = null;
  let lastLoggedCourse = "";
  let currentApkUrl = "https://hassan-alhamwi-ai-github-io.hassan23121998.workers.dev/HassanPlatform.apk";
  let iosAppEnabled = true;
  let iosAppUrl = "";
  const URL_TENANT_PARAM = (function () {
    try { return (new URLSearchParams(window.location.search).get("tenant") || "").trim(); } catch (_) { return ""; }
  })();
  let activeGateTenantInfo = null;

  function isProtectedAndroidApp() {
    const ua = String(navigator.userAgent || "");
    return /HassanPlatformApp|; wv\)/i.test(ua) || typeof window.AndroidApp !== "undefined";
  }
  function isIOSDevice() {
    const ua = String(navigator.userAgent || "");
    return /iPad|iPhone|iPod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  }
  function isAndroidDevice() {
    return /Android/i.test(String(navigator.userAgent || ""));
  }
  window.haGetApkUrl = function () { return currentApkUrl; };
  window.haGetIosSettings = function () { return { enabled: iosAppEnabled, url: iosAppUrl }; };

  const THEME_PRESETS = [
    { name: "العنّابي والذهبيّ (الافتراضيّ)", p: "#6B1D2F", s: "#B8862D" },
    { name: "الأزرق الملكيّ", p: "#1E3A8A", s: "#D97706" },
    { name: "الأخضر الزمرّديّ", p: "#14532D", s: "#CA8A04" },
    { name: "البنفسجيّ الأكاديميّ", p: "#4C1D95", s: "#C084FC" },
    { name: "الفيروزيّ العصريّ", p: "#115E59", s: "#0EA5E9" },
    { name: "الكحليّ الداكن", p: "#0F172A", s: "#B8862D" }
  ];
  let pricingData = {
    currencyLabel: "ل.س",
    currencyUsdLabel: "$",
    aiPrice: 0,
    aiPriceUsd: 0,
    aiDailyLimit: 20,
    multWeek: 0.35,
    multMonth: 1,
    mult6Months: 5,
    multYear: 9,
    shamcashImage: "",
    shamcashNote: "",
    bankAccountInfo: "",
    courses: [],
    bundles: [],
  };

  const COURSE_ARABIC_TITLES = {
    "irab-level1": "النحو - المستوى الأول",
    "irab-level2": "النحو - المستوى الثاني",
    "irab-level3": "التطبيق الإعرابيّ المتقدّم (المستوى الثالث)",
  };

  const TEACHER_SPECIALTIES = [
    "اللغة العربيّة",
    "الرياضيّات",
    "الفيزياء",
    "الكيمياء",
    "علم الأحياء (العلوم)",
    "اللغة الإنكليزيّة",
    "اللغة الفرنسيّة",
    "التاريخ",
    "الجغرافيا",
    "الفلسفة والعلوم الإنسانيّة",
    "التربية الدينيّة الإسلاميّة",
    "المعلوماتيّة والبرمجة",
    "التربية الوطنيّة",
    "الموادّ الجامعيّة — آداب لغة عربيّة",
    "التأسيس الابتدائيّ"
  ];

  const KNOWN_COURSE_CATALOG = [
    { id: "irab-level1", label: "النحو - المستوى الأوّل (irab-level1)" },
    { id: "irab-level2", label: "النحو - المستوى الثاني (irab-level2)" },
    { id: "irab-level3", label: "التطبيق الإعرابيّ المتقدّم - المستوى الثالث (irab-level3)" },
    { id: "g9-arabic", label: "التاسع — اللغة العربيّة (g9-arabic)" },
    { id: "g9-math", label: "التاسع — الرياضيّات (g9-math)" },
    { id: "g9-physics", label: "التاسع — الفيزياء والكيمياء (g9-physics)" },
    { id: "g9-science", label: "التاسع — علم الأحياء (g9-science)" },
    { id: "g9-english", label: "التاسع — اللغة الإنكليزيّة (g9-english)" },
    { id: "g9-french", label: "التاسع — اللغة الفرنسيّة (g9-french)" },
    { id: "g12s-arabic", label: "البكالوريا العلميّ — اللغة العربيّة (g12s-arabic)" },
    { id: "g12s-math", label: "البكالوريا العلميّ — الرياضيّات (g12s-math)" },
    { id: "g12s-physics", label: "البكالوريا العلميّ — الفيزياء (g12s-physics)" },
    { id: "g12s-chemistry", label: "البكالوريا العلميّ — الكيمياء (g12s-chemistry)" },
    { id: "g12s-science", label: "البكالوريا العلميّ — علم الأحياء (g12s-science)" },
    { id: "g12l-arabic", label: "البكالوريا الأدبيّ — اللغة العربيّة (g12l-arabic)" },
    { id: "g12l-philosophy", label: "البكالوريا الأدبيّ — الفلسفة (g12l-philosophy)" },
    { id: "g12l-history", label: "البكالوريا الأدبيّ — التاريخ (g12l-history)" },
    { id: "g12l-geo", label: "البكالوريا الأدبيّ — الجغرافيا (g12l-geo)" },
    { id: "uni-y1-s1", label: "الجامعة — السنة الأولى / الفصل الأوّل (uni-y1-s1)" },
    { id: "uni-y1-s2", label: "الجامعة — السنة الأولى / الفصل الثاني (uni-y1-s2)" },
    { id: "uni-y2-s1", label: "الجامعة — السنة الثانية / الفصل الأوّل (uni-y2-s1)" },
    { id: "uni-y2-s2", label: "الجامعة — السنة الثانية / الفصل الثاني (uni-y2-s2)" },
    { id: "uni-y3-s1", label: "الجامعة — السنة الثالثة / الفصل الأوّل (uni-y3-s1)" },
    { id: "uni-y3-s2", label: "الجامعة — السنة الثالثة / الفصل الثاني (uni-y3-s2)" },
    { id: "uni-y4-s1", label: "الجامعة — السنة الرابعة / الفصل الأوّل (uni-y4-s1)" },
    { id: "uni-y4-s2", label: "الجامعة — السنة الرابعة / الفصل الثاني (uni-y4-s2)" }
  ];

  function parseSelectedSubjects(raw) {
    const str = String(raw || "").trim();
    if (!str) return [];
    if (str.startsWith("[")) {
      try {
        const arr = JSON.parse(str);
        if (Array.isArray(arr)) {
          return arr
            .filter((x) => x && (x.id || x.title))
            .map((x) => ({
              id: String(x.id || ("sub-" + Math.random().toString(36).slice(2, 7))).trim(),
              title: String(x.title || x.id).trim()
            }));
        }
      } catch (_) {}
    }
    return str.split(",").map((s) => s.trim()).filter(Boolean).map((sid) => {
      const cat = KNOWN_COURSE_CATALOG.find((x) => x.id === sid);
      return { id: sid, title: cat ? cat.label.replace(/\s*\([^)]+\)$/, "") : sid };
    });
  }


  let teacherPlansData = { plans: [], shamcashImage: "", shamcashNote: "", bankAccountInfo: "" };
  let teacherCvPdfBase64 = "";
  let teacherCvPdfName = "";
  let teacherPayProofBase64 = "";
  let teacherAppMode = "hosted";

  // درس تشخيصيّ افتراضيّ جاهز للتجربة الفوريّة حتى قبل رفع دروس من لوحة الإدارة
  const BUILTIN_DIAG_LESSON = {
    lessonId: "builtin-mudari-mabni",
    title: "التمييز بين المضارع المبنيّ والمعرب (تجريبيّ)",
    questions: [
      {
        q: "في جملة: «الطالباتُ لن يُهمِلْنَ واجباتِهِنَّ»، الفعل «يُهمِلْنَ» هو:",
        options: [
          { text: "مبنيّ على السكون في محلّ نصب", correct: true },
          { text: "معرب منصوب بالفتحة", tag: "توهّم أنّ أداة النصب تُلغي البناء" },
          { text: "معرب منصوب بحذف النون", tag: "الخلط بين نون النسوة والأفعال الخمسة" },
          { text: "مبنيّ على الفتح", tag: "النظر إلى حركة النون لا آخر الفعل" }
        ],
        explanations: [
          "القاعدة: نون النسوة تُجمّد الفعل على السكون (بناء)، وأداة النصب تغيّر «محلّه» فقط (في محلّ نصب).",
          "مقارنة بصريّة: «لن يُهمِلَ» (معرب: الفتحة على اللام) ≠ «لن يُهمِلْنَ» (مبنيّ: السكون على اللام، والنون للنسوة).",
          "تشبيه: تخيّل نون النسوة كقفلٍ حديديّ يغلق آخر الفعل على السكون؛ مهما سبقته أدوات نصب أو جزم يبقى القفل مغلقاً."
        ]
      },
      {
        q: "أيّ الأفعال الآتية معرب وليس مبنيّاً؟",
        options: [
          { text: "المُجتهدونَ يَصنَعونَ المجدَ", correct: true },
          { text: "الأمهاتُ يَصنَعْنَ الأجيالَ", tag: "عدم التمييز بين نون النسوة ونون الرفع" },
          { text: "واللهِ لَأَصنَعَنَّ المستحيلَ", tag: "الجهل ببناء المضارع مع نون التوكيد" },
          { text: "لا تَهمِلَنَّ دروسَكَ", tag: "الخلط بين لا الناهية وتأثيرها على المبنيّ" }
        ],
        explanations: [
          "القاعدة: «يصنعون» من الأفعال الخمسة (معرب مرفوع بثبوت النون)، أمّا بقيّة الأفعال فمبنيّة لاتصالها بنون النسوة أو التوكيد.",
          "مقارنة: نون «يصنعون» علامة رفع، أمّا نون «يصنعْنَ» فضمير للنسوة يبني الفعل على السكون.",
          "تشبيه: الأفعال الخمسة مرنة تتغيّر (معربة)، بينما نون النسوة ونون التوكيد المباشرة تُجمّدان الفعل (مبنيّ)."
        ]
      },
      {
        q: "في جملة: «لم يَسْعَ الطالبُ إلّا للخير»، نوع الفعل «يَسْعَ»:",
        options: [
          { text: "معرب مجزوم بحذف حرف العلّة", correct: true },
          { text: "مبنيّ على الفتح", tag: "الانخداع بالفتحة الظاهرة وظنّها علامة بناء" },
          { text: "معرب منصوب بالفتحة", tag: "الخلط بين أدوات الجزم والنصب" },
          { text: "مبنيّ على السكون", tag: "التعميم بأنّ كلّ فعل بعد «لم» ساكن الآخر" }
        ],
        explanations: [
          "القاعدة: «يسعَ» معتلّ الآخر بالألف، وعند جزمه بـ«لم» يُحذف حرف العلّة وتبقى الفتحة دليلاً على الألف المحذوفة.",
          "مقارنة: الأصل «يسعى» → بعد «لم» يصبح «لم يسعَ» (معرب مجزوم بحذف حرف العلّة، وليس مبنيّاً).",
          "تشبيه: الفتحة هنا ليست علامة بناء، بل «أثر قدم» تركته الألف المقصورة قبل أن تُحذف بالجزم."
        ]
      },
      {
        q: "في جملة: «يا طلابُ، هل تَكتُبُنَّ الدرسَ؟»، الفعل «تَكتُبُنَّ»:",
        options: [
          { text: "معرب مرفوع بثبوت النون المحذوفة", correct: true },
          { text: "مبنيّ على الفتح لاتصاله بنون التوكيد", tag: "نسيان شرط الاتصال المباشر بنون التوكيد" },
          { text: "مبنيّ على الضمّ", tag: "اختراع علامة بناء من حركة ما قبل النون" },
          { text: "مبنيّ على السكون", tag: "الخلط بين خطاب الذكور وخطاب الإناث" }
        ],
        explanations: [
          "القاعدة: يُشترط لبناء المضارع مع نون التوكيد أن تتّصل به اتصالاً مباشراً؛ وهنا فصلت بينهما واو الجماعة المحذوفة.",
          "مقارنة: «هل تكتبَنَّ» (مفرد: اتصال مباشر = مبنيّ) ≠ «هل تكتبُنَّ» (جمع: واو جماعة فاصلة = معرب).",
          "تشبيه: وجود واو الجماعة (المشار إليها بالضمّة) يعمل كحاجز يمنع نون التوكيد من إقفال الفعل، فيبقى معرباً."
        ]
      },
      {
        q: "أكمل الجملة بفعل مضارع مبنيّ على الفتح: «واللهِ لـ ...... الحقَّ دائماً».",
        options: [
          { text: "أَقولَنَّ", correct: true },
          { text: "أَقولُ", tag: "عدم إدراك أداة البناء (نون التوكيد)" },
          { text: "يَقُلْنَ", tag: "الخلط بين علامة بناء نون النسوة ونون التوكيد" },
          { text: "تَقولونَ", tag: "الخلط بين نون الأفعال الخمسة ونون التوكيد" }
        ],
        explanations: [
          "القاعدة: يُبنى المضارع على الفتح إذا اتّصلت به نون التوكيد اتصالاً مباشراً مثل «أقولَنَّ».",
          "مقارنة: «يقلْنَ» مبنيّ على السكون (نون النسوة)، أمّا «أقولَنَّ» فمبنيّ على الفتح (نون التوكيد).",
          "تشبيه: نون التوكيد الثقيلة تفتح آخر الفعل بقوّة للتأكيد: «لأقولَنَّ»."
        ]
      }
    ]
  };

  const FREE_SYRIA_FLAG_SVG =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 24" width="28" height="19" style="border-radius:3px;border:1px solid #DFD0BD;display:block;flex-shrink:0;" aria-label="علم سوريا الحرّة">' +
      '<rect width="36" height="8" y="0" fill="#007A3D"/>' +
      '<rect width="36" height="8" y="8" fill="#FFFFFF"/>' +
      '<rect width="36" height="8" y="16" fill="#000000"/>' +
      '<polygon fill="#CE1126" points="9,9.3 9.7,11.4 11.9,11.4 10.1,12.7 10.8,14.8 9,13.5 7.2,14.8 7.9,12.7 6.1,11.4 8.3,11.4"/>' +
      '<polygon fill="#CE1126" points="18,9.3 18.7,11.4 20.9,11.4 19.1,12.7 19.8,14.8 18,13.5 16.2,14.8 16.9,12.7 15.1,11.4 17.3,11.4"/>' +
      '<polygon fill="#CE1126" points="27,9.3 27.7,11.4 29.9,11.4 28.1,12.7 28.8,14.8 27,13.5 25.2,14.8 25.9,12.7 24.1,11.4 26.3,11.4"/>' +
    '</svg>';

  const COUNTRY_GROUPS = [
    {
      group: "سوريا",
      countries: [
        { iso: "sy", code: "+963", name: "سوريا" }
      ]
    },
    {
      group: "الدول العربيّة",
      countries: [
        { iso: "jo", code: "+962",  name: "الأردن" },
        { iso: "ae", code: "+971",  name: "الإمارات" },
        { iso: "bh", code: "+973",  name: "البحرين" },
        { iso: "tn", code: "+216",  name: "تونس" },
        { iso: "dz", code: "+213",  name: "الجزائر" },
        { iso: "km", code: "+269",  name: "جزر القمر" },
        { iso: "dj", code: "+253",  name: "جيبوتي" },
        { iso: "sa", code: "+966",  name: "السعوديّة" },
        { iso: "sd", code: "+249",  name: "السودان" },
        { iso: "so", code: "+252",  name: "الصومال" },
        { iso: "iq", code: "+964",  name: "العراق" },
        { iso: "om", code: "+968",  name: "عُمان" },
        { iso: "ps", code: "+970",  name: "فلسطين" },
        { iso: "qa", code: "+974",  name: "قطر" },
        { iso: "kw", code: "+965",  name: "الكويت" },
        { iso: "lb", code: "+961",  name: "لبنان" },
        { iso: "ly", code: "+218",  name: "ليبيا" },
        { iso: "eg", code: "+20",   name: "مصر" },
        { iso: "ma", code: "+212",  name: "المغرب" },
        { iso: "mr", code: "+222",  name: "موريتانيا" },
        { iso: "ye", code: "+967",  name: "اليمن" }
      ]
    },
    {
      group: "دول العالم",
      countries: [
        { iso: "et", code: "+251",  name: "إثيوبيا" },
        { iso: "az", code: "+994",  name: "أذربيجان" },
        { iso: "am", code: "+374",  name: "أرمينيا" },
        { iso: "ar", code: "+54",   name: "الأرجنتين" },
        { iso: "er", code: "+291",  name: "إريتريا" },
        { iso: "es", code: "+34",   name: "إسبانيا" },
        { iso: "au", code: "+61",   name: "أستراليا" },
        { iso: "ee", code: "+372",  name: "إستونيا" },
        { iso: "sz", code: "+268",  name: "إسواتيني" },
        { iso: "af", code: "+93",   name: "أفغانستان" },
        { iso: "ec", code: "+593",  name: "الإكوادور" },
        { iso: "al", code: "+355",  name: "ألبانيا" },
        { iso: "de", code: "+49",   name: "ألمانيا" },
        { iso: "ag", code: "+1268", name: "أنتيغوا وبربودا" },
        { iso: "ad", code: "+376",  name: "أندورا" },
        { iso: "ao", code: "+244",  name: "أنغولا" },
        { iso: "uy", code: "+598",  name: "أوروغواي" },
        { iso: "uz", code: "+998",  name: "أوزبكستان" },
        { iso: "ug", code: "+256",  name: "أوغندا" },
        { iso: "ua", code: "+380",  name: "أوكرانيا" },
        { iso: "ie", code: "+353",  name: "أيرلندا" },
        { iso: "is", code: "+354",  name: "آيسلندا" },
        { iso: "it", code: "+39",   name: "إيطاليا" },
        { iso: "bb", code: "+1246", name: "بربادوس" },
        { iso: "pt", code: "+351",  name: "البرتغال" },
        { iso: "bn", code: "+673",  name: "بروناي" },
        { iso: "be", code: "+32",   name: "بلجيكا" },
        { iso: "bg", code: "+359",  name: "بلغاريا" },
        { iso: "bz", code: "+501",  name: "بليز" },
        { iso: "bd", code: "+880",  name: "بنغلاديش" },
        { iso: "pa", code: "+507",  name: "بنما" },
        { iso: "bj", code: "+229",  name: "بنين" },
        { iso: "bt", code: "+975",  name: "بوتان" },
        { iso: "bw", code: "+267",  name: "بوتسوانا" },
        { iso: "bf", code: "+226",  name: "بوركينا فاسو" },
        { iso: "bi", code: "+257",  name: "بوروندي" },
        { iso: "ba", code: "+387",  name: "البوسنة والهرسك" },
        { iso: "pl", code: "+48",   name: "بولندا" },
        { iso: "bo", code: "+591",  name: "بوليفيا" },
        { iso: "pe", code: "+51",   name: "بيرو" },
        { iso: "th", code: "+66",   name: "تايلاند" },
        { iso: "tw", code: "+886",  name: "تايوان" },
        { iso: "tm", code: "+993",  name: "تركمانستان" },
        { iso: "tr", code: "+90",   name: "تركيا" },
        { iso: "tt", code: "+1868", name: "ترينيداد وتوباغو" },
        { iso: "td", code: "+235",  name: "تشاد" },
        { iso: "cz", code: "+420",  name: "التشيك" },
        { iso: "cl", code: "+56",   name: "تشيلي" },
        { iso: "tz", code: "+255",  name: "تنزانيا" },
        { iso: "tg", code: "+228",  name: "توغو" },
        { iso: "tv", code: "+688",  name: "توفالو" },
        { iso: "to", code: "+676",  name: "تونغا" },
        { iso: "tl", code: "+670",  name: "تيمور الشرقيّة" },
        { iso: "jm", code: "+1876", name: "جامايكا" },
        { iso: "gi", code: "+350",  name: "جبل طارق" },
        { iso: "me", code: "+382",  name: "الجبل الأسود" },
        { iso: "sb", code: "+677",  name: "جزر سليمان" },
        { iso: "fo", code: "+298",  name: "جزر فارو" },
        { iso: "fk", code: "+500",  name: "جزر فوكلاند" },
        { iso: "mh", code: "+692",  name: "جزر مارشال" },
        { iso: "ky", code: "+1345", name: "جزر كايمان" },
        { iso: "ck", code: "+682",  name: "جزر كوك" },
        { iso: "za", code: "+27",   name: "جنوب أفريقيا" },
        { iso: "ss", code: "+211",  name: "جنوب السودان" },
        { iso: "ge", code: "+995",  name: "جورجيا" },
        { iso: "dk", code: "+45",   name: "الدنمارك" },
        { iso: "dm", code: "+1767", name: "دومينيكا" },
        { iso: "do", code: "+1809", name: "الدومينيكان" },
        { iso: "cv", code: "+238",  name: "الرأس الأخضر" },
        { iso: "rw", code: "+250",  name: "رواندا" },
        { iso: "ru", code: "+7",    name: "روسيا" },
        { iso: "by", code: "+375",  name: "روسيا البيضاء" },
        { iso: "ro", code: "+40",   name: "رومانيا" },
        { iso: "zm", code: "+260",  name: "زامبيا" },
        { iso: "zw", code: "+263",  name: "زيمبابوي" },
        { iso: "ws", code: "+685",  name: "ساموا" },
        { iso: "sm", code: "+378",  name: "سان مارينو" },
        { iso: "st", code: "+239",  name: "ساو تومي وبرينسيبي" },
        { iso: "lk", code: "+94",   name: "سريلانكا" },
        { iso: "sk", code: "+421",  name: "سلوفاكيا" },
        { iso: "si", code: "+386",  name: "سلوفينيا" },
        { iso: "sg", code: "+65",   name: "سنغافورة" },
        { iso: "sn", code: "+221",  name: "السنغال" },
        { iso: "sr", code: "+597",  name: "سورينام" },
        { iso: "se", code: "+46",   name: "السويد" },
        { iso: "ch", code: "+41",   name: "سويسرا" },
        { iso: "sl", code: "+232",  name: "سيراليون" },
        { iso: "sc", code: "+248",  name: "سيشل" },
        { iso: "rs", code: "+381",  name: "صربيا" },
        { iso: "tj", code: "+992",  name: "طاجيكستان" },
        { iso: "gm", code: "+220",  name: "غامبيا" },
        { iso: "gh", code: "+233",  name: "غانا" },
        { iso: "gd", code: "+1473", name: "غرينادا" },
        { iso: "gt", code: "+502",  name: "غواتيمالا" },
        { iso: "gy", code: "+592",  name: "غيانا" },
        { iso: "gn", code: "+224",  name: "غينيا" },
        { iso: "gq", code: "+240",  name: "غينيا الاستوائيّة" },
        { iso: "gw", code: "+245",  name: "غينيا بيساو" },
        { iso: "vu", code: "+678",  name: "فانواتو" },
        { iso: "va", code: "+379",  name: "الفاتيكان" },
        { iso: "fr", code: "+33",   name: "فرنسا" },
        { iso: "ph", code: "+63",   name: "الفلبين" },
        { iso: "fi", code: "+358",  name: "فنلندا" },
        { iso: "vn", code: "+84",   name: "فيتنام" },
        { iso: "cy", code: "+357",  name: "قبرص" },
        { iso: "kg", code: "+996",  name: "قيرغيزستان" },
        { iso: "kz", code: "+7",    name: "كازاخستان" },
        { iso: "nc", code: "+687",  name: "كاليدونيا الجديدة" },
        { iso: "hr", code: "+385",  name: "كرواتيا" },
        { iso: "kh", code: "+855",  name: "كمبوديا" },
        { iso: "ca", code: "+1",    name: "كندا" },
        { iso: "cu", code: "+53",   name: "كوبا" },
        { iso: "ci", code: "+225",  name: "كوت ديفوار" },
        { iso: "kr", code: "+82",   name: "كوريا الجنوبيّة" },
        { iso: "kp", code: "+850",  name: "كوريا الشماليّة" },
        { iso: "cr", code: "+506",  name: "كوستاريكا" },
        { iso: "xk", code: "+383",  name: "كوسوفو" },
        { iso: "co", code: "+57",   name: "كولومبيا" },
        { iso: "cg", code: "+242",  name: "الكونغو" },
        { iso: "cd", code: "+243",  name: "الكونغو الديمقراطيّة" },
        { iso: "ki", code: "+686",  name: "كيريباتي" },
        { iso: "ke", code: "+254",  name: "كينيا" },
        { iso: "lv", code: "+371",  name: "لاتفيا" },
        { iso: "la", code: "+856",  name: "لاوس" },
        { iso: "lu", code: "+352",  name: "لوكسمبورغ" },
        { iso: "lr", code: "+231",  name: "ليبيريا" },
        { iso: "lt", code: "+370",  name: "ليتوانيا" },
        { iso: "li", code: "+423",  name: "ليختنشتاين" },
        { iso: "ls", code: "+266",  name: "ليسوتو" },
        { iso: "mt", code: "+356",  name: "مالطا" },
        { iso: "ml", code: "+223",  name: "مالي" },
        { iso: "my", code: "+60",   name: "ماليزيا" },
        { iso: "mu", code: "+230",  name: "موريشيوس" },
        { iso: "mz", code: "+258",  name: "موزمبيق" },
        { iso: "md", code: "+373",  name: "مولدوفا" },
        { iso: "mc", code: "+377",  name: "موناكو" },
        { iso: "na", code: "+264",  name: "ناميبيا" },
        { iso: "nr", code: "+674",  name: "ناورو" },
        { iso: "no", code: "+47",   name: "النرويج" },
        { iso: "at", code: "+43",   name: "النمسا" },
        { iso: "np", code: "+977",  name: "نيبال" },
        { iso: "ne", code: "+227",  name: "النيجر" },
        { iso: "ng", code: "+234",  name: "نيجيريا" },
        { iso: "ni", code: "+505",  name: "نيكاراغوا" },
        { iso: "nz", code: "+64",   name: "نيوزيلندا" },
        { iso: "ht", code: "+509",  name: "هايتي" },
        { iso: "hu", code: "+36",   name: "المجر" },
        { iso: "nl", code: "+31",   name: "هولندا" },
        { iso: "gb", code: "+44",   name: "المملكة المتّحدة" },
        { iso: "us", code: "+1",    name: "الولايات المتّحدة" },
        { iso: "jp", code: "+81",   name: "اليابان" },
        { iso: "gr", code: "+30",   name: "اليونان" }
      ]
    }
  ];

  const SCHOOL_GRADES_15 = [
    "الصفّ الأوّل", "الصفّ الثاني", "الصفّ الثالث", "الصفّ الرابع", "الصفّ الخامس",
    "الصفّ السادس", "الصفّ السابع", "الصفّ الثامن", "الصفّ التاسع",
    "الصفّ العاشر (العلميّ)", "الصفّ العاشر (الأدبيّ)",
    "الحادي عشر (العلميّ)", "الحادي عشر (الأدبيّ)",
    "البكالوريا (العلميّ)", "البكالوريا (الأدبيّ)"
  ];

  const UNI_SEMESTERS = [
    "السنة الأولى — الفصل الأوّل", "السنة الأولى — الفصل الثاني",
    "السنة الثانية — الفصل الأوّل", "السنة الثانية — الفصل الثاني",
    "السنة الثالثة — الفصل الأوّل", "السنة الثالثة — الفصل الثاني",
    "السنة الرابعة — الفصل الأوّل", "السنة الرابعة — الفصل الثاني"
  ];

  function getSavedCode() {
    try { return (localStorage.getItem(CODE_KEY) || "").trim(); } catch (_) { return ""; }
  }
  function saveCode(code) {
    try { localStorage.setItem(CODE_KEY, String(code || "").trim()); } catch (_) {}
  }
  function clearCode() {
    try { localStorage.removeItem(CODE_KEY); } catch (_) {}
  }
  function getSavedTenant() {
    try { return (localStorage.getItem(TENANT_KEY) || "").trim(); } catch (_) { return ""; }
  }
  function saveTenant(tid) {
    try { localStorage.setItem(TENANT_KEY, String(tid || "main").trim() || "main"); } catch (_) {}
  }
  function clearTenant() {
    try { localStorage.removeItem(TENANT_KEY); } catch (_) {}
  }
  function getDeviceId() {
    try {
      let id = localStorage.getItem(DEVICE_KEY);
      if (!id) {
        id = (window.crypto && crypto.randomUUID)
          ? crypto.randomUUID()
          : "dev-" + Math.random().toString(36).slice(2) + Date.now().toString(36);
        localStorage.setItem(DEVICE_KEY, id);
      }
      return id;
    } catch (_) {
      return "dev-session-" + Date.now().toString(36);
    }
  }

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function fmtDate(iso) {
    if (!iso) return "غير محدّد";
    return String(iso).slice(0, 10);
  }

  function fmtNum(n) {
    return (Math.round((Number(n) || 0) * 100) / 100).toString();
  }

  function cleanWaDigits(p) {
    let d = String(p || "").replace(/[^0-9]/g, "");
    if (d.startsWith("00")) d = d.slice(2);
    if (d.startsWith("09")) d = "963" + d.slice(1);
    return d;
  }

  function isClientScopeAllowed(allowedStr, courseId) {
    const raw = String(allowedStr || "").trim(), cid = String(courseId || "").trim();
    if (!raw || raw === "none" || !cid) return false;
    if (raw === "all" || raw === "*") return true;
    for (const t of raw.split(",").map((s) => s.trim()).filter(Boolean)) {
      if (t === "all" || t === "*" || t === cid) return true;
      if (t.startsWith("grade:")) {
        const g = t.slice(6);
        if (cid === g || cid.startsWith(g + "-") || cid.startsWith(g + ":")) return true;
      }
      if (t.startsWith("stage:")) {
        const st = t.slice(6);
        if (st === "irab" && cid.startsWith("irab-")) return true;
        if (st === "university" && cid.startsWith("uni-")) return true;
        if (st === "school" && /^g\d+/.test(cid)) return true;
        if (cid.startsWith(st + "-")) return true;
      }
    }
    return false;
  }

  function renderCountryFlagHtml(iso) {
    const cleanIso = String(iso || "").toLowerCase().trim();
    if (cleanIso === "sy") return FREE_SYRIA_FLAG_SVG;
    if (!cleanIso) return "";
    return (
      '<img src="https://flagcdn.com/w40/' + encodeURIComponent(cleanIso) + '.png" ' +
      'srcset="https://flagcdn.com/w80/' + encodeURIComponent(cleanIso) + '.png 2x" ' +
      'width="28" height="19" alt="' + escapeHtml(cleanIso.toUpperCase()) + '" ' +
      'style="width:28px;height:19px;object-fit:cover;border-radius:3px;border:1px solid #DFD0BD;display:block;flex-shrink:0;" />'
    );
  }

  function isSyriaSelected() {
    const sel = document.getElementById("haSubCountry");
    return !sel || sel.value === "+963";
  }

  function getSelectedDurationMultiplier() {
    const sel = document.getElementById("haSubDuration");
    const days = sel ? Number(sel.value) : 30;
    if (days === 7) return Number(pricingData.multWeek || 0.35);
    if (days === 180) return Number(pricingData.mult6Months || 5);
    if (days === 365) return Number(pricingData.multYear || 9);
    return Number(pricingData.multMonth || 1);
  }

  // =====================================================================
  // حماية النسخ: منع التحديد والنسخ والزرّ الأيمن واختصارات الطباعة
  // =====================================================================
  function isStaffSession() {
    return !!(activeSession && ["super_admin", "teacher", "supervisor"].includes(activeSession.role));
  }
  function notifySessionChange() {
    try {
      window.dispatchEvent(new CustomEvent("ha:session", { detail: activeSession }));
    } catch (_) {}
  }
  window.haGetSession = function () { return activeSession; };
  window.haIsStaff = function () { return isStaffSession(); };
  function isEditableTarget(el) {
    if (isStaffSession()) return true;
    if (!el) return false;
    const tag = (el.tagName || "").toUpperCase();
    return tag === "INPUT" || tag === "TEXTAREA" || el.isContentEditable;
  }

  document.addEventListener("contextmenu", function (e) {
    if (!isEditableTarget(e.target)) e.preventDefault();
  });
  document.addEventListener("copy", function (e) {
    if (!isEditableTarget(e.target)) e.preventDefault();
  });
  document.addEventListener("cut", function (e) {
    if (!isEditableTarget(e.target)) e.preventDefault();
  });
  document.addEventListener("dragstart", function (e) {
    e.preventDefault();
  });
  let lastCaptureLogTs = 0;
  function logCaptureAttempt(reason) {
    if (isStaffSession() || !activeSession) return;
    const now = Date.now();
    try {
      document.body.style.transition = "filter 0.15s";
      document.body.style.filter = "blur(14px)";
      setTimeout(() => { document.body.style.filter = ""; }, 1600);
    } catch (_) {}
    if (now - lastCaptureLogTs < 5000) return;
    lastCaptureLogTs = now;
    const cid = extractCourseFromUrl(window.location.hash) || "الواجهة الرئيسة";
    const devLabel = isIOSDevice() ? "iPhone/iOS" : (isAndroidDevice() ? "Android" : "متصفّح حاسوب");
    const detail = `${reason} | الجهاز: ${devLabel} | الصفحة: ${cid}`;
    try {
      origFetch(`${WORKER_BASE}/api/log`, {
        method: "POST",
        cache: "no-store",
        headers: {
          "Content-Type": "application/json",
          "X-Access-Code": getSavedCode(),
          "X-Device-Id": getDeviceId(),
        },
        body: JSON.stringify({ eventType: "capture_attempt", detail }),
      }).catch(() => {});
    } catch (_) {}
  }

  document.addEventListener("keydown", function (e) {
    if (isStaffSession()) return;
    const k = String(e.key || "").toLowerCase();
    const ctrl = e.ctrlKey || e.metaKey;
    if (k === "printscreen" || e.keyCode === 44) {
      e.preventDefault();
      logCaptureAttempt("مفتاح تصوير الشاشة (PrintScreen)");
      return;
    }
    if ((e.metaKey && e.shiftKey && ["3", "4", "5", "s"].includes(k)) || (e.ctrlKey && e.shiftKey && k === "s")) {
      e.preventDefault();
      logCaptureAttempt("اختصار تصوير شاشة (" + e.key + ")");
      return;
    }
    if (ctrl && ["p", "s", "u"].includes(k)) {
      e.preventDefault();
      if (k === "p") logCaptureAttempt("محاولة طباعة/حفظ PDF (Ctrl+P)");
      return;
    }
    if (ctrl && ["c", "x", "a"].includes(k) && !isEditableTarget(e.target)) {
      e.preventDefault();
      return;
    }
    if (e.key === "F12" || (ctrl && e.shiftKey && ["i", "j", "c"].includes(k))) {
      e.preventDefault();
      logCaptureAttempt("محاولة فتح أدوات المطوّر (DevTools)");
    }
  });
  document.addEventListener("keyup", function (e) {
    if (isStaffSession()) return;
    if (String(e.key || "").toLowerCase() === "printscreen" || e.keyCode === 44) {
      logCaptureAttempt("مفتاح تصوير الشاشة (PrintScreen)");
      try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(""); } catch (_) {}
    }
  });
  window.addEventListener("beforeprint", function () {
    if (!isStaffSession()) logCaptureAttempt("محاولة طباعة الصفحة (beforeprint)");
  });
  // =====================================================================
  // تبديل الهويّة التلقائيّ للمستأجر (الأستاذ المستضاف) واستعادتها
  // =====================================================================
  function applyTenantThemeColors(primary, secondary) {
    let stEl = document.getElementById("haTenantThemeStyle");
    if (!primary && !secondary) {
      if (stEl) stEl.remove();
      return;
    }
    const p = primary || "#6B1D2F";
    const s = secondary || "#B8862D";
    if (!stEl) {
      stEl = document.createElement("style");
      stEl.id = "haTenantThemeStyle";
      document.head.appendChild(stEl);
    }
    stEl.textContent = `
      :root {
        --primary: ${p} !important;
        --accent: ${s} !important;
        --burgundy: ${p} !important;
        --burgundy-dark: ${p} !important;
        --burgundy-light: ${p} !important;
        --gold: ${s} !important;
        --gold-light: ${s} !important;
      }
      header, .site-header, .hero-header {
        background: linear-gradient(135deg, ${p} 0%, #1B1215 100%) !important;
        border-bottom-color: ${s} !important;
      }
      .site-footer {
        background: ${p} !important;
        border-top-color: ${s} !important;
      }
      .tab-btn.active, .grade-tab-btn.active, .uni-year-btn.active, .btn-primary, .chip.active,
      .ha-gate-btn, .ha-gate-tab.active, .ha-diag-tab.active, .ha-mode-btn.active, .haf-fab, .haf-tab.active {
        background: ${p} !important;
        border-color: ${s} !important;
        color: #FFFDF9 !important;
      }
      .ha-diag-box, .ha-gate-card, .course-card.live, .lesson-card {
        border-color: ${s} !important;
        border-top-color: ${p} !important;
      }
      .progress-fill { background: linear-gradient(90deg, ${s}, ${p}) !important; }
    `;
  }

  function syncNavTabsColumns() {
    const navTabs = document.querySelector(".nav-tabs");
    if (!navTabs) return;
    const visibleCount = Array.from(navTabs.children).filter((el) => !el.classList.contains("ha-main-hidden") && el.style.display !== "none").length;
    if (visibleCount > 0) navTabs.style.gridTemplateColumns = `repeat(${visibleCount}, 1fr)`;
  }

  function toggleMainPlatformSections(hide, tenant) {
    document.querySelectorAll(".ha-main-hidden").forEach((el) => el.classList.remove("ha-main-hidden"));
    const stagesTabBtn = document.querySelector('.tab-btn[data-tab="stages"]');
    const backBtn = document.getElementById("backToPortalBtn");
    if (!hide) {
      if (stagesTabBtn) stagesTabBtn.textContent = "المراحل";
      if (backBtn) backBtn.textContent = "→ بوابة المراحل";
      syncNavTabsColumns();
      return;
    }

    const schoolHost = document.getElementById("schoolStagesHost");
    const stagesGrid = document.getElementById("stagesGrid");
    const portalHero = document.getElementById("portalHero");
    if (schoolHost) schoolHost.classList.add("ha-main-hidden");
    if (stagesGrid) stagesGrid.classList.add("ha-main-hidden");
    if (portalHero) portalHero.classList.add("ha-main-hidden");

    // إزالة زرّ «مجّانيّ للزوّار» بالكامل من منصّات الأساتذة المستضافين
    const freeNavBtn = document.getElementById("haInjectedFreeNavBtn");
    if (freeNavBtn) freeNavBtn.remove();

    if (stagesTabBtn) stagesTabBtn.textContent = "🏫 مقرّراتي";
    if (backBtn) backBtn.textContent = "→ مقرّراتي";

    // إخفاء تبويب «المساعد الذكي» فقط إن لم يكن مشمولًا في باقة الأستاذ
    document.querySelectorAll("nav button, .nav-tabs button, .tabs button, [role='tablist'] button").forEach((btn) => {
      const t = (btn.textContent || "").trim();
      if (tenant && !tenant.allowAi && /المساعد الذكي/.test(t)) {
        btn.classList.add("ha-main-hidden");
      }
    });
    syncNavTabsColumns();
  }

  async function renderHostedTenantWorkspace(tenant) {
    let box = document.getElementById("haHostedTenantBox");
    if (!tenant || !tenant.tenantId || tenant.tenantId === "main") {
      if (box) box.remove();
      document.body.classList.remove("ha-hosted-mode");
      toggleMainPlatformSections(false, null);
      return;
    }
    document.body.classList.add("ha-hosted-mode");
    toggleMainPlatformSections(true, tenant);
    const stagesPanel = document.getElementById("tab-stages") || document.querySelector("main") || document.body;
    if (!box) {
      box = document.createElement("section");
      box.id = "haHostedTenantBox";
      box.style.cssText = "max-width:1020px;margin:0 auto 18px;padding:18px;background:#FFFDF9;border:2px solid " + escapeHtml(tenant.secondaryColor || "#B8862D") + ";border-radius:16px;box-shadow:0 8px 24px rgba(0,0,0,0.08);direction:rtl;";
      if (stagesPanel.firstChild) stagesPanel.insertBefore(box, stagesPanel.firstChild);
      else stagesPanel.appendChild(box);
    }
    box.innerHTML = `<div style="text-align:center;color:#5F474C;padding:12px;">جارٍ تحميل مقرّرات ${escapeHtml(tenant.platformTitle || tenant.teacherName || "المنصّة")}...</div>`;
    try {
      const data = await getCachedPricing(tenant.tenantId, isStaffSession());
      const list = (data && data.ok && data.courses) || [];
      const attIdsSet = new Set((data && data.ok && Array.isArray(data.attachmentCourseIds)) ? data.attachmentCourseIds : []);

      const uploadedMap = new Map(list.map((c) => [c.course_id, c]));
      const selectedItems = parseSelectedSubjects(tenant.selectedSubjects);
      const cards = [...list];
      selectedItems.forEach((item) => {
        const sid = item.id;
        const scopedId = sid.startsWith(tenant.tenantId + "-") ? sid : (tenant.tenantId + "-" + sid);
        if (!uploadedMap.has(scopedId) && !uploadedMap.has(sid)) {
          const hasAtts = attIdsSet.has(scopedId);
          cards.push({
            course_id: scopedId,
            title: item.title,
            summary: hasAtts
              ? "مقرّر يحتوي على مرفقات وملفّات مرفوعة جاهزة للتصفّح."
              : (isStaffSession() ? "قالب مادّة فارغ — اضغط زرّ الإدارة أدناه لرفع ملفّاتك ودروسك الخاصّة." : "لم تُرفع ملفّات لهذه المادّة بعد."),
            _empty: !hasAtts
          });
        }
      });

      const prefix = tenant.tenantId + "-";
      const classifyCard = (c) => {
        const rawId = String(c.course_id || "").startsWith(prefix) ? String(c.course_id).slice(prefix.length) : String(c.course_id || "");
        const mSch = rawId.match(/^(g\d+[sl]?)-(f[12])-/i);
        if (mSch) return { cat: "school", subKey: mSch[1].toLowerCase(), sem: mSch[2].toLowerCase() };
        const mUni = rawId.match(/^(uni-y[1-4])/i);
        if (mUni) return { cat: "uni", subKey: mUni[1].toLowerCase(), sem: rawId.includes("-s2-") ? "s2" : "s1" };
        if (/^uni-unified/i.test(rawId)) return { cat: "uni", subKey: "uni-unified", sem: "all" };
        if (/^irab-/i.test(rawId)) return { cat: "irab", subKey: "irab", sem: "all" };
        return { cat: "other", subKey: "other", sem: "all" };
      };

      const enriched = cards.map((c) => Object.assign({}, c, { _meta: classifyCard(c) }));
      const hasSchool = enriched.some((c) => c._meta.cat === "school");
      const hasUni = enriched.some((c) => c._meta.cat === "uni");
      const hasIrab = enriched.some((c) => c._meta.cat === "irab");
      const hasOther = enriched.some((c) => c._meta.cat === "other");
      const useFilters = enriched.length > 10 || ((hasSchool ? 1 : 0) + (hasUni ? 1 : 0) + (hasIrab ? 1 : 0) + (hasOther ? 1 : 0) > 1);

      const gradeNamesMap = {
        g1: "الصفّ الأوّل", g2: "الصفّ الثاني", g3: "الصفّ الثالث", g4: "الصفّ الرابع", g5: "الصفّ الخامس",
        g6: "الصفّ السادس", g7: "الصفّ السابع", g8: "الصفّ الثامن", g9: "الصفّ التاسع",
        g10s: "الصفّ العاشر (العلميّ)", g10l: "الصفّ العاشر (الأدبيّ)",
        g11s: "الحادي عشر (العلميّ)", g11l: "الحادي عشر (الأدبيّ)",
        g12s: "البكالوريا (العلميّ)", g12l: "البكالوريا (الأدبيّ)"
      };
      const uniYearNamesMap = {
        "uni-y1": "السنة الأولى", "uni-y2": "السنة الثانية", "uni-y3": "السنة الثالثة",
        "uni-y4": "السنة الرابعة", "uni-unified": "اللغة الأجنبيّة الموحّدة"
      };

      const availGrades = Object.keys(gradeNamesMap).filter((gid) => enriched.some((c) => c._meta.cat === "school" && c._meta.subKey === gid));
      const availUniYears = Object.keys(uniYearNamesMap).filter((yid) => enriched.some((c) => c._meta.cat === "uni" && c._meta.subKey === yid));

      let activeCat = hasSchool ? "school" : (hasUni ? "uni" : (hasIrab ? "irab" : "all"));
      let activeGrade = availGrades[0] || "";
      let activeSem = "f1";
      let activeUniYear = availUniYears[0] || "";
      let searchTerm = "";

      box.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;border-bottom:1px solid #EADECF;padding-bottom:10px;margin-bottom:14px;">
          <div>
            <h2 style="margin:0;color:${escapeHtml(tenant.primaryColor || "#6B1D2F")};font-size:1.3rem;">🏫 ${escapeHtml(tenant.platformTitle || "منصّة الأستاذ")}</h2>
            <div style="font-size:0.86rem;color:#5F474C;">مرحبًا بك لدى ${escapeHtml(tenant.teacherName || "")} — جميع المقرّرات أدناه خاصّة بهذه المنصّة فقط (${enriched.length} مقرّر).</div>
          </div>
          ${tenant.whatsapp ? `<a href="https://wa.me/${escapeHtml(cleanWaDigits(tenant.whatsapp))}" target="_blank" rel="noopener" class="ha-gate-btn wa-green" style="width:auto;margin:0;padding:7px 14px;">📲 تواصل مباشر</a>` : ""}
        </div>
        <div id="haHostedFilterBar"></div>
        <div id="haHostedCardsGrid"></div>
      `;

      const filterBar = document.getElementById("haHostedFilterBar");
      const cardsHost = document.getElementById("haHostedCardsGrid");

      function renderCardsGrid() {
        if (!enriched.length) {
          cardsHost.innerHTML = `<div style="text-align:center;color:#5F474C;padding:18px;">لم تُرفع مقرّرات في هذه المنصّة بعد.</div>`;
          return;
        }
        let filtered = enriched;
        if (searchTerm) {
          const q = searchTerm.toLowerCase();
          filtered = enriched.filter((c) => String(c.title || c.course_id).toLowerCase().includes(q));
        } else if (useFilters && activeCat !== "all") {
          filtered = enriched.filter((c) => {
            if (c._meta.cat !== activeCat) return false;
            if (activeCat === "school") {
              if (activeGrade && c._meta.subKey !== activeGrade) return false;
              if (activeSem !== "all" && c._meta.sem !== activeSem) return false;
            }
            if (activeCat === "uni") {
              if (activeUniYear && c._meta.subKey !== activeUniYear) return false;
            }
            return true;
          });
        }

        if (!filtered.length) {
          cardsHost.innerHTML = `<div style="text-align:center;color:#5F474C;padding:16px;">لا توجد موادّ مطابقة لهذا التصنيف.</div>`;
          return;
        }

        cardsHost.innerHTML = `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:12px;">` + filtered.map((c) => `
          <div style="background:#FBF7F0;border:1px solid #DFD0BD;border-radius:12px;padding:14px;display:flex;flex-direction:column;justify-content:space-between;gap:10px;">
            <div>
              <strong style="color:#2A191D;font-size:1rem;">📘 ${escapeHtml(c.title || c.course_id)}</strong>
              ${c.summary ? `<div style="font-size:0.82rem;color:#5F474C;margin-top:4px;">${escapeHtml(c.summary)}</div>` : ""}
            </div>
            ${!c._empty ? `<button type="button" class="ha-gate-btn" data-open-course="${escapeHtml(c.course_id)}" onclick="if(window.haOpenCourse){window.haOpenCourse('${escapeHtml(c.course_id)}','lessons');}else{window.location.hash='course=${encodeURIComponent(c.course_id)}';}">📖 فتح المقرّر والمرفقات</button>` : `<span class="ha-soon-tag" style="text-align:center;">قالب فارغ — بانتظار رفع الملفّات</span>`}
            ${isStaffSession() ? `<button type="button" class="ha-gate-btn wa-green" style="margin-top:0;" data-hosted-att-id="${escapeHtml(c.course_id)}" data-hosted-att-title="${escapeHtml(c.title || c.course_id)}">⚙️ إدارة المادّة / الدكاترة / رفع ملفّات</button>` : ""}
          </div>
        `).join("") + `</div>`;

        cardsHost.querySelectorAll("[data-hosted-att-id]").forEach((btn) => {
          btn.addEventListener("click", () => {
            openAttachmentsUploader(btn.getAttribute("data-hosted-att-id"), btn.getAttribute("data-hosted-att-title"), () => {
              renderHostedTenantWorkspace(tenant);
            });
          });
        });
      }

      function renderFilterBar() {
        if (!useFilters) { filterBar.innerHTML = ""; return; }
        let subHtml = "";
        if (!searchTerm && activeCat === "school" && availGrades.length) {
          subHtml = `
            <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;">
              ${availGrades.map((gid) => `<button type="button" class="ha-staff-btn-sm ${gid === activeGrade ? "ok" : ""}" data-hf-grade="${gid}">${escapeHtml(gradeNamesMap[gid])}</button>`).join("")}
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px;">
              <button type="button" class="ha-staff-btn-sm ${activeSem === "f1" ? "ok" : ""}" data-hf-sem="f1">📘 الفصل الأوّل (ف1)</button>
              <button type="button" class="ha-staff-btn-sm ${activeSem === "f2" ? "ok" : ""}" data-hf-sem="f2">📗 الفصل الثاني (ف2)</button>
              <button type="button" class="ha-staff-btn-sm ${activeSem === "all" ? "ok" : ""}" data-hf-sem="all">كلا الفصلَين</button>
            </div>`;
        } else if (!searchTerm && activeCat === "uni" && availUniYears.length) {
          subHtml = `
            <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;">
              ${availUniYears.map((yid) => `<button type="button" class="ha-staff-btn-sm ${yid === activeUniYear ? "ok" : ""}" data-hf-uni="${yid}">${escapeHtml(uniYearNamesMap[yid])}</button>`).join("")}
            </div>`;
        }

        filterBar.innerHTML = `
          <div style="background:#FFFDF9;border:1px solid #DFD0BD;border-radius:12px;padding:10px;margin-bottom:14px;">
            <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;justify-content:space-between;">
              <div style="display:flex;flex-wrap:wrap;gap:5px;">
                ${hasSchool ? `<button type="button" class="ha-staff-btn-sm ${activeCat === "school" ? "ok" : ""}" data-hf-cat="school">🏫 المراحل المدرسيّة</button>` : ""}
                ${hasUni ? `<button type="button" class="ha-staff-btn-sm ${activeCat === "uni" ? "ok" : ""}" data-hf-cat="uni">🏛️ المرحلة الجامعيّة</button>` : ""}
                ${hasIrab ? `<button type="button" class="ha-staff-btn-sm ${activeCat === "irab" ? "ok" : ""}" data-hf-cat="irab">📘 النحو والإعراب</button>` : ""}
                ${hasOther ? `<button type="button" class="ha-staff-btn-sm ${activeCat === "other" ? "ok" : ""}" data-hf-cat="other">✨ موادّ أخرى</button>` : ""}
                <button type="button" class="ha-staff-btn-sm ${activeCat === "all" ? "ok" : ""}" data-hf-cat="all">📋 الكلّ (${enriched.length})</button>
              </div>
              <input type="search" id="haHostedSearchInp" class="ha-gate-input" style="max-width:240px;padding:6px 10px;font-size:0.84rem;" value="${escapeHtml(searchTerm)}" placeholder="🔍 بحث سريع في الموادّ..." />
            </div>
            ${subHtml}
          </div>
        `;

        filterBar.querySelectorAll("[data-hf-cat]").forEach((b) => {
          b.addEventListener("click", () => { activeCat = b.getAttribute("data-hf-cat"); searchTerm = ""; renderFilterBar(); renderCardsGrid(); });
        });
        filterBar.querySelectorAll("[data-hf-grade]").forEach((b) => {
          b.addEventListener("click", () => { activeGrade = b.getAttribute("data-hf-grade"); renderFilterBar(); renderCardsGrid(); });
        });
        filterBar.querySelectorAll("[data-hf-sem]").forEach((b) => {
          b.addEventListener("click", () => { activeSem = b.getAttribute("data-hf-sem"); renderFilterBar(); renderCardsGrid(); });
        });
        filterBar.querySelectorAll("[data-hf-uni]").forEach((b) => {
          b.addEventListener("click", () => { activeUniYear = b.getAttribute("data-hf-uni"); renderFilterBar(); renderCardsGrid(); });
        });
        const sInp = document.getElementById("haHostedSearchInp");
        if (sInp) {
          sInp.addEventListener("input", () => { searchTerm = sInp.value.trim(); renderCardsGrid(); });
        }
      }

      renderFilterBar();
      renderCardsGrid();
    } catch (_) {
      box.innerHTML = `<div style="text-align:center;color:#8E1F32;">تعذّر تحميل مقرّرات المنصّة.</div>`;
    }
  }


  function applyGateBranding(tenantInfo) {
    const gAv = gate.querySelector(".ha-gate-avatar");
    const gTitle = gate.querySelector(".ha-gate-title");
    const gBadge = gate.querySelector(".ha-gate-badge");
    const gTabs = gate.querySelector(".ha-gate-tabs");
    const gTchTab = gate.querySelector('.ha-gate-tab[data-pane="teacher"]');
    const gTchPane = gate.querySelector("#haPane-teacher");
    const gLoginTab = gate.querySelector('.ha-gate-tab[data-pane="login"]');
    const gLoginPane = gate.querySelector("#haPane-login");

    if (tenantInfo && tenantInfo.tenantId && tenantInfo.tenantId !== "main") {
      const tTitle = tenantInfo.platformTitle || ("منصّة " + (tenantInfo.teacherName || "الأستاذ"));
      if (gTitle) gTitle.textContent = tTitle;
      if (gBadge) gBadge.textContent = "بوابة الدخول المخصّصة للطلبة والزوّار";
      if (gTchTab) {
        const wasActive = gTchTab.classList.contains("active");
        gTchTab.style.display = "none";
        gTchTab.classList.remove("active");
        if (wasActive && gLoginTab && gLoginPane) {
          gate.querySelectorAll(".ha-gate-tab").forEach((b) => b.classList.toggle("active", b === gLoginTab));
          gate.querySelectorAll(".ha-gate-pane").forEach((p) => p.classList.toggle("active", p === gLoginPane));
        }
      }
      if (gTchPane) {
        gTchPane.classList.remove("active");
        gTchPane.style.display = "none";
      }
      if (gTabs) gTabs.style.gridTemplateColumns = "repeat(3, 1fr)";
      if (gAv) {
        if (tenantInfo.showAvatar !== false && tenantInfo.avatarUrl) {
          gAv.src = tenantInfo.avatarUrl;
          gAv.alt = tenantInfo.teacherName || tTitle;
          gAv.style.display = "block";
        } else {
          gAv.style.display = "none";
        }
      }
    } else {
      if (gTitle) gTitle.textContent = "مِنصَّةُ الأستاذِ حسَّان الحموي التَّعليميَّة الذَّكيَّة";
      if (gBadge) gBadge.textContent = "بوابة الدخول المخصّصة للطلبة والزوّار والأساتذة";
      if (gTchTab) gTchTab.style.display = "";
      if (gTchPane) gTchPane.style.display = "";
      if (gTabs) gTabs.style.gridTemplateColumns = "repeat(4, 1fr)";
      if (gAv) {
        gAv.src = DEFAULT_BRANDING.avatar;
        gAv.alt = "الأستاذ حسّان الحموي";
        gAv.style.display = "block";
      }
    }
  }

  function applyTenantBranding(tenant) {
    const titleEl = document.getElementById("siteTitle");
    const footerTitleEl = document.getElementById("footerTitle");
    const avatarEl = document.querySelector(".teacher-avatar");
    const waFloat = document.querySelector(".wa-float");

    if (!tenant || !tenant.tenantId || tenant.tenantId === "main") {
      resetToMainBranding();
      return;
    }

    const tTitle = tenant.platformTitle || `منصّة ${tenant.teacherName || "الأستاذ"} التعليميّة`;
    document.title = tTitle;
    if (titleEl) titleEl.textContent = tTitle;
    if (footerTitleEl) footerTitleEl.textContent = tTitle;

    if (avatarEl) {
      if (tenant.showAvatar === false || !tenant.avatarUrl) {
        avatarEl.style.display = "none";
      } else {
        avatarEl.style.display = "";
        avatarEl.src = tenant.avatarUrl;
      }
    }
    if (waFloat && tenant.whatsapp) {
      const digits = cleanWaDigits(tenant.whatsapp);
      if (digits) waFloat.href = `https://wa.me/${digits}`;
    }
    applyGateBranding(tenant);
    applyTenantThemeColors(tenant.primaryColor, tenant.secondaryColor);
    renderHostedTenantWorkspace(tenant);
  }

  function resetToMainBranding() {
    const titleEl = document.getElementById("siteTitle");
    const footerTitleEl = document.getElementById("footerTitle");
    const avatarEl = document.querySelector(".teacher-avatar");
    const waFloat = document.querySelector(".wa-float");

    if (URL_TENANT_PARAM && activeGateTenantInfo) {
      const tInfo = activeGateTenantInfo;
      const tTitle = tInfo.platformTitle || ("منصّة " + (tInfo.teacherName || "الأستاذ"));
      document.title = tTitle;
      if (titleEl) titleEl.textContent = tTitle;
      if (footerTitleEl) footerTitleEl.textContent = tTitle;
      if (avatarEl) {
        if (tInfo.showAvatar !== false && tInfo.avatarUrl) {
          avatarEl.style.display = "";
          avatarEl.src = tInfo.avatarUrl;
        } else {
          avatarEl.style.display = "none";
        }
      }
      applyGateBranding(tInfo);
      applyTenantThemeColors(tInfo.primaryColor, tInfo.secondaryColor);
      renderHostedTenantWorkspace(null);
      return;
    }

    document.title = DEFAULT_BRANDING.title;
    if (titleEl) titleEl.textContent = DEFAULT_BRANDING.title;
    if (footerTitleEl) footerTitleEl.textContent = DEFAULT_BRANDING.title;
    if (avatarEl) {
      avatarEl.style.display = "";
      avatarEl.src = DEFAULT_BRANDING.avatar;
    }
    if (waFloat) waFloat.href = DEFAULT_BRANDING.whatsappDirect;
    applyGateBranding(null);
    applyTenantThemeColors("", "");
    renderHostedTenantWorkspace(null);
  }

  // حقن ترويستَي الكود والجهاز ومنع التخزين المؤقّت مع الطلبات المحميّة
  window.fetch = async function (input, init) {
    const urlStr = typeof input === "string" ? input : (input && input.url) || "";
    const isPublicEndpoint =
      urlStr.includes("/api/login") ||
      urlStr.includes("/api/visitor/register") ||
      urlStr.includes("/api/subscribe") ||
      urlStr.includes("/api/pricing") ||
      urlStr.includes("/api/teacher/apply") ||
      urlStr.includes("/api/teacher/plans") ||
      urlStr.includes("/api/free-content") ||
      urlStr.includes("/api/push/");
    const isWorkerReq = urlStr.startsWith(WORKER_BASE) && !isPublicEndpoint;

    if (urlStr.startsWith(WORKER_BASE) && isWorkerReq) {
      init = Object.assign({ cache: "no-store" }, init);
    }

    if (isWorkerReq) {
      const headers = new Headers(init.headers || {});
      const code = getSavedCode();
      if (code) headers.set("X-Access-Code", code);
      headers.set("X-Device-Id", getDeviceId());
      init.headers = headers;
    }

    const reqMethod = String((init && init.method) || (input && input.method) || "GET").toUpperCase();
    const cleanUrl = urlStr.split("?")[0].replace(/\/+$/, "");
    const isAiPostReq = isWorkerReq && reqMethod === "POST" && (
      cleanUrl === WORKER_BASE ||
      cleanUrl === `${WORKER_BASE}/api/ai` ||
      cleanUrl === `${WORKER_BASE}/api/student/ai/grade-essay` ||
      cleanUrl === `${WORKER_BASE}/api/student/ai/study-plan`
    );

    const res = await origFetch(input, init);

    if (isAiPostReq && res.ok) {
      const hdrRem = res.headers.get("X-AI-Remaining");
      const hdrTenRem = res.headers.get("X-Tenant-AI-Remaining");
      if (hdrRem !== null && hdrRem !== "" && !Number.isNaN(Number(hdrRem))) {
        updateAiRemainingUI(Number(hdrRem), hdrTenRem !== null && hdrTenRem !== "" ? Number(hdrTenRem) : null);
      } else if (activeSession && typeof activeSession.aiRemaining === "number") {
        updateAiRemainingUI(Math.max(0, activeSession.aiRemaining - 1), null);
      }
    }

    if (isWorkerReq && !urlStr.includes("/api/staff/") && res.status === 401) {
      try {
        const clone = res.clone();
        const data = await clone.json();
        const msg = (data && data.error && (data.error.message || data.error)) || "";
        if (msg && !String(msg).includes("النطاق")) {
          clearCode();
          activeSession = null;
          notifySessionChange();
          resetToMainBranding();
          showGate(String(msg));
        }
      } catch (_) {}
    }
    return res;
  };

  function logCourseOpen(courseId) {
    if (!courseId || !activeSession || courseId === lastLoggedCourse) return;
    lastLoggedCourse = courseId;
    origFetch(`${WORKER_BASE}/api/log`, {
      method: "POST",
      cache: "no-store",
      headers: {
        "Content-Type": "application/json",
        "X-Access-Code": getSavedCode(),
        "X-Device-Id": getDeviceId(),
      },
      body: JSON.stringify({ courseId }),
    }).catch(() => {});
  }

  function extractCourseFromUrl(urlLike) {
    const str = String(urlLike || "");
    const idx = str.indexOf("#");
    if (idx === -1) return "";
    const raw = str.slice(idx + 1);
    for (const pair of raw.split("&")) {
      const [k, v] = pair.split("=");
      if (decodeURIComponent(k || "") === "course") return decodeURIComponent(v || "");
    }
    return "";
  }

  const origReplaceState = history.replaceState.bind(history);
  history.replaceState = function (st, title, url) {
    const out = origReplaceState(st, title, url);
    const cid = extractCourseFromUrl(url || window.location.hash);
    if (cid) logCourseOpen(cid);
    return out;
  };

  window.addEventListener("hashchange", function () {
    const cid = extractCourseFromUrl(window.location.hash);
    if (cid) logCourseOpen(cid);
  });

  document.addEventListener(
    "click",
    function (e) {
      if (!activeSession || activeSession.role === "super_admin" || activeSession.allowedCourses === "all") return;
      const target = e.target.closest("[data-open-course]");
      if (!target) return;
      const cid = target.getAttribute("data-open-course");
      if (cid && !activeSession.isGuest && !isClientScopeAllowed(activeSession.allowedCourses, cid)) {
        e.preventDefault();
        e.stopImmediatePropagation();
        alert("هذا المقرّر غير مشمول في كود التفعيل الخاصّ بك حاليًّا.");
      }
    },
    true
  );

  // تنسيقات الحماية والبوابة الخارجيّة وشريط الطالب والمحرّك التشخيصيّ ولوحة الهاتف
  const style = document.createElement("style");
  style.textContent = `
    body {
      -webkit-user-select: none;
      -moz-user-select: none;
      -ms-user-select: none;
      user-select: none;
    }
    input, textarea, select {
      -webkit-user-select: text;
      -moz-user-select: text;
      -ms-user-select: text;
      user-select: text;
    }
    @media print {
      body { display: none !important; }
    }
    #haAuthGate {
      position: fixed;
      inset: 0;
      z-index: 9999;
      background:
        radial-gradient(circle at top right, rgba(184, 134, 45, 0.16), transparent 46%),
        radial-gradient(circle at bottom left, rgba(107, 29, 47, 0.14), transparent 48%),
        #F6EFE6;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 14px;
      overflow-y: auto;
      direction: rtl;
      font-family: "Tajawal", Tahoma, Arial, sans-serif;
    }
    #haAuthGate.hidden { display: none; }
    .ha-gate-card {
      width: 100%;
      max-width: 540px;
      max-height: 95vh;
      overflow-y: auto;
      background: #FFFDF9;
      border: 2px solid #B8862D;
      border-top: 6px solid #6B1D2F;
      border-radius: 16px;
      padding: 20px 18px;
      box-shadow: 0 14px 36px rgba(74, 18, 32, 0.16);
      text-align: center;
    }
    .ha-gate-avatar {
      width: 86px;
      height: 86px;
      border-radius: 50%;
      object-fit: cover;
      border: 3px solid #B8862D;
      box-shadow: 0 6px 18px rgba(74, 18, 32, 0.16);
      margin: 0 auto 8px;
      display: block;
      background: #F6EFE6;
    }
    .ha-gate-badge {
      display: inline-block;
      background: #F9F2E2;
      color: #7D5813;
      border: 1px solid #DFC38A;
      border-radius: 999px;
      padding: 3px 13px;
      font-size: 0.78rem;
      font-weight: 700;
      margin-bottom: 6px;
    }
    .ha-gate-title {
      font-family: "Amiri", "Tajawal", serif;
      color: #4A1220;
      font-size: 1.38rem;
      margin-bottom: 4px;
      line-height: 1.45;
    }
    .ha-gate-tabs {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 5px;
      margin: 10px 0 14px;
      background: #EDE2D3;
      padding: 5px;
      border-radius: 12px;
      border: 1px solid #DFD0BD;
    }
    .ha-gate-tab {
      appearance: none;
      border: none;
      background: transparent;
      color: #5F474C;
      font-family: inherit;
      font-size: 0.78rem;
      font-weight: 700;
      padding: 8px 3px;
      border-radius: 9px;
      cursor: pointer;
    }
    .ha-gate-tab.active {
      background: #6B1D2F;
      color: #FFFDF9;
      box-shadow: 0 2px 8px rgba(74, 18, 32, 0.22);
    }
    .ha-gate-pane { display: none; text-align: right; }
    .ha-gate-pane.active { display: block; }
    .ha-gate-desc { color: #5F474C; font-size: 0.86rem; margin-bottom: 10px; line-height: 1.65; text-align: center; }
    .ha-field { margin-bottom: 10px; }
    .ha-field label { display: block; font-size: 0.82rem; font-weight: 700; color: #4A1220; margin-bottom: 4px; }
    .ha-gate-input, .ha-select, .ha-textarea {
      width: 100%;
      padding: 9px 11px;
      border: 1.5px solid #DFD0BD;
      border-radius: 10px;
      font-family: inherit;
      font-size: 0.92rem;
      color: #2A191D;
      background: #FFFFFF;
      outline: none;
      box-sizing: border-box;
    }
    .ha-textarea { resize: vertical; min-height: 70px; }
    .ha-gate-input.code-box { font-size: 1.05rem; font-weight: 700; text-align: center; direction: ltr; letter-spacing: 1px; margin-bottom: 10px; }
    .ha-gate-input:focus, .ha-select:focus, .ha-textarea:focus { border-color: #B8862D; box-shadow: 0 0 0 3px rgba(184, 134, 45, 0.18); }
    .ha-phone-row { display: flex; align-items: center; gap: 6px; direction: ltr; }
    .ha-phone-row .ha-select { width: 176px; flex-shrink: 0; font-size: 0.82rem; padding: 8px 6px; }
    .ha-country-flag { display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; width: 28px; height: 19px; }
    .ha-box-list {
      border: 1px solid #DFD0BD;
      border-radius: 10px;
      background: #FBF7F0;
      padding: 8px;
      max-height: 230px;
      overflow-y: auto;
      display: grid;
      gap: 6px;
    }
    .ha-sub-item {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      background: #fff;
      border: 1px solid #E6D8C6;
      border-radius: 8px;
      padding: 7px 10px;
      font-size: 0.84rem;
      cursor: pointer;
    }
    .ha-sub-item.disabled { opacity: 0.65; cursor: not-allowed; background: #F7F3ED; }
    .ha-sub-item-left { display: flex; align-items: center; gap: 7px; font-weight: 700; color: #2A191D; flex-wrap: wrap; }
    .ha-price-tag { font-size: 0.78rem; font-weight: 800; color: #6B1D2F; background: #F7EBEE; padding: 2px 8px; border-radius: 999px; white-space: nowrap; }
    .ha-free-tag { font-size: 0.76rem; font-weight: 800; color: #165E3B; background: #E7F5ED; border: 1px solid #89C8A6; padding: 2px 8px; border-radius: 999px; white-space: nowrap; }
    .ha-soon-tag { font-size: 0.76rem; font-weight: 700; color: #7D5813; background: #F9F2E2; border: 1px solid #DFC38A; padding: 2px 8px; border-radius: 999px; white-space: nowrap; }
    .ha-total-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      background: #F9F2E2;
      border: 1px solid #DFC38A;
      border-radius: 10px;
      padding: 8px 12px;
      margin: 10px 0;
      font-size: 0.92rem;
      font-weight: 800;
      color: #4A1220;
    }
    .ha-qr-box { text-align: center; margin: 8px 0; padding: 10px; border: 1px dashed #DFC38A; border-radius: 10px; background: #FFFBF4; font-size: 0.85rem; color: #4A1220; white-space: pre-line; }
    .ha-qr-box img { max-width: 150px; border-radius: 8px; border: 1px solid #DFD0BD; margin-bottom: 6px; }
    .ha-gate-btn {
      width: 100%;
      appearance: none;
      border: 1px solid #4A1220;
      background: linear-gradient(135deg, #4A1220 0%, #6B1D2F 100%);
      color: #FFFDF9;
      font-family: inherit;
      font-size: 0.94rem;
      font-weight: 700;
      padding: 10px 14px;
      border-radius: 10px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      text-decoration: none;
      box-sizing: border-box;
    }
    .ha-gate-btn:disabled { opacity: 0.65; cursor: not-allowed; }
    .ha-gate-btn.wa-green { background: #165E3B; border-color: #10472C; margin-top: 8px; font-size: 0.86rem; }
    .ha-gate-msg { margin-top: 9px; font-size: 0.85rem; font-weight: 700; min-height: 18px; text-align: center; color: #8E1F32; }
    .ha-gate-msg.info { color: #7D5813; }
    .ha-gate-msg.ok { color: #165E3B; }
    .ha-student-bar {
      display: inline-flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: center;
      gap: 8px;
      margin-top: 10px;
      padding: 6px 14px;
      border-radius: 10px;
      background: rgba(255, 253, 249, 0.14);
      border: 1px solid rgba(223, 195, 138, 0.5);
      color: #FFF6E6;
      font-size: 0.84rem;
    }
    .ha-logout-btn, .ha-diag-open-btn, .ha-staff-open-btn {
      appearance: none;
      border: 1px solid #DFC38A;
      background: rgba(74, 18, 32, 0.65);
      color: #FFF6E6;
      font-family: inherit;
      font-size: 0.78rem;
      font-weight: 700;
      padding: 4px 11px;
      border-radius: 8px;
      cursor: pointer;
    }
    .ha-diag-open-btn {
      background: linear-gradient(135deg, #B8862D 0%, #8C621B 100%);
      border-color: #F3D99B;
      color: #FFFDF9;
    }
    .ha-staff-open-btn {
      background: linear-gradient(135deg, #165E3B 0%, #0E4229 100%);
      border-color: #89C8A6;
      color: #FFFDF9;
    }
    .ha-logout-btn:hover, .ha-diag-open-btn:hover, .ha-staff-open-btn:hover { filter: brightness(1.1); }

    /* نافذة المختبر التشخيصيّ + لوحة تحكّم الهاتف */
    #haDiagModal {
      position: fixed;
      inset: 0;
      z-index: 10000;
      background: rgba(42, 25, 29, 0.65);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 12px;
      direction: rtl;
      font-family: "Tajawal", Tahoma, Arial, sans-serif;
    }
    #haDiagModal.hidden { display: none; }
    .ha-diag-box {
      width: 100%;
      max-width: 720px;
      max-height: 92vh;
      overflow-y: auto;
      background: #FFFDF9;
      border: 2px solid #B8862D;
      border-top: 6px solid #6B1D2F;
      border-radius: 16px;
      padding: 18px;
      box-shadow: 0 18px 44px rgba(0, 0, 0, 0.3);
      color: #2A191D;
    }
    .ha-diag-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      border-bottom: 1px solid #EADECF;
      padding-bottom: 10px;
      margin-bottom: 12px;
    }
    .ha-diag-head h3 { margin: 0; color: #6B1D2F; font-size: 1.15rem; }
    .ha-diag-close {
      background: #FBEAEC;
      color: #8E1F32;
      border: 1px solid #DE93A0;
      border-radius: 8px;
      padding: 4px 10px;
      cursor: pointer;
      font-weight: 700;
      font-family: inherit;
    }
    .ha-diag-tabs {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin-bottom: 12px;
    }
    .ha-diag-tab {
      flex: 1;
      min-width: 90px;
      padding: 8px 6px;
      border-radius: 9px;
      border: 1px solid #DFD0BD;
      background: #F6EFE6;
      color: #4A1220;
      font-weight: 700;
      font-size: 0.82rem;
      cursor: pointer;
      font-family: inherit;
    }
    .ha-diag-tab.active {
      background: #6B1D2F;
      color: #FFFDF9;
      border-color: #6B1D2F;
    }
    .ha-diag-lesson-card {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      background: #FBF7F0;
      border: 1px solid #DFD0BD;
      border-radius: 10px;
      padding: 10px 12px;
      margin-bottom: 8px;
    }
    .ha-diag-q-meta { display: flex; justify-content: space-between; font-size: 0.82rem; color: #5F474C; margin-bottom: 8px; }
    .ha-diag-q-text {
      font-size: 1.05rem;
      font-weight: 700;
      color: #4A1220;
      background: #F9F2E2;
      border-right: 4px solid #B8862D;
      padding: 10px 12px;
      border-radius: 9px;
      margin-bottom: 12px;
      line-height: 1.6;
    }
    .ha-diag-opt {
      display: block;
      width: 100%;
      text-align: right;
      padding: 10px 12px;
      margin-bottom: 8px;
      border-radius: 10px;
      border: 1.5px solid #DFD0BD;
      background: #fff;
      color: #2A191D;
      font-family: inherit;
      font-size: 0.94rem;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.15s;
    }
    .ha-diag-opt:hover { border-color: #B8862D; background: #FFFBF4; }
    .ha-diag-opt.selected { border-color: #6B1D2F; background: #F7EBEE; color: #4A1220; font-weight: 700; }
    .ha-diag-opt.correct { border-color: #165E3B; background: #E7F5ED; color: #165E3B; }
    .ha-diag-opt.wrong { border-color: #8E1F32; background: #FBEAEC; color: #8E1F32; }
    .ha-diag-feedback { margin-top: 10px; padding: 10px 12px; border-radius: 10px; font-size: 0.88rem; line-height: 1.65; }
    .ha-diag-feedback.ok { background: #E7F5ED; border: 1px solid #89C8A6; color: #165E3B; }
    .ha-diag-feedback.warn { background: #FFF3CD; border: 1px solid #E5C76B; color: #7A5600; }
    .ha-diag-feedback.err { background: #FBEAEC; border: 1px solid #DE93A0; color: #8E1F32; }
    .ha-diag-stats-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin: 12px 0; text-align: center; }
    .ha-diag-stat { padding: 10px 6px; border-radius: 10px; border: 1px solid #DFD0BD; background: #FBF7F0; }
    .ha-diag-stat strong { display: block; font-size: 1.3rem; }
    .ha-staff-card { background: #FBF7F0; border: 1px solid #DFD0BD; border-radius: 10px; padding: 12px; margin-bottom: 10px; }
    .ha-staff-btn-sm { padding: 5px 10px; border-radius: 8px; border: 1px solid #DFD0BD; background: #EDE2D3; color: #2A191D; font-family: inherit; font-size: 0.78rem; font-weight: 700; cursor: pointer; margin: 2px; }
    .ha-staff-btn-sm.ok { background: #165E3B; color: #fff; border-color: #10472C; }
    .ha-staff-btn-sm.del { background: #FBEAEC; color: #8E1F32; border-color: #DE93A0; }
    body.ha-hosted-mode .stages-section, body.ha-hosted-mode #stagesView, body.ha-hosted-mode [data-main-only], body.ha-hosted-mode .ha-main-hidden { display: none !important; }
    .ha-mode-switch { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; margin-bottom: 12px; }
    .ha-mode-btn { padding: 9px 6px; border-radius: 10px; border: 1.5px solid #DFD0BD; background: #FBF7F0; color: #4A1220; font-weight: 800; font-size: 0.8rem; cursor: pointer; font-family: inherit; }
    .ha-mode-btn.active { background: #6B1D2F; color: #FFFDF9; border-color: #6B1D2F; }
    .ha-free-open-btn, .ha-notif-open-btn {
      appearance: none; border: 1px solid #DFC38A; background: rgba(74, 18, 32, 0.72); color: #FFF6E6;
      font-family: inherit; font-size: 0.78rem; font-weight: 700; padding: 4px 11px; border-radius: 8px; cursor: pointer; position: relative;
    }
    .ha-free-open-btn { background: linear-gradient(135deg, #1E6B7B 0%, #124854 100%); border-color: #8FD3E0; }
    .ha-notif-badge {
      display: inline-block; background: #CE1126; color: #fff; font-size: 0.7rem; font-weight: 800;
      padding: 1px 6px; border-radius: 999px; margin-right: 4px;
    }
    #haFreeModal, #haNotifModal {
      position: fixed; inset: 0; z-index: 10001; background: rgba(42, 25, 29, 0.7);
      display: flex; align-items: center; justify-content: center; padding: 12px; direction: rtl;
      font-family: "Tajawal", Tahoma, Arial, sans-serif;
    }
    #haFreeModal.hidden, #haNotifModal.hidden { display: none; }
    .ha-blind-card {
      background: #141418; color: #FFFDF9; border: 2px solid #F3D99B; border-radius: 14px; padding: 16px; margin-bottom: 12px;
    }
    .ha-blind-card h4 { color: #F3D99B; margin: 0 0 8px; font-size: 1.15rem; }
    .ha-blind-btn {
      padding: 10px 16px; border-radius: 10px; border: 2px solid #F3D99B; background: #B8862D; color: #141418;
      font-weight: 800; font-size: 0.95rem; cursor: pointer; font-family: inherit; margin: 4px;
    }
    .ha-blind-btn.stop { background: #CE1126; color: #fff; border-color: #fff; }
    .ha-chip-wrap { display: flex; flex-wrap: wrap; gap: 6px; padding: 8px; background: #FFFDF9; border: 1px solid #DFD0BD; border-radius: 9px; max-height: 160px; overflow-y: auto; }
    .ha-chip { display: inline-flex; align-items: center; gap: 5px; background: #F6EFE6; border: 1px solid #DFD0BD; border-radius: 999px; padding: 4px 10px; font-size: 0.78rem; font-weight: 700; cursor: pointer; }
    .ha-install-app-btn {
      appearance: none; border: 1px solid #F3D99B; background: linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%);
      color: #FFFDF9; font-family: inherit; font-size: 0.78rem; font-weight: 700;
      padding: 4px 11px; border-radius: 8px; cursor: pointer;
    }
    .ha-push-cta-card {
      background: linear-gradient(135deg, #FFFBF4 0%, #F9F2E2 100%);
      border: 1.5px solid #B8862D; border-radius: 12px; padding: 12px; margin-bottom: 12px;
      display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
    }
    .ha-push-toast {
      position: fixed; top: 14px; left: 50%; transform: translateX(-50%); z-index: 10090;
      width: min(94vw, 440px); background: #4A1220; color: #FFFDF9;
      border: 2px solid #DFC38A; border-radius: 14px; padding: 12px 15px;
      box-shadow: 0 12px 32px rgba(0, 0, 0, 0.34); direction: rtl;
      font-family: "Tajawal", Tahoma, Arial, sans-serif; cursor: pointer;
      animation: haToastIn 0.25s ease;
    }
    @keyframes haToastIn { from { opacity: 0; transform: translate(-50%, -16px); } to { opacity: 1; transform: translate(-50%, 0); } }
    .ha-gate-pwa-bar {
      margin-top: 12px; padding-top: 10px; border-top: 1px dashed #DFD0BD;
      display: flex; flex-wrap: wrap; gap: 6px; justify-content: center;
    }
    .ha-gate-platforms-bar {
      margin: 8px 0 10px;
      padding: 9px 10px;
      background: #FBF7F0;
      border: 1.5px solid #DFC38A;
      border-radius: 12px;
      text-align: right;
    }
    .ha-gate-platforms-bar label {
      display: block;
      font-size: 0.8rem;
      font-weight: 800;
      color: #4A1220;
      margin-bottom: 6px;
    }

  `;
  document.head.appendChild(style);

  const countryOptsHtml = COUNTRY_GROUPS.map(
    (g) =>
      `<optgroup label="${escapeHtml(g.group)}">` +
      g.countries.map((c) => `<option value="${c.code}" data-iso="${c.iso}">${escapeHtml(c.name)} (${c.code})</option>`).join("") +
      `</optgroup>`
  ).join("");

  const gate = document.createElement("div");
  gate.id = "haAuthGate";
  gate.innerHTML = `
    <div class="ha-gate-card">
      <img src="teacher.webp" alt="الأستاذ حسّان الحموي" class="ha-gate-avatar" ${(URL_TENANT_PARAM && URL_TENANT_PARAM !== "main") ? 'style="display:none;"' : ""} />
      <div class="ha-gate-badge">${(URL_TENANT_PARAM && URL_TENANT_PARAM !== "main") ? "بوابة الدخول المخصّصة للطلبة والزوّار" : "بوابة الدخول المخصّصة للطلبة والزوّار والأساتذة"}</div>
      <h2 class="ha-gate-title">مِنصَّةُ الأستاذِ حسَّان الحموي التَّعليميَّة الذَّكيَّة</h2>

      <div class="ha-gate-platforms-bar" id="haGateTenantWrap">
        <label for="haGateTenantSelect">🏫 اختر المنصّة للدخول (كلّ كود يعمل على منصّته حصرًا):</label>
        <select id="haGateTenantSelect" class="ha-select" style="font-weight:700;font-size:0.88rem;padding:8px 10px;">
          <option value="main">مِنصَّةُ الأستاذِ حسَّان الحموي التَّعليميَّة الذَّكيَّة (المنصّة الرئيسة)</option>
        </select>
      </div>

      <div class="ha-gate-tabs" ${(URL_TENANT_PARAM && URL_TENANT_PARAM !== "main") ? 'style="grid-template-columns:repeat(3,1fr);"' : ""}>
        <button type="button" class="ha-gate-tab active" data-pane="login">🔑 دخول</button>
        <button type="button" class="ha-gate-tab" data-pane="visitor">✉️ زائر</button>
        <button type="button" class="ha-gate-tab" data-pane="subscribe">💳 اشتراك</button>
        <button type="button" class="ha-gate-tab" data-pane="teacher" ${(URL_TENANT_PARAM && URL_TENANT_PARAM !== "main") ? 'style="display:none;"' : ""}>👨‍🏫 أستاذ</button>
      </div>

      <!-- 1. دخول بالكود -->
      <div class="ha-gate-pane active" id="haPane-login">
        <p class="ha-gate-desc">أدخل كود التفعيل (HA-XXXX-XXXX) أو كود الزائر (VIS-XXXX) أو كود الأستاذ/الإدارة للدخول.</p>
        <form id="haGateForm">
          <input id="haCodeInput" class="ha-gate-input code-box" type="text" placeholder="HA-XXXX-XXXX أو VIS-XXXX" autocomplete="off" />
          <button id="haGateSubmit" class="ha-gate-btn" type="submit">دخول إلى المنصّة</button>
        </form>
        <div id="haGateMsg" class="ha-gate-msg"></div>
      </div>

      <!-- 2. كود زائر تلقائيّ عبر البريد -->
      <div class="ha-gate-pane" id="haPane-visitor">
        <p class="ha-gate-desc">سجّل بياناتك ليصلك كود زائر مجانيّ (VIS-XXXX) تلقائيًّا إلى بريدك الإلكترونيّ.</p>
        <form id="haGateVisitorForm">
          <div class="ha-field">
            <label for="haVisName">الاسم الثلاثيّ</label>
            <input id="haVisName" class="ha-gate-input" required placeholder="مثال: حسَّان محمود الحموي" />
          </div>
          <div class="ha-field">
            <label for="haVisPhone">رقم الهاتف (اختر الدولة أوّلًا)</label>
            <div class="ha-phone-row">
              <span class="ha-country-flag" id="haVisFlag">${FREE_SYRIA_FLAG_SVG}</span>
              <select id="haVisCountry" class="ha-select">${countryOptsHtml}</select>
              <input id="haVisPhone" class="ha-gate-input" type="tel" required placeholder="9XXXXXXXX" />
            </div>
          </div>
          <div class="ha-field">
            <label for="haVisEmail">البريد الإلكترونيّ</label>
            <input id="haVisEmail" class="ha-gate-input" type="email" required placeholder="example@gmail.com" dir="ltr" />
          </div>
          <button id="haVisBtn" class="ha-gate-btn" type="submit">إرسال كود الزائر إلى بريدي</button>
        </form>
        <div id="haVisMsg" class="ha-gate-msg"></div>
      </div>

      <!-- 3. طلب اشتراك مع التسعيرة والمدّة والباقات -->
      <div class="ha-gate-pane" id="haPane-subscribe">
        <form id="haGateSubForm">
          <div class="ha-field">
            <label for="haSubName">اسم الطالب الثلاثيّ</label>
            <input id="haSubName" class="ha-gate-input" required placeholder="مثال: حسَّان محمود الحموي" />
          </div>
          <div class="ha-field">
            <label for="haSubPhone">الدولة ورقم الهاتف (تُحدّد العملة تلقائيًّا)</label>
            <div class="ha-phone-row">
              <span class="ha-country-flag" id="haSubFlag">${FREE_SYRIA_FLAG_SVG}</span>
              <select id="haSubCountry" class="ha-select">${countryOptsHtml}</select>
              <input id="haSubPhone" class="ha-gate-input" type="tel" required placeholder="9XXXXXXXX" />
            </div>
          </div>
          <div class="ha-field">
            <label for="haSubEmail">البريد الإلكترونيّ (ليصلك كود التفعيل تلقائيًّا)</label>
            <input id="haSubEmail" class="ha-gate-input" type="email" required placeholder="example@gmail.com" dir="ltr" />
          </div>

          <div class="ha-field">
            <label for="haSubDuration">مدّة الاشتراك المطلوبة</label>
            <select id="haSubDuration" class="ha-select">
              <option value="7">أسبوع (7 أيّام)</option>
              <option value="30" selected>شهر (30 يومًا)</option>
              <option value="180">ستّة أشهر (180 يومًا)</option>
              <option value="365">سنة كاملة (365 يومًا)</option>
            </select>
          </div>

          <div class="ha-field">
            <label>الباقات والموادّ المتاحة (اختر ما تريد الاشتراك به):</label>
            <div id="haPricingList" class="ha-box-list">
              <div style="text-align:center;color:#5F474C;font-size:0.84rem;">جارٍ تحميل الموادّ والتسعيرة...</div>
            </div>
          </div>

          <div class="ha-total-bar">
            <span>المجموع النهائيّ:</span>
            <span id="haTotalPrice">0 ل.س</span>
          </div>

          <div id="haPaymentBox" class="ha-qr-box" style="display:none;"></div>

          <div class="ha-field">
            <label for="haSubRef" id="haSubRefLabel">رقم عمليّة شام كاش (اختياريّ)</label>
            <input id="haSubRef" class="ha-gate-input" placeholder="أو أرسل صورة الوصل على واتساب الاشتراكات" />
          </div>
          <button id="haSubBtn" class="ha-gate-btn" type="submit">تثبيت طلب الاشتراك</button>
          <a href="https://wa.me/963953801873" target="_blank" rel="noopener" class="ha-gate-btn wa-green">
            📲 إرسال الوصل عبر واتساب الاشتراكات (+963953801873)
          </a>
        </form>
        <div id="haSubMsg" class="ha-gate-msg"></div>
      </div>

      <!-- 4. بوابة الأساتذة (فصل الأستاذ المستضاف عن المنضمّ للمنصّة الأساسيّة) -->
      <div class="ha-gate-pane" id="haPane-teacher">
        <div class="ha-mode-switch">
          <button type="button" class="ha-mode-btn active" data-tmode="hosted">🏫 امتلاك منصّة مستقلّة (مستضاف)</button>
          <button type="button" class="ha-mode-btn" data-tmode="join">🤝 الانضمام لمنصّتنا الأساسيّة</button>
        </div>
        <p class="ha-gate-desc" id="haTchModeDesc">امتلك منصّتك التعليميّة المستقلّة باسمك وألوانك وصورتك ومقرّراتك وطلّابك المعزولين تمامًا.</p>
        <form id="haGateTeacherForm">
          <div class="ha-field">
            <label for="haTchName">الاسم الكامل واللقب العلميّ</label>
            <input id="haTchName" class="ha-gate-input" required placeholder="مثال: أ. حسَّان محمود الحموي" />
          </div>
          <div class="ha-field">
            <label for="haTchPhone">رقم الواتساب والدولة (تُحدّد عملة الباقات وطريقة الدفع)</label>
            <div class="ha-phone-row">
              <span class="ha-country-flag" id="haTchFlag">${FREE_SYRIA_FLAG_SVG}</span>
              <select id="haTchCountry" class="ha-select">${countryOptsHtml}</select>
              <input id="haTchPhone" class="ha-gate-input" type="tel" required placeholder="9XXXXXXXX" />
            </div>
          </div>
          <div class="ha-field">
            <label for="haTchEmail">البريد الإلكترونيّ (إجباريّ — سيصلك الكود الخاصّ عليه فور التفعيل)</label>
            <input id="haTchEmail" class="ha-gate-input" type="email" required placeholder="example@gmail.com" dir="ltr" />
          </div>
          <div class="ha-field">
            <label for="haTchSpecSelect">التخصّص والمادّة التي تدرّسها</label>
            <select id="haTchSpecSelect" class="ha-select" required>
              <option value="">— اختر التخصّص / المادّة —</option>
              ${TEACHER_SPECIALTIES.map((s) => `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`).join("")}
              <option value="__custom__">➕ تصميم مادّة غير موجودة (إضافة مادّة مخصّصة)</option>
            </select>
            <input id="haTchSpecCustom" class="ha-gate-input" style="display:none;margin-top:6px;" placeholder="اكتب اسم المادّة أو التخصّص الجديد هنا..." />
          </div>
          <div class="ha-field">
            <label for="haTchScopes">المراحل المستهدفة (اختياريّ)</label>
            <input id="haTchScopes" class="ha-gate-input" placeholder="مثال: تاسع، بكالوريا علميّ، مرحلة جامعيّة" />
          </div>
          <div class="ha-field">
            <label for="haTchCv">نبذة مختصرة عن خبرتك وسيرتك الذاتيّة</label>
            <textarea id="haTchCv" class="ha-textarea" placeholder="اكتب مؤهّلك العلميّ وسنوات الخبرة..."></textarea>
          </div>
          <div class="ha-field">
            <label for="haTchCvPdf">إرفاق السيرة الذاتيّة بصيغة PDF (اختياريّ — حدّ أقصى 2MB)</label>
            <input id="haTchCvPdf" class="ha-gate-input" type="file" accept=".pdf,application/pdf" />
            <div id="haTchCvPdfNote" style="font-size:0.78rem;color:#165E3B;margin-top:3px;"></div>
          </div>

          <!-- قسم الباقة والدفع (يظهر للأستاذ المستضاف فقط) -->
          <div id="haTchHostedBlock">
            <div class="ha-field">
              <label>قوالب الموادّ التي تريد تجهيزها في منصّتك المستقلّة (اختياريّ):</label>
              <div class="ha-chip-wrap" id="haTchSubjectsBox">
                ${KNOWN_COURSE_CATALOG.slice(0, 18).map((c) => `<label class="ha-chip"><input type="checkbox" class="ha-tch-subj-cb" value="${escapeHtml(c.id)}" /><span>${escapeHtml(c.label.replace(/\s*\([^)]+\)$/, ""))}</span></label>`).join("")}
              </div>
            </div>
            <div class="ha-field">
              <label for="haTchPlanSelect">الباقة المفضّلة (مُحدّدة من الإدارة)</label>
              <select id="haTchPlanSelect" class="ha-select">
                <option value="">جارٍ تحميل باقات الاستضافة...</option>
              </select>
            </div>
            <div id="haTchPaymentBox" class="ha-qr-box" style="display:none;"></div>
            <div class="ha-field">
              <label for="haTchPayProof">رفع صورة إشعار الدفع (شام كاش أو الحوالة البنكيّة)</label>
              <input id="haTchPayProof" class="ha-gate-input" type="file" accept="image/*" />
              <div id="haTchPayProofNote" style="font-size:0.78rem;color:#165E3B;margin-top:3px;"></div>
            </div>
            <div class="ha-field">
              <label for="haTchPayRef" id="haTchPayRefLabel">رقم عمليّة شام كاش / الحوالة (اختياريّ)</label>
              <input id="haTchPayRef" class="ha-gate-input" placeholder="أدخل رقم العمليّة أو أرفق صورة الوصل أعلاه" />
            </div>
          </div>

          <button id="haTchBtn" class="ha-gate-btn" type="submit">إرسال طلب استضافة أستاذ</button>
        </form>
        <div id="haTchMsg" class="ha-gate-msg"></div>
      </div>

      <div class="ha-gate-pwa-bar" id="haGatePwaBar">
        <button type="button" class="ha-staff-btn-sm ok" id="haGateInstallBtn" style="display:none;">📲 تثبيت التطبيق على الهاتف</button>
        <button type="button" class="ha-staff-btn-sm" id="haGatePushBtn">🔔 تفعيل إشعارات الهاتف</button>
      </div>
    </div>
  `;
  // =====================================================================
  // المختبر التشخيصيّ الذكيّ (واجهة التفاعل + الربط مع السيرفر)
  // =====================================================================
  const diagModal = document.createElement("div");
  diagModal.id = "haDiagModal";
  diagModal.className = "hidden";
  diagModal.innerHTML = `
    <div class="ha-diag-box">
      <div class="ha-diag-head">
        <h3>🧠 المختبر التشخيصيّ الذكيّ</h3>
        <button type="button" class="ha-diag-close" id="haDiagCloseBtn">إغلاق ✕</button>
      </div>
      <div class="ha-diag-tabs">
        <button type="button" class="ha-diag-tab active" data-dtab="lessons">📚 الدروس التشخيصيّة</button>
        <button type="button" class="ha-diag-tab" data-dtab="history">📊 سجلّي التشخيصيّ</button>
      </div>
      <div id="haDiagContent"></div>
    </div>
  `;

  let diagState = null;

  function openDiagnosticModal() {
    if (!diagModal.parentNode) document.body.appendChild(diagModal);
    diagModal.classList.remove("hidden");
    document.body.style.overflow = "hidden";
    diagModal.querySelectorAll(".ha-diag-tab").forEach((b) => {
      b.classList.toggle("active", b.dataset.dtab === "lessons");
    });
    loadDiagnosticLessonsList();
  }

  function closeDiagnosticModal() {
    diagModal.classList.add("hidden");
    document.body.style.overflow = "";
    diagState = null;
  }

  async function loadDiagnosticLessonsList() {
    const box = document.getElementById("haDiagContent");
    if (!box) return;
    box.innerHTML = `<div style="text-align:center;padding:18px;color:#5F474C;">جارٍ تحميل الدروس التشخيصيّة...</div>`;
    let lessons = [];
    try {
      const res = await fetch(`${WORKER_BASE}/api/diagnostic/lessons`);
      const data = await res.json().catch(() => null);
      if (data && data.ok && Array.isArray(data.lessons)) lessons = data.lessons;
    } catch (_) {}

    let html = "";
    if (lessons.length) {
      lessons.forEach((l) => {
        html += `
          <div class="ha-diag-lesson-card">
            <div>
              <strong>${escapeHtml(l.title)}</strong>
              <div style="font-size:0.78rem;color:#5F474C;">${escapeHtml(l.course_id || "اختبار تشخيصيّ")}</div>
            </div>
            <button type="button" class="ha-gate-btn" style="width:auto;padding:7px 14px;font-size:0.84rem;" data-start-diag="${escapeHtml(l.lesson_id)}">ابدأ التشخيص</button>
          </div>`;
      });
    } else {
      html += `
        <div class="ha-diag-lesson-card">
          <div>
            <strong>${escapeHtml(BUILTIN_DIAG_LESSON.title)}</strong>
            <div style="font-size:0.78rem;color:#5F474C;">5 أسئلة تشخيصيّة مع كاشف التردّد والشرح المتحوّل</div>
          </div>
          <button type="button" class="ha-gate-btn" style="width:auto;padding:7px 14px;font-size:0.84rem;" data-start-diag="__builtin__">ابدأ التشخيص</button>
        </div>`;
    }
    box.innerHTML = html;

    box.querySelectorAll("[data-start-diag]").forEach((btn) => {
      btn.addEventListener("click", async function () {
        const lid = btn.getAttribute("data-start-diag");
        if (lid === "__builtin__") {
          startDiagnosticSession(BUILTIN_DIAG_LESSON.lessonId, BUILTIN_DIAG_LESSON.title, BUILTIN_DIAG_LESSON.questions);
          return;
        }
        btn.disabled = true;
        btn.textContent = "جارٍ التحميل...";
        try {
          const r = await fetch(`${WORKER_BASE}/api/diagnostic/lesson?id=${encodeURIComponent(lid)}`);
          const d = await r.json();
          if (d && d.ok && d.data && Array.isArray(d.data.questions)) {
            startDiagnosticSession(d.lessonId, d.title, d.data.questions);
          } else {
            alert((d && d.error) || "تعذّر تحميل الدرس.");
            btn.disabled = false;
            btn.textContent = "ابدأ التشخيص";
          }
        } catch (_) {
          alert("تعذّر الاتصال بالخادم.");
          btn.disabled = false;
          btn.textContent = "ابدأ التشخيص";
        }
      });
    });
  }

  async function loadDiagnosticHistory() {
    const box = document.getElementById("haDiagContent");
    if (!box) return;
    box.innerHTML = `<div style="text-align:center;padding:18px;color:#5F474C;">جارٍ تحميل سجلّك التشخيصيّ...</div>`;
    try {
      const res = await fetch(`${WORKER_BASE}/api/diagnostic/history`);
      const data = await res.json().catch(() => null);
      const list = (data && data.ok && data.history) || [];
      if (!list.length) {
        box.innerHTML = `<div style="text-align:center;padding:18px;color:#5F474C;">لا توجد جلسات تشخيصيّة مسجّلة بعد. ابدأ بأوّل درس!</div>`;
        return;
      }
      box.innerHTML = list.map((h) => `
        <div class="ha-diag-lesson-card" style="flex-direction:column;align-items:stretch;">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <strong>${escapeHtml(h.lesson_title)}</strong>
            <small style="color:#5F474C;">${escapeHtml(String(h.created_at || "").slice(0, 10))}</small>
          </div>
          <div style="font-size:0.82rem;margin-top:4px;">
            <span class="ha-free-tag">واثق: ${h.confident_count}</span>
            <span class="ha-soon-tag">متردّد: ${h.hesitant_count}</span>
            <span class="ha-price-tag">فجوات: ${h.gap_count}</span>
            <span style="color:#5F474C;margin-right:6px;">⏱ ${fmtNum(h.avg_seconds)} ث</span>
          </div>
          ${h.top_tags ? `<div style="font-size:0.8rem;color:#8E1F32;margin-top:4px;"><strong>الفجوات:</strong> ${escapeHtml(h.top_tags)}</div>` : ""}
        </div>`).join("");
    } catch (_) {
      box.innerHTML = `<div style="text-align:center;padding:18px;color:#8E1F32;">تعذّر تحميل السجلّ.</div>`;
    }
  }

  function startDiagnosticSession(lessonId, title, questions) {
    diagState = {
      lessonId,
      title,
      questions,
      index: 0,
      selectedIdx: -1,
      switches: 0,
      qStartTime: Date.now(),
      answered: false,
      tagCounts: {},
      results: []
    };
    renderDiagnosticQuestion();
  }

  function renderDiagnosticQuestion() {
    const box = document.getElementById("haDiagContent");
    if (!box || !diagState) return;
    const qObj = diagState.questions[diagState.index];
    diagState.selectedIdx = -1;
    diagState.switches = 0;
    diagState.qStartTime = Date.now();
    diagState.answered = false;

    const optsHtml = (qObj.options || []).map((opt, idx) => `
      <button type="button" class="ha-diag-opt" data-opt-idx="${idx}">${escapeHtml(opt.text)}</button>
    `).join("");

    box.innerHTML = `
      <div class="ha-diag-q-meta">
        <span>السؤال ${diagState.index + 1} من ${diagState.questions.length}</span>
        <span>${escapeHtml(diagState.title)}</span>
      </div>
      <div class="ha-diag-q-text">${escapeHtml(qObj.q)}</div>
      <div id="haDiagOpts">${optsHtml}</div>
      <button type="button" class="ha-gate-btn" id="haDiagConfirmBtn" disabled>تأكيد الإجابة</button>
      <div id="haDiagFeedbackBox"></div>
    `;

    const confirmBtn = document.getElementById("haDiagConfirmBtn");
    box.querySelectorAll(".ha-diag-opt").forEach((btn) => {
      btn.addEventListener("click", function () {
        if (diagState.answered) return;
        const idx = Number(btn.getAttribute("data-opt-idx"));
        if (diagState.selectedIdx !== -1 && diagState.selectedIdx !== idx) {
          diagState.switches++;
        }
        diagState.selectedIdx = idx;
        box.querySelectorAll(".ha-diag-opt").forEach((b) => b.classList.remove("selected"));
        btn.classList.add("selected");
        confirmBtn.disabled = false;
      });
    });

    confirmBtn.addEventListener("click", function () {
      if (diagState.answered || diagState.selectedIdx === -1) return;
      diagState.answered = true;
      const elapsedSec = Math.max(1, Math.round((Date.now() - diagState.qStartTime) / 100) / 10);
      const chosen = qObj.options[diagState.selectedIdx];
      const isCorrect = !!chosen.correct;
      let status = "gap";
      if (isCorrect) {
        status = (elapsedSec <= 12 && diagState.switches === 0) ? "confident" : "hesitant";
      }

      const tag = !isCorrect ? (chosen.tag || "فجوة في تطبيق القاعدة") : "";
      if (tag) diagState.tagCounts[tag] = (diagState.tagCounts[tag] || 0) + 1;

      diagState.results.push({
        qIndex: diagState.index,
        status,
        seconds: elapsedSec,
        switches: diagState.switches,
        tag
      });

      box.querySelectorAll(".ha-diag-opt").forEach((b, i) => {
        b.disabled = true;
        if (qObj.options[i].correct) b.classList.add("correct");
        else if (i === diagState.selectedIdx && !isCorrect) b.classList.add("wrong");
      });

      const fbBox = document.getElementById("haDiagFeedbackBox");
      const exps = Array.isArray(qObj.explanations) ? qObj.explanations : [];
      const errCount = tag ? (diagState.tagCounts[tag] - 1) : 0;
      const expText = exps.length ? exps[Math.min(errCount, exps.length - 1)] : "";

      if (status === "confident") {
        fbBox.innerHTML = `<div class="ha-diag-feedback ok"><strong>✅ إتقان واثق (${elapsedSec} ث):</strong> أحسنت! أجبت بسرعة ودقّة دون تردّد.</div>`;
      } else if (status === "hesitant") {
        fbBox.innerHTML = `<div class="ha-diag-feedback warn"><strong>⚠️ إجابة صحيحة لكن مع تردّد (${elapsedSec} ث، ${diagState.switches} تبديل):</strong> يُنصح بمراجعة الفكرة لتثبيتها.${expText ? "<br>" + escapeHtml(expText) : ""}</div>`;
      } else {
        fbBox.innerHTML = `<div class="ha-diag-feedback err"><strong>🎯 فجوة مرصودة:</strong> ${escapeHtml(tag)}${expText ? "<br><strong>الشرح المتحوّل:</strong> " + escapeHtml(expText) : ""}</div>`;
      }

      confirmBtn.textContent = (diagState.index + 1 < diagState.questions.length) ? "السؤال التالي ←" : "عرض بطاقة التشخيص الذهنيّ";
      confirmBtn.disabled = false;
      confirmBtn.onclick = function () {
        if (diagState.index + 1 < diagState.questions.length) {
          diagState.index++;
          renderDiagnosticQuestion();
        } else {
          finishDiagnosticSession();
        }
      };
    });
  }

  async function finishDiagnosticSession() {
    const box = document.getElementById("haDiagContent");
    if (!box || !diagState) return;
    const total = diagState.results.length;
    const confident = diagState.results.filter((r) => r.status === "confident").length;
    const hesitant = diagState.results.filter((r) => r.status === "hesitant").length;
    const gaps = diagState.results.filter((r) => r.status === "gap").length;
    const avgSec = total ? Math.round((diagState.results.reduce((a, b) => a + b.seconds, 0) / total) * 10) / 10 : 0;
    const topTags = Object.keys(diagState.tagCounts);

    box.innerHTML = `
      <h4 style="margin:0 0 8px;color:#6B1D2F;">بطاقة التشخيص الذهنيّ — ${escapeHtml(diagState.title)}</h4>
      <div class="ha-diag-stats-grid">
        <div class="ha-diag-stat" style="color:#165E3B;"><strong>${confident}</strong>إتقان واثق</div>
        <div class="ha-diag-stat" style="color:#856404;"><strong>${hesitant}</strong>إجابة مهزوزة</div>
        <div class="ha-diag-stat" style="color:#8E1F32;"><strong>${gaps}</strong>فجوات معرفيّة</div>
      </div>
      <div style="font-size:0.86rem;color:#5F474C;margin-bottom:10px;">متوسّط زمن التفكير: <strong>${avgSec} ثانية</strong> لكلّ سؤال.</div>
      ${topTags.length
        ? `<div class="ha-diag-feedback err"><strong>الفجوات التي تحتاج علاجاً:</strong><ul style="margin:6px 0 0;padding-right:18px;">${topTags.map((t) => `<li>${escapeHtml(t)}</li>`).join("")}</ul></div>`
        : `<div class="ha-diag-feedback ok"><strong>ممتاز!</strong> لم تُرصد أيّ فجوة معرفيّة في هذا الدرس.</div>`
      }
      <div id="haDiagSaveNote" style="font-size:0.8rem;color:#5F474C;margin:10px 0;">جارٍ حفظ النتيجة في ملفّك...</div>
      <button type="button" class="ha-gate-btn" id="haDiagBackBtn">العودة إلى قائمة الدروس</button>
    `;

    document.getElementById("haDiagBackBtn").addEventListener("click", loadDiagnosticLessonsList);

    try {
      const res = await fetch(`${WORKER_BASE}/api/diagnostic/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lessonId: diagState.lessonId,
          lessonTitle: diagState.title,
          totalQuestions: total,
          confidentCount: confident,
          hesitantCount: hesitant,
          gapCount: gaps,
          avgSeconds: avgSec,
          topTags,
          details: diagState.results
        })
      });
      const note = document.getElementById("haDiagSaveNote");
      if (note) note.textContent = res.ok ? "✅ تمّ حفظ بصمتك التشخيصيّة في حسابك بنجاح." : "تعذّر حفظ النتيجة على الخادم.";
    } catch (_) {
      const note = document.getElementById("haDiagSaveNote");
      if (note) note.textContent = "تعذّر الاتصال بالخادم لحفظ النتيجة.";
    }
  }

  diagModal.addEventListener("click", function (e) {
    if (e.target.id === "haDiagCloseBtn" || e.target === diagModal) {
      closeDiagnosticModal();
      return;
    }
    const tab = e.target.closest(".ha-diag-tab");
    if (tab) {
      diagModal.querySelectorAll(".ha-diag-tab").forEach((b) => b.classList.toggle("active", b === tab));
      if (tab.dataset.dtab === "history") loadDiagnosticHistory();
      else loadDiagnosticLessonsList();
    }
  });

  // =====================================================================
  // لوحة تحكّم الهاتف المدمجة (/api/staff/*) للمدير والأساتذة والمشرفين
  // =====================================================================
  // =====================================================================
  // نافذة «مجّانيّ للزوّار» (المكتبة المجّانيّة + القارئ الصوتيّ للمكفوفين + القسم الدينيّ)
  // =====================================================================
  const freeModal = document.createElement("div");
  freeModal.id = "haFreeModal";
  freeModal.className = "hidden";
  freeModal.innerHTML = `
    <div class="ha-diag-box" style="max-width:780px;">
      <div class="ha-diag-head">
        <h3>🎁 القسم المجّانيّ للزوّار والطلّاب</h3>
        <button type="button" class="ha-diag-close" id="haFreeCloseBtn">إغلاق ✕</button>
      </div>
      <div class="ha-diag-tabs" id="haFreeTabs">
        <button type="button" class="ha-diag-tab active" data-ftab="blind">🎧 القارئ الصوتيّ (للمكفوفين)</button>
        <button type="button" class="ha-diag-tab" data-ftab="religion">🕌 القسم الدينيّ</button>
        <button type="button" class="ha-diag-tab" data-ftab="courses">📚 دروس مجّانيّة</button>
      </div>
      <div id="haFreeBody"></div>
    </div>
  `;

  let currentUtterance = null;
  let haFallbackAudio = null;
  let haSpeakStopped = false;

  function stopArabicSpeech() {
    haSpeakStopped = true;
    try { if ("speechSynthesis" in window) window.speechSynthesis.cancel(); } catch (_) {}
    try {
      if (haFallbackAudio) {
        haFallbackAudio.pause();
        haFallbackAudio.currentTime = 0;
      }
    } catch (_) {}
  }

  function pickBestArabicVoice(preferredUri) {
    if (!("speechSynthesis" in window)) return null;
    const voices = window.speechSynthesis.getVoices() || [];
    if (!voices.length) return null;
    if (preferredUri) {
      const exact = voices.find((v) => v.voiceURI === preferredUri || v.name === preferredUri);
      if (exact) return exact;
    }
    const prefs = ["ar-SA", "ar-EG", "ar-JO", "ar-LB", "ar-SY", "ar-AE", "ar"];
    for (const p of prefs) {
      const hit = voices.find((v) => String(v.lang || "").toLowerCase().replace("_", "-").startsWith(p.toLowerCase()));
      if (hit) return hit;
    }
    return voices.find((v) => String(v.lang || "").toLowerCase().startsWith("ar")) || null;
  }

  function splitArabicChunks(text, maxLen) {
    const clean = String(text || "").replace(/\s+/g, " ").trim();
    if (!clean) return [];
    const parts = clean.split(/(?<=[.،؛:!?؟\n])\s+/);
    const chunks = [];
    let cur = "";
    for (const p of parts) {
      if ((cur + " " + p).trim().length <= maxLen) {
        cur = (cur + " " + p).trim();
      } else {
        if (cur) chunks.push(cur);
        if (p.length <= maxLen) {
          cur = p;
        } else {
          for (let i = 0; i < p.length; i += maxLen) chunks.push(p.slice(i, i + maxLen));
          cur = "";
        }
      }
    }
    if (cur) chunks.push(cur);
    return chunks;
  }

  function playFallbackArabicAudio(chunks, idx, rate, onDone) {
    if (haSpeakStopped || idx >= chunks.length) {
      if (typeof onDone === "function") onDone();
      return;
    }
    try {
      if (!haFallbackAudio) haFallbackAudio = new Audio();
      const q = encodeURIComponent(chunks[idx].slice(0, 180));
      haFallbackAudio.src = `https://translate.google.com/translate_tts?ie=UTF-8&tl=ar&client=tw-ob&q=${q}`;
      haFallbackAudio.playbackRate = Number(rate || 1);
      haFallbackAudio.onended = () => playFallbackArabicAudio(chunks, idx + 1, rate, onDone);
      haFallbackAudio.onerror = () => { if (typeof onDone === "function") onDone(); };
      haFallbackAudio.play().catch(() => { if (typeof onDone === "function") onDone(); });
    } catch (_) {
      if (typeof onDone === "function") onDone();
    }
  }

  function speakArabicText(text, rate, opts) {
    const o = opts || {};
    const clean = String(text || "").trim();
    if (!clean) { alert("لا يوجد نصّ لقراءته."); return; }
    stopArabicSpeech();
    haSpeakStopped = false;
    const spd = Number(rate || 1);
    const chunks = splitArabicChunks(clean, 220);
    const voice = pickBestArabicVoice(o.voiceUri || "");

    if ("speechSynthesis" in window && voice) {
      let i = 0;
      const nextChunk = () => {
        if (haSpeakStopped || i >= chunks.length) {
          if (typeof o.onEnd === "function") o.onEnd();
          return;
        }
        const u = new SpeechSynthesisUtterance(chunks[i++]);
        u.lang = voice.lang || "ar-SA";
        u.voice = voice;
        u.rate = spd;
        u.onend = nextChunk;
        u.onerror = () => {
          if (haSpeakStopped) return;
          playFallbackArabicAudio(chunks, i - 1, spd, o.onEnd);
        };
        currentUtterance = u;
        window.speechSynthesis.speak(u);
      };
      nextChunk();
      return;
    }

    // بديل تلقائيّ إذا لم يتوفّر صوت عربيّ في نظام الجهاز
    playFallbackArabicAudio(chunks, 0, spd, o.onEnd);
  }

  if ("speechSynthesis" in window && typeof window.speechSynthesis.getVoices === "function") {
    window.speechSynthesis.getVoices();
    window.speechSynthesis.addEventListener("voiceschanged", () => {
      try { window.dispatchEvent(new Event("ha:voicesready")); } catch (_) {}
    });
  }
  window.haSpeakArabic = speakArabicText;
  window.haStopArabicSpeech = stopArabicSpeech;
  window.haGetArabicVoices = function () {
    if (!("speechSynthesis" in window)) return [];
    return (window.speechSynthesis.getVoices() || []).filter((v) => String(v.lang || "").toLowerCase().startsWith("ar"));
  };

  function openFreeCourseDirectly(courseId) {
    closeFreeModal();
    if (typeof window.haOpenCourse === "function") {
      window.haOpenCourse(courseId, "lessons");
    } else {
      window.location.hash = "course=" + encodeURIComponent(courseId) + "&tab=lessons";
      window.location.reload();
    }
  }

  async function refreshFreePricingData() {
    try {
      const data = await getCachedPricing("main", false);
      if (data && data.ok) pricingData = Object.assign(pricingData, data);
    } catch (_) {}
  }

  function detectReligionSubcategory(course) {
    const txt = (String(course.course_id || "") + " " + String(course.title || "") + " " + String(course.summary || "")).toLowerCase();
    if (/tajweed|تجويد|حفص|مخارج|تلاوة/.test(txt)) return "تجويد";
    if (/fiqh|فقه|عبادات|أحكام شرعي/.test(txt)) return "فقه";
    if (/seerah|sira|سيرة|نبوي/.test(txt)) return "سيرة";
    if (/hadith|حديث|أحاديث/.test(txt)) return "أحاديث";
    if (/tahfiz|hifz|تحفيظ|حفظ القرآن/.test(txt)) return "تحفيظ";
    if (/religion|islamic|ديني|تربية إسلام|قرآن/.test(txt)) return "تجويد";
    return "";
  }

  function openFreeModal(initialTab) {
    if (activeSession && activeSession.tenantId && activeSession.tenantId !== "main") return;
    if (!freeModal.parentNode) document.body.appendChild(freeModal);
    freeModal.classList.remove("hidden");
    document.body.style.overflow = "hidden";
    const tab = initialTab || "blind";
    freeModal.querySelectorAll("[data-ftab]").forEach((b) => b.classList.toggle("active", b.getAttribute("data-ftab") === tab));
    renderFreeTab(tab);
  }

  function closeFreeModal() {
    freeModal.classList.add("hidden");
    document.body.style.overflow = "";
    try { if ("speechSynthesis" in window) window.speechSynthesis.cancel(); } catch (_) {}
  }

  async function renderFreeTab(tab) {
    const body = document.getElementById("haFreeBody");
    if (!body) return;

    if (tab === "blind") {
      body.innerHTML = `
        <div class="ha-blind-card" role="region" aria-label="القارئ الصوتي الذكي للطلبة المكفوفين وضعاف البصر">
          <h4>🎧 القارئ الصوتيّ الذكيّ (للطلبة المكفوفين وضعاف البصر)</h4>
          <p style="font-size:0.9rem;color:#F3E7D3;margin:0 0 10px;">ارفع ملفًّا نصّيًّا (.txt) أو الصق أيّ نصّ دراسيّ هنا، أو اختر من الملفّات الجاهزة أدناه للاستماع إليه بصوت واضح.</p>
          <div class="ha-field">
            <label for="haBlindFile" style="color:#F3D99B;">رفع ملفّ من جهازك (.txt أو .md أو .html)</label>
            <input id="haBlindFile" type="file" accept=".txt,.md,.html,.json" class="ha-gate-input" />
          </div>
          <div class="ha-field">
            <label for="haBlindText" style="color:#F3D99B;">النصّ المراد قراءته صوتيًّا:</label>
            <textarea id="haBlindText" class="ha-textarea" style="min-height:110px;font-size:1rem;" placeholder="الصق النصّ هنا أو ارفع ملفًّا من الأعلى..."></textarea>
          </div>
          <div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:8px;">
            <label style="color:#F3D99B;font-size:0.86rem;">سرعة القراءة:
              <select id="haBlindRate" class="ha-select" style="width:auto;display:inline-block;margin-right:4px;">
                <option value="0.75">بطيئة (0.75x)</option>
                <option value="1" selected>طبيعيّة (1x)</option>
                <option value="1.25">سريعة (1.25x)</option>
                <option value="1.5">سريعة جدًّا (1.5x)</option>
              </select>
            </label>
            <button type="button" class="ha-blind-btn" id="haBlindPlayBtn">▶️ استماع الآن</button>
            <button type="button" class="ha-blind-btn" id="haBlindPauseBtn">⏸️ إيقاف مؤقّت / متابعة</button>
            <button type="button" class="ha-blind-btn stop" id="haBlindStopBtn">⏹️ إيقاف</button>
          </div>
        </div>
        <div style="font-weight:800;color:#4A1220;margin:10px 0 6px;">📂 ملفّات ونصوص جاهزة للاستماع من المنصّة:</div>
        <div id="haBlindReadyList" style="color:#5F474C;font-size:0.86rem;">جارٍ التحميل...</div>
      `;

      document.getElementById("haBlindFile").addEventListener("change", (e) => {
        const f = e.target.files && e.target.files[0];
        if (!f) return;
        const rd = new FileReader();
        rd.onload = () => {
          const txt = String(rd.result || "").replace(/<[^>]+>/g, " ").trim();
          document.getElementById("haBlindText").value = txt;
        };
        rd.readAsText(f, "UTF-8");
      });

      document.getElementById("haBlindPlayBtn").addEventListener("click", () => {
        speakArabicText(document.getElementById("haBlindText").value, document.getElementById("haBlindRate").value);
      });
      document.getElementById("haBlindPauseBtn").addEventListener("click", () => {
        if (!("speechSynthesis" in window)) return;
        if (window.speechSynthesis.paused) window.speechSynthesis.resume();
        else window.speechSynthesis.pause();
      });
      document.getElementById("haBlindStopBtn").addEventListener("click", () => {
        if ("speechSynthesis" in window) window.speechSynthesis.cancel();
      });

      try {
        const res = await origFetch(`${WORKER_BASE}/api/free-content?category=blind`);
        const data = await res.json().catch(() => null);
        const items = (data && data.ok && data.items) || [];
        const listBox = document.getElementById("haBlindReadyList");
        if (!listBox) return;
        listBox.innerHTML = items.length ? items.map((it) => `
          <div class="ha-staff-card">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
              <strong>📄 ${escapeHtml(it.title)}</strong>
              <button type="button" class="ha-staff-btn-sm ok" data-speak-text="${escapeHtml(it.body_text)}">🎧 استماع</button>
            </div>
            ${it.body_text ? `<div style="font-size:0.82rem;color:#5F474C;margin-top:4px;">${escapeHtml(it.body_text.slice(0, 180))}${it.body_text.length > 180 ? "..." : ""}</div>` : ""}
          </div>
        `).join("") : `<div>لا توجد ملفّات جاهزة مرفوعة بعد؛ يمكنك رفع ملفّك الخاصّ أعلاه للاستماع الفوريّ.</div>`;

        listBox.querySelectorAll("[data-speak-text]").forEach((b) => {
          b.addEventListener("click", () => {
            const txt = b.getAttribute("data-speak-text");
            document.getElementById("haBlindText").value = txt;
            speakArabicText(txt, document.getElementById("haBlindRate").value);
          });
        });
      } catch (_) {}
      return;
    }

    if (tab === "religion") {
      body.innerHTML = `
        <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px;" id="haRelFilters">
          <button type="button" class="ha-staff-btn-sm ok" data-relsub="">الكلّ</button>
          <button type="button" class="ha-staff-btn-sm" data-relsub="فقه">الفقه والتعاليم الدينيّة</button>
          <button type="button" class="ha-staff-btn-sm" data-relsub="سيرة">السيرة النبويّة</button>
          <button type="button" class="ha-staff-btn-sm" data-relsub="تجويد">التجويد</button>
          <button type="button" class="ha-staff-btn-sm" data-relsub="أحاديث">الأحاديث النبويّة</button>
          <button type="button" class="ha-staff-btn-sm" data-relsub="تحفيظ">التحفيظ</button>
        </div>
        <div id="haRelList" style="text-align:center;color:#5F474C;padding:12px;">جارٍ تحميل القسم الدينيّ...</div>
      `;
      let relItems = [];
      try {
        const [res] = await Promise.all([
          origFetch(`${WORKER_BASE}/api/free-content?category=religion`),
          refreshFreePricingData()
        ]);
        const data = await res.json().catch(() => null);
        relItems = (data && data.ok && data.items) || [];
      } catch (_) {}

      const relCourses = (pricingData.courses || [])
        .filter((c) => c.access_mode === "free_all")
        .map((c) => ({ ...c, _relSub: detectReligionSubcategory(c) }))
        .filter((c) => !!c._relSub);

      const drawRel = (sub) => {
        const filteredItems = sub ? relItems.filter((x) => String(x.subcategory || "").includes(sub)) : relItems;
        const filteredCourses = sub ? relCourses.filter((c) => c._relSub.includes(sub)) : relCourses;
        const listEl = document.getElementById("haRelList");
        if (!listEl) return;

        let html = "";
        if (filteredCourses.length) {
          html += filteredCourses.map((c) => `
            <div class="ha-staff-card" style="text-align:right;border-right:4px solid #6B1D2F;background:#FFFBF4;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
                <strong>📘 ${escapeHtml(getArabicCourseTitle(c))}</strong>
                <span class="ha-free-tag">${escapeHtml(c._relSub)} • مقرّر تفاعليّ مجّانيّ</span>
              </div>
              ${c.summary ? `<div style="font-size:0.84rem;color:#5F474C;margin:6px 0;line-height:1.65;">${escapeHtml(c.summary)}</div>` : ""}
              <div style="margin-top:6px;">
                <button type="button" class="ha-staff-btn-sm ok" data-open-free-course="${escapeHtml(c.course_id)}">📖 فتح المقرّر والدروس والاختبارات</button>
              </div>
            </div>
          `).join("");
        }

        if (filteredItems.length) {
          html += filteredItems.map((it) => `
            <div class="ha-staff-card" style="text-align:right;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
                <strong>🕌 ${escapeHtml(it.title)}</strong>
                ${it.subcategory ? `<span class="ha-free-tag">${escapeHtml(it.subcategory)}</span>` : ""}
              </div>
              ${it.body_text ? `<div style="font-size:0.88rem;color:#2A191D;margin:6px 0;white-space:pre-line;line-height:1.7;">${escapeHtml(it.body_text)}</div>` : ""}
              <div>
                ${it.body_text ? `<button type="button" class="ha-staff-btn-sm ok" data-rel-speak="${escapeHtml(it.body_text)}">🎧 استمع للنصّ</button>` : ""}
                ${it.file_url ? `<a href="${escapeHtml(it.file_url)}" target="_blank" rel="noopener" class="ha-staff-btn-sm" style="text-decoration:none;">📎 فتح المرفق</a>` : ""}
              </div>
            </div>
          `).join("");
        }

        listEl.innerHTML = html || `<div style="color:#5F474C;padding:14px;">لا يوجد محتوى مضاف في هذا التصنيف بعد.</div>`;

        listEl.querySelectorAll("[data-open-free-course]").forEach((b) => {
          b.addEventListener("click", () => openFreeCourseDirectly(b.getAttribute("data-open-free-course")));
        });
        listEl.querySelectorAll("[data-rel-speak]").forEach((b) => {
          b.addEventListener("click", () => speakArabicText(b.getAttribute("data-rel-speak"), 1));
        });
      };

      drawRel("");
      const relFiltersEl = document.getElementById("haRelFilters");
      if (relFiltersEl) {
        relFiltersEl.querySelectorAll("[data-relsub]").forEach((btn) => {
          btn.addEventListener("click", () => {
            const rf = document.getElementById("haRelFilters");
            if (rf) rf.querySelectorAll("[data-relsub]").forEach((x) => x.classList.remove("ok"));
            btn.classList.add("ok");
            drawRel(btn.getAttribute("data-relsub"));
          });
        });
      }
      return;
    }

    if (tab === "courses") {
      body.innerHTML = `<div style="text-align:center;color:#5F474C;padding:14px;">جارٍ تحديث قائمة الدروس والمقرّرات المجّانيّة...</div>`;
      await refreshFreePricingData();
      const freeCourses = (pricingData.courses || []).filter((c) => c.access_mode === "free_all");
      const freeBundles = (pricingData.bundles || []).filter((b) => Number(b.free_for_visitors) === 1);
      let html = "";
      if (freeCourses.length) {
        html += `<div style="font-weight:800;color:#6B1D2F;margin-bottom:6px;">📘 المقرّرات المجّانيّة للجميع (${freeCourses.length})</div>`;
        html += freeCourses.map((c) => `
          <div class="ha-staff-card" style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
            <div>
              <strong>📘 ${escapeHtml(getArabicCourseTitle(c))}</strong>
              ${c.summary ? `<div style="font-size:0.78rem;color:#5F474C;margin-top:2px;">${escapeHtml(c.summary.slice(0, 120))}${c.summary.length > 120 ? "..." : ""}</div>` : ""}
            </div>
            <button type="button" class="ha-staff-btn-sm ok" data-open-free-course="${escapeHtml(c.course_id)}">فتح المقرّر</button>
          </div>
        `).join("");
      }
      if (freeBundles.length) {
        html += `<div style="font-weight:800;color:#6B1D2F;margin:10px 0 6px;">🎁 الباقات المجّانيّة للزوّار</div>`;
        html += freeBundles.map((b) => {
          const ids = String(b.course_ids || "").split(",").map((s) => s.trim()).filter(Boolean);
          const btns = ids.map((cid) => {
            const match = (pricingData.courses || []).find((c) => c.course_id === cid);
            const lbl = match ? getArabicCourseTitle(match) : (COURSE_ARABIC_TITLES[cid] || cid);
            return `<button type="button" class="ha-staff-btn-sm ok" data-open-free-course="${escapeHtml(cid)}">📖 ${escapeHtml(lbl)}</button>`;
          }).join("");
          return `
          <div class="ha-staff-card">
            <strong>🎁 ${escapeHtml(b.title)}</strong>
            <div style="margin-top:6px;display:flex;flex-wrap:wrap;gap:6px;">${btns || "<span style='font-size:0.8rem;color:#5F474C;'>لا توجد مقرّرات محدّدة</span>"}</div>
          </div>`;
        }).join("");
      }
      body.innerHTML = html || `<div style="text-align:center;color:#5F474C;padding:18px;">لا توجد مقرّرات مجّانيّة محدّدة حاليًّا (تأكّد من تعيين صلاحيّة المقرّر إلى «مجانيّ لجميع الزوّار» من لوحة الإدارة).</div>`;
      body.querySelectorAll("[data-open-free-course]").forEach((b) => {
        b.addEventListener("click", () => openFreeCourseDirectly(b.getAttribute("data-open-free-course")));
      });
    }
  }

  freeModal.addEventListener("click", (e) => {
    if (e.target.id === "haFreeCloseBtn" || e.target === freeModal) {
      closeFreeModal();
      return;
    }
    const tab = e.target.closest("[data-ftab]");
    if (tab) {
      freeModal.querySelectorAll("[data-ftab]").forEach((b) => b.classList.toggle("active", b === tab));
      renderFreeTab(tab.getAttribute("data-ftab"));
    }
  });

  function injectFreeNavButton(isHosted) {
    const existing = document.getElementById("haInjectedFreeNavBtn");
    if (isHosted) {
      if (existing) existing.remove();
      syncNavTabsColumns();
      return;
    }
    if (existing) { syncNavTabsColumns(); return; }
    const candidates = Array.from(document.querySelectorAll("nav button, .nav-tabs button, .tabs button, [role='tablist'] button"));
    const refBtn = candidates.find((el) => /المراحل|الدروس|الاختبارات|المساعد الذكي/.test(el.textContent || ""));
    if (refBtn && refBtn.parentNode) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.id = "haInjectedFreeNavBtn";
      btn.className = refBtn.className.replace(/\bactive\b/g, "").trim();
      btn.textContent = "🎁 مجّانيّ للزوّار";
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        openFreeModal("religion");
      });
      refBtn.parentNode.appendChild(btn);
      syncNavTabsColumns();
    }
  }

  // =====================================================================
  // نافذة إشعارات الطلّاب (🔔 الإشعارات)
  // =====================================================================
  // =====================================================================
  // نظام تثبيت التطبيق (PWA) + إشعارات الهاتف الفوريّة (Web Push + VAPID)
  // =====================================================================
  let swRegistration = null;
  let deferredInstallPrompt = null;
  let isPushSubscribed = false;
  let notifPollTimer = null;

  function urlBase64ToUint8Array(base64String) {
    const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
    const rawData = atob(base64);
    const outputArray = new Uint8Array(rawData.length);
    for (let i = 0; i < rawData.length; ++i) outputArray[i] = rawData.charCodeAt(i);
    return outputArray;
  }

  function isStandaloneApp() {
    return (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) || window.navigator.standalone === true;
  }

  function sendTenantToSw(tenantId) {
    try {
      const tid = String(tenantId || "main").trim() || "main";
      if (navigator.serviceWorker && navigator.serviceWorker.controller) {
        navigator.serviceWorker.controller.postMessage({ type: "SET_TENANT", tenantId: tid });
      } else if (swRegistration && swRegistration.active) {
        swRegistration.active.postMessage({ type: "SET_TENANT", tenantId: tid });
      }
    } catch (_) {}
  }

  async function saveSubscriptionToServer(sub, forceSync) {
    if (!sub) return false;
    const code = getSavedCode();
    const tidNow = (activeSession && activeSession.tenantId) || "main";
    const sig = `${sub.endpoint}|${code}|${tidNow}`;
    if (!forceSync) {
      try {
        const lastSig = localStorage.getItem("ha_push_sync_sig") || "";
        const lastTs = Number(localStorage.getItem("ha_push_sync_ts") || 0);
        if (lastSig === sig && (Date.now() - lastTs) < 86400000) {
          isPushSubscribed = true;
          sendTenantToSw(tidNow);
          updatePushButtonsUI();
          return true;
        }
      } catch (_) {}
    }
    const j = typeof sub.toJSON === "function" ? sub.toJSON() : {};
    const keys = j.keys || {};
    const headers = { "Content-Type": "application/json" };
    if (code) headers["X-Access-Code"] = code;
    headers["X-Device-Id"] = getDeviceId();
    const res = await origFetch(`${WORKER_BASE}/api/push/subscribe`, {
      method: "POST",
      cache: "no-store",
      headers,
      body: JSON.stringify({
        endpoint: sub.endpoint,
        p256dh: keys.p256dh || "",
        auth: keys.auth || ""
      })
    });
    const data = await res.json().catch(() => null);
    if (res.ok && data && data.ok) {
      isPushSubscribed = true;
      const finalTid = data.tenantId || (activeSession && activeSession.tenantId) || "main";
      try {
        localStorage.setItem("ha_push_sync_sig", `${sub.endpoint}|${code}|${finalTid}`);
        localStorage.setItem("ha_push_sync_ts", String(Date.now()));
      } catch (_) {}
      sendTenantToSw(finalTid);
      updatePushButtonsUI();
      return true;
    }
    return false;
  }

  async function registerPlatformServiceWorker() {
    if (!("serviceWorker" in navigator)) return null;
    try {
      const reg = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
      swRegistration = reg;
      if (reg.pushManager) {
        const existing = await reg.pushManager.getSubscription();
        if (existing) {
          isPushSubscribed = true;
          saveSubscriptionToServer(existing).catch(() => {});
        }
      }
      updatePushButtonsUI();
      return reg;
    } catch (_) {
      return null;
    }
  }

  function updatePushButtonsUI() {
    const gatePushBtn = document.getElementById("haGatePushBtn");
    const gateInstallBtn = document.getElementById("haGateInstallBtn");
    const barInstallBtn = document.getElementById("haInstallAppBtn");

    const onIos = isIOSDevice();
    const onAndroid = isAndroidDevice();
    let showInstall = false;
    let btnLabelGate = "📲 تثبيت التطبيق على الهاتف";
    let btnLabelBar = "📲 تثبيت التطبيق";

    if (onIos) {
      if (iosAppEnabled && !isStandaloneApp()) {
        showInstall = true;
        btnLabelGate = "🍎 تحميل تطبيق الآيفون (iOS)";
        btnLabelBar = "🍎 تطبيق الآيفون (iOS)";
      }
    } else if (onAndroid) {
      if (!isProtectedAndroidApp() && (!!currentApkUrl || !!deferredInstallPrompt)) {
        showInstall = true;
        btnLabelGate = currentApkUrl ? "📲 تحميل تطبيق الأندرويد (APK)" : "📲 تثبيت التطبيق";
        btnLabelBar = currentApkUrl ? "📲 تحميل التطبيق (APK)" : "📲 تثبيت التطبيق";
      }
    } else {
      if (!isStandaloneApp() && (!!deferredInstallPrompt || !!currentApkUrl)) {
        showInstall = true;
        btnLabelGate = deferredInstallPrompt ? "📲 تثبيت التطبيق على جهازك" : "📲 تحميل التطبيق (APK)";
        btnLabelBar = deferredInstallPrompt ? "📲 تثبيت التطبيق" : "📲 تحميل التطبيق (APK)";
      }
    }

    if (gateInstallBtn) {
      gateInstallBtn.style.display = showInstall ? "inline-flex" : "none";
      gateInstallBtn.textContent = btnLabelGate;
    }
    if (barInstallBtn) {
      barInstallBtn.style.display = showInstall ? "inline-flex" : "none";
      barInstallBtn.textContent = btnLabelBar;
    }

    if (gatePushBtn) {
      if (!("Notification" in window) || !("serviceWorker" in navigator)) {
        gatePushBtn.style.display = "none";
      } else if (isPushSubscribed && Notification.permission === "granted") {
        gatePushBtn.className = "ha-staff-btn-sm ok";
        gatePushBtn.textContent = "✅ إشعارات الهاتف مفعّلة";
      } else if (Notification.permission === "denied") {
        gatePushBtn.className = "ha-staff-btn-sm del";
        gatePushBtn.textContent = "🔕 الإشعارات محجوبة من إعدادات المتصفّح";
      } else {
        gatePushBtn.className = "ha-staff-btn-sm";
        gatePushBtn.textContent = "🔔 تفعيل إشعارات الهاتف";
      }
    }
  }

  async function enablePushNotifications(showSuccessToast) {
    if (!("Notification" in window) || !("serviceWorker" in navigator)) {
      alert("متصفّحك الحاليّ لا يدعم إشعارات الدفع. افتح المنصّة من متصفّح Chrome وثبّتها كتطبيق (PWA).");
      return false;
    }
    if (!("PushManager" in window)) {
      alert("للحصول على إشعارات الهاتف على iOS/Safari، اضغط «مشاركة ← إضافة إلى الشاشة الرئيسة» ثمّ افتح التطبيق وفعّل الإشعارات.");
      return false;
    }
    try {
      const perm = await Notification.requestPermission();
      if (perm !== "granted") {
        updatePushButtonsUI();
        alert("لم يتمّ منح إذن الإشعارات. يمكنك تفعيله من إعدادات الموقع (أيقونة القفل بجانب الرابط) ← الأذونات ← الإشعارات.");
        return false;
      }

      const reg = swRegistration || (await registerPlatformServiceWorker()) || (await navigator.serviceWorker.ready);
      if (!reg || !reg.pushManager) {
        alert("تعذّر تهيئة خدمة الإشعارات في الخلفيّة. تأكّد من رفع ملفّ sw.js إلى مستودع GitHub.");
        return false;
      }

      let sub = await reg.pushManager.getSubscription();
      if (!sub) {
        const keyRes = await origFetch(`${WORKER_BASE}/api/push/vapid-key?t=${Date.now()}`, { cache: "no-store" });
        const keyData = await keyRes.json().catch(() => null);
        if (!keyRes.ok || !keyData || !keyData.publicKey) {
          throw new Error("تعذّر جلب مفتاح الإشعارات من الخادم (تأكّد من نشر worker-v3.js).");
        }
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(keyData.publicKey)
        });
      }

      const ok = await saveSubscriptionToServer(sub, true);
      if (ok && showSuccessToast) {
        try {
          await reg.showNotification("تمّ تفعيل الإشعارات بنجاح ✅", {
            body: "ستصلك أحدث الدروس والتنبيهات من منصّة الأستاذ حسّان الحموي فورًا.",
            icon: "/teacher.webp",
            badge: "/teacher.webp",
            dir: "rtl",
            lang: "ar"
          });
        } catch (_) {}
      }
      return ok;
    } catch (err) {
      alert("تعذّر تفعيل الإشعارات: " + (err && err.message ? err.message : "حاول مجدّدًا من متصفّح Chrome."));
      return false;
    }
  }

  async function disablePushNotifications() {
    try {
      const reg = swRegistration || (await navigator.serviceWorker.getRegistration("/"));
      if (reg && reg.pushManager) {
        const sub = await reg.pushManager.getSubscription();
        if (sub) {
          await origFetch(`${WORKER_BASE}/api/push/unsubscribe`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ endpoint: sub.endpoint })
          }).catch(() => {});
          await sub.unsubscribe().catch(() => {});
        }
      }
      isPushSubscribed = false;
      updatePushButtonsUI();
    } catch (_) {}
  }

  function showIosInstallGuideModal(profileDownloadUrl) {
    const old = document.getElementById("haIosGuideModal");
    if (old) old.remove();
    const m = document.createElement("div");
    m.id = "haIosGuideModal";
    m.style.cssText = "position:fixed;inset:0;z-index:10080;background:rgba(24,14,17,0.75);display:flex;align-items:center;justify-content:center;padding:14px;direction:rtl;font-family:'Tajawal',Tahoma,Arial,sans-serif;";
    m.innerHTML = `
      <div class="ha-diag-box" style="max-width:480px;">
        <div class="ha-diag-head">
          <h3>🍎 تثبيت تطبيق الآيفون (iOS)</h3>
          <button type="button" class="ha-diag-close" id="haIosGuideClose">إغلاق ✕</button>
        </div>
        <p style="font-size:0.88rem;color:#4A1220;margin-bottom:10px;line-height:1.7;">
          يمكنك تثبيت المنصّة كتطبيق كامل الشاشة على جهازك الآيفون بإحدى الطريقتَين:
        </p>
        <div class="ha-staff-card">
          <strong>الطريقة الأولى (الأسرع — ملفّ التثبيت التلقائيّ):</strong>
          <ol style="margin:6px 0 8px;padding-right:18px;font-size:0.84rem;line-height:1.75;color:#2A191D;">
            <li>اضغط الزرّ أدناه واختر <strong>«السماح / Allow»</strong> لتنزيل ملفّ التطبيق.</li>
            <li>افتح <strong>الإعدادات (Settings)</strong> في الآيفون ← ستجد خيار <strong>«تمّ تنزيل ملفّ التعريف»</strong> في الأعلى.</li>
            <li>اضغط <strong>«تثبيت / Install»</strong> وسيظهر تطبيق المنصّة على شاشتك الرئيسة فورًا.</li>
          </ol>
          <a href="${escapeHtml(profileDownloadUrl)}" class="ha-gate-btn" style="margin-top:4px;">⬇️ تنزيل ملفّ تطبيق الآيفون الآن</a>
        </div>
        <div class="ha-staff-card" style="margin-bottom:0;">
          <strong>الطريقة الثانية (من متصفّح Safari مباشرةً):</strong>
          <div style="font-size:0.84rem;line-height:1.75;color:#2A191D;margin-top:4px;">
            اضغط أيقونة <strong>المشاركة ⬆️</strong> أسفل Safari ← اختر <strong>«إضافة إلى الشاشة الرئيسة / Add to Home Screen»</strong> ← اضغط <strong>إضافة</strong>.
          </div>
        </div>
      </div>
    `;
    m.addEventListener("click", (e) => {
      if (e.target === m || e.target.id === "haIosGuideClose") m.remove();
    });
    document.body.appendChild(m);
  }

  async function triggerAppInstall() {
    if (isIOSDevice()) {
      if (!iosAppEnabled) { alert("تحميل تطبيق الآيفون غير مفعّل حاليًّا من الإدارة."); return; }
      const tid = (activeSession && activeSession.tenantId && activeSession.tenantId !== "main") ? activeSession.tenantId : URL_TENANT_PARAM;
      const url = iosAppUrl || (`${WORKER_BASE}/api/ios/profile` + (tid ? `?tenant=${encodeURIComponent(tid)}` : ""));
      if (iosAppUrl) {
        window.open(iosAppUrl, "_blank", "noopener");
      } else {
        showIosInstallGuideModal(url);
      }
      return;
    }
    if (!isAndroidDevice() && deferredInstallPrompt) {
      try {
        deferredInstallPrompt.prompt();
        await deferredInstallPrompt.userChoice;
        deferredInstallPrompt = null;
        updatePushButtonsUI();
        return;
      } catch (_) {}
    }
    if (currentApkUrl) {
      const aEl = document.createElement("a");
      aEl.href = currentApkUrl;
      aEl.download = "HassanPlatform.apk";
      aEl.target = "_blank";
      aEl.rel = "noopener";
      document.body.appendChild(aEl);
      aEl.click();
      aEl.remove();
    } else if (deferredInstallPrompt) {
      try {
        deferredInstallPrompt.prompt();
        await deferredInstallPrompt.userChoice;
        deferredInstallPrompt = null;
        updatePushButtonsUI();
      } catch (_) {}
    } else {
      alert("رابط التطبيق غير مضبوط بعد من لوحة الإدارة.");
    }
  }

  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    updatePushButtonsUI();
  });

  window.addEventListener("appinstalled", () => {
    deferredInstallPrompt = null;
    updatePushButtonsUI();
    if ("Notification" in window && Notification.permission === "default") {
      setTimeout(() => enablePushNotifications(true), 1000);
    }
  });

  function showLiveNotifToast(notif) {
    if (!notif || !notif.title) return;
    document.querySelectorAll(".ha-push-toast").forEach((el) => el.remove());
    const toast = document.createElement("div");
    toast.className = "ha-push-toast";
    toast.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:4px;">
        <strong style="color:#F3D99B;font-size:0.95rem;">🔔 ${escapeHtml(notif.title)}</strong>
        <span style="font-size:0.78rem;opacity:0.8;">✕</span>
      </div>
      <div style="font-size:0.85rem;line-height:1.55;">${escapeHtml(String(notif.body || "").slice(0, 160))}</div>
    `;
    toast.addEventListener("click", () => {
      toast.remove();
      openNotifModal();
    });
    document.body.appendChild(toast);
    setTimeout(() => { if (toast.parentNode) toast.remove(); }, 7500);
  }

  window.haEnablePush = () => enablePushNotifications(true);
  window.haInstallApp = triggerAppInstall;

  const notifModal = document.createElement("div");
  notifModal.id = "haNotifModal";
  notifModal.className = "hidden";
  notifModal.innerHTML = `
    <div class="ha-diag-box" style="max-width:560px;">
      <div class="ha-diag-head">
        <h3>🔔 أحدث الإشعارات والأخبار</h3>
        <button type="button" class="ha-diag-close" id="haNotifCloseBtn">إغلاق ✕</button>
      </div>
      <div id="haNotifPushBar"></div>
      <div id="haNotifBody"></div>
    </div>
  `;

  let cachedNotifications = [];
  let lastNotifFetchTs = 0;

  async function fetchNotificationsBadge(isBackgroundPoll, forceNow) {
    const code = getSavedCode();
    if (!code) return;
    const now = Date.now();
    if (!forceNow && lastNotifFetchTs && (now - lastNotifFetchTs) < 600000) return;
    lastNotifFetchTs = now;
    try {
      const res = await origFetch(`${WORKER_BASE}/api/notifications`, {
        headers: { "X-Access-Code": code, "X-Device-Id": getDeviceId() }
      });
      if (!res.ok) return;
      const data = await res.json().catch(() => null);
      if (data && data.ok && Array.isArray(data.notifications)) {
        window.haLastNotifPayload = data;
        try { window.dispatchEvent(new CustomEvent("ha:notifications", { detail: data })); } catch (_) {}
        const prevTopId = cachedNotifications.length ? Number(cachedNotifications[0].id || 0) : 0;
        cachedNotifications = data.notifications;
        const lastSeenId = Number(localStorage.getItem("ha_last_notif_id") || 0);
        const unread = cachedNotifications.filter((n) => Number(n.id) > lastSeenId).length;
        const badge = document.getElementById("haNotifBadge");
        if (badge) {
          badge.textContent = unread > 0 ? String(unread) : "";
          badge.style.display = unread > 0 ? "inline-block" : "none";
        }
        const newTop = cachedNotifications[0];
        if (isBackgroundPoll && newTop && Number(newTop.id || 0) > prevTopId && prevTopId > 0) {
          showLiveNotifToast(newTop);
        }
      }
    } catch (_) {}
  }

  function renderNotifPushBanner() {
    const bar = document.getElementById("haNotifPushBar");
    if (!bar) return;
    const supported = ("Notification" in window) && ("serviceWorker" in navigator) && ("PushManager" in window);
    if (!supported) {
      bar.innerHTML = `<div class="ha-push-cta-card">
        <div style="font-size:0.84rem;color:#4A1220;">📲 لتصلك الإشعارات خارج المتصفّح، افتح المنصّة من <strong>Chrome</strong> واختر «تثبيت التطبيق».</div>
      </div>`;
      return;
    }
    if (isPushSubscribed && Notification.permission === "granted") {
      bar.innerHTML = `<div class="ha-push-cta-card" style="background:#E7F5ED;border-color:#89C8A6;">
        <div style="font-size:0.85rem;color:#165E3B;font-weight:700;">✅ إشعارات الهاتف الفوريّة مفعّلة على هذا الجهاز!</div>
        <button type="button" class="ha-staff-btn-sm del" id="haDisablePushModalBtn">إيقاف الإشعارات</button>
      </div>`;
      const disBtn = document.getElementById("haDisablePushModalBtn");
      if (disBtn) disBtn.addEventListener("click", async () => {
        await disablePushNotifications();
        renderNotifPushBanner();
      });
    } else {
      bar.innerHTML = `<div class="ha-push-cta-card">
        <div style="font-size:0.85rem;color:#4A1220;"><strong>🔔 فعّل إشعارات الهاتف الفوريّة</strong><br><span style="font-size:0.78rem;color:#5F474C;">لتصلك التنبيهات والدروس الجديدة حتّى عند إغلاق التطبيق.</span></div>
        <button type="button" class="ha-staff-btn-sm ok" id="haEnablePushModalBtn">تفعيل الآن</button>
      </div>`;
      const enBtn = document.getElementById("haEnablePushModalBtn");
      if (enBtn) enBtn.addEventListener("click", async () => {
        enBtn.disabled = true;
        enBtn.textContent = "جارٍ التفعيل...";
        await enablePushNotifications(true);
        renderNotifPushBanner();
      });
    }
  }

  function openNotifModal() {
    if ((Date.now() - lastNotifFetchTs) > 60000) fetchNotificationsBadge(false, true);
    if (!notifModal.parentNode) document.body.appendChild(notifModal);
    notifModal.classList.remove("hidden");
    document.body.style.overflow = "hidden";
    renderNotifPushBanner();
    const box = document.getElementById("haNotifBody");
    if (cachedNotifications.length) {
      const maxId = Math.max.apply(null, cachedNotifications.map((n) => Number(n.id) || 0));
      try { localStorage.setItem("ha_last_notif_id", String(maxId)); } catch (_) {}
      const badge = document.getElementById("haNotifBadge");
      if (badge) badge.style.display = "none";
      box.innerHTML = cachedNotifications.map((n) => `
        <div class="ha-staff-card">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <strong style="color:#6B1D2F;">📢 ${escapeHtml(n.title)}</strong>
            <small style="color:#5F474C;">${escapeHtml(String(n.created_at || "").slice(0, 10))}</small>
          </div>
          <div style="font-size:0.88rem;margin-top:5px;white-space:pre-line;">${escapeHtml(n.body)}</div>
          ${n.link ? `<a href="${escapeHtml(n.link)}" target="_blank" rel="noopener" style="font-size:0.82rem;color:#165E3B;font-weight:700;">🔗 فتح الرابط</a>` : ""}
        </div>
      `).join("");
    } else {
      box.innerHTML = `<div style="text-align:center;color:#5F474C;padding:18px;">لا توجد إشعارات جديدة حاليًّا.</div>`;
    }
  }

  notifModal.addEventListener("click", (e) => {
    if (e.target.id === "haNotifCloseBtn" || e.target === notifModal) {
      notifModal.classList.add("hidden");
      document.body.style.overflow = "";
    }
  });

  // =====================================================================
  // التحميل الكسول للوحة التحكّم ورافع المرفقات (staff-panel.js) للأساتذة والإدارة فقط
  // =====================================================================
  window.__HA_STAFF_CTX__ = {
    WORKER_BASE,
    THEME_PRESETS,
    KNOWN_COURSE_CATALOG,
    parseSelectedSubjects,
    escapeHtml,
    fmtNum,
    isStaffSession,
    applyTenantBranding,
    applyTenantThemeColors,
    updateActiveTenant(tid, updatedTenant) {
      if (activeSession && activeSession.tenant && activeSession.tenant.tenantId === tid) {
        activeSession.tenant = Object.assign(activeSession.tenant, updatedTenant);
      }
      if (activeGateTenantInfo && activeGateTenantInfo.tenantId === tid) {
        activeGateTenantInfo = Object.assign(activeGateTenantInfo, updatedTenant);
      }
    },
    getAppSettings() {
      return { apkUrl: currentApkUrl, iosAppEnabled, iosAppUrl };
    },
    setAppSettings({ apkUrl, iosEnabled, iosUrl }) {
      if (apkUrl) currentApkUrl = apkUrl;
      if (typeof iosEnabled === "boolean") iosAppEnabled = iosEnabled;
      if (typeof iosUrl === "string") iosAppUrl = iosUrl;
      updatePushButtonsUI();
    },
  };

  let staffPanelLoadPromise = null;
  function ensureStaffPanelLoaded() {
    if (window.__HA_STAFF_PANEL__ && window.__HA_STAFF_PANEL__.ready) {
      return Promise.resolve(window.__HA_STAFF_PANEL__);
    }
    if (staffPanelLoadPromise) return staffPanelLoadPromise;
    staffPanelLoadPromise = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = "staff-panel.js?v=20270102-18";
      s.async = true;
      s.onload = () => {
        if (window.__HA_STAFF_PANEL__ && window.__HA_STAFF_PANEL__.ready) {
          resolve(window.__HA_STAFF_PANEL__);
        } else {
          staffPanelLoadPromise = null;
          reject(new Error("تعذّر تهيئة وحدة لوحة التحكّم."));
        }
      };
      s.onerror = () => {
        staffPanelLoadPromise = null;
        reject(new Error("تعذّر تحميل ملفّ لوحة التحكّم (staff-panel.js). تأكّد من رفعه بجانب auth.js في GitHub."));
      };
      document.head.appendChild(s);
    });
    return staffPanelLoadPromise;
  }

  function openStaffModal() {
    if (!isStaffSession()) {
      alert("ليس لديك صلاحيّة للوصول إلى لوحة التحكّم.");
      return;
    }
    const btn = document.getElementById("haOpenStaffBtn");
    const origTxt = btn ? btn.textContent : "";
    if (btn) { btn.disabled = true; btn.textContent = "⏳ جارٍ فتح اللوحة..."; }
    ensureStaffPanelLoaded()
      .then((p) => p.openStaffModal())
      .catch((err) => alert((err && err.message) || "تعذّر فتح لوحة التحكّم."))
      .finally(() => {
        if (btn) { btn.disabled = false; btn.textContent = origTxt || "⚙️ لوحة التحكّم"; }
      });
  }

  function openAttachmentsUploader(courseId, courseTitle, onChanged) {
    if (!isStaffSession()) {
      alert("هذه الميزة مخصّصة للأستاذ والإدارة فقط.");
      return;
    }
    ensureStaffPanelLoaded()
      .then((p) => p.openAttachmentsUploader(courseId, courseTitle, onChanged))
      .catch((err) => alert((err && err.message) || "تعذّر فتح رافع المرفقات."));
  }

  window.haOpenAttachmentsUploader = openAttachmentsUploader;

  function showGate(msg, isInfo) {
    if (!gate.parentNode) document.body.appendChild(gate);
    gate.classList.remove("hidden");
    document.body.style.overflow = "hidden";
    const msgEl = document.getElementById("haGateMsg");
    if (msgEl) {
      msgEl.className = "ha-gate-msg" + (isInfo ? " info" : "");
      msgEl.textContent = msg || "";
    }
  }

  function hideGate() {
    gate.classList.add("hidden");
    document.body.style.overflow = "";
  }

  function getArabicCourseTitle(c) {
    const cid = String(c.course_id || "").trim();
    const srvTitle = String(c.title || "").trim();
    if (srvTitle && srvTitle !== cid) return srvTitle;
    return COURSE_ARABIC_TITLES[cid] || cid;
  }

  function updatePaymentBox() {
    const payBox = document.getElementById("haPaymentBox");
    const refLbl = document.getElementById("haSubRefLabel");
    if (!payBox) return;

    if (isSyriaSelected()) {
      if (refLbl) refLbl.textContent = "رقم عمليّة شام كاش (اختياريّ)";
      if (pricingData.shamcashImage || pricingData.shamcashNote) {
        payBox.style.display = "block";
        payBox.innerHTML =
          (pricingData.shamcashImage ? `<img src="${escapeHtml(pricingData.shamcashImage)}" alt="شام كاش" /><br>` : "") +
          (pricingData.shamcashNote ? `<small style="color:#4A1220;font-weight:700;">${escapeHtml(pricingData.shamcashNote)}</small>` : "");
      } else {
        payBox.style.display = "none";
      }
    } else {
      if (refLbl) refLbl.textContent = "رقم الحوالة البنكيّة / الإيصال (اختياريّ)";
      if (pricingData.bankAccountInfo) {
        payBox.style.display = "block";
        payBox.innerHTML = `<div style="font-weight:800;color:#6B1D2F;margin-bottom:4px;">🏦 بيانات التحويل البنكيّ (خارج سوريا)</div><div style="text-align:right;">${escapeHtml(pricingData.bankAccountInfo)}</div>`;
      } else {
        payBox.style.display = "none";
      }
    }
  }

  function updateTotalPrice() {
    const isSy = isSyriaSelected();
    const cur = isSy ? "ل.س" : "$";
    const mult = getSelectedDurationMultiplier();
    let total = 0;

    document.querySelectorAll("#haPricingList input[type='checkbox']").forEach((inp) => {
      const type = inp.dataset.type;
      let itemPrice = 0;
      if (type === "ai") {
        const qSel = document.getElementById("haAiQuestionsSelect");
        const qCount = qSel ? Number(qSel.value || 20) : 20;
        const base10 = isSy ? Number(pricingData.aiPrice || 0) : Number(pricingData.aiPriceUsd || 0);
        itemPrice = base10 * (qCount / 10) * mult;
        const tag = document.getElementById("haAiPriceTag");
        if (tag) tag.textContent = `${fmtNum(itemPrice)} ${cur}`;
      } else if (type === "course" || type === "bundle") {
        const isFree = inp.dataset.free === "1";
        const base = isSy ? Number(inp.dataset.syp || 0) : Number(inp.dataset.usd || 0);
        itemPrice = isFree ? 0 : base * mult;
        const tag = inp.closest("label") && inp.closest("label").querySelector(".ha-dyn-price");
        if (tag && !isFree) tag.textContent = `${fmtNum(itemPrice)} ${cur}`;
      }
      if (inp.checked) total += itemPrice;
    });

    const el = document.getElementById("haTotalPrice");
    if (el) el.textContent = `${fmtNum(total)} ${cur}`;
  }

  function renderPricingList() {
    const listEl = document.getElementById("haPricingList");
    if (!listEl) return;

    const isSy = isSyriaSelected();
    const cur = isSy ? "ل.س" : "$";
    const mult = getSelectedDurationMultiplier();
    let html = "";

    if (pricingData.bundles && pricingData.bundles.length) {
      html += `<div style="font-size:0.78rem;font-weight:800;color:#6B1D2F;">🎁 الباقات المتاحة حاليًّا</div>`;
      pricingData.bundles.forEach((b) => {
        const isFreeVis = Number(b.free_for_visitors) === 1;
        const p = isSy ? Number(b.price || 0) * mult : Number(b.price_usd || 0) * mult;
        html += `
          <label class="ha-sub-item">
            <span class="ha-sub-item-left">
              <input type="checkbox" data-type="bundle" data-id="${escapeHtml(b.id)}" data-courses="${escapeHtml(b.course_ids)}" data-syp="${Number(b.price || 0)}" data-usd="${Number(b.price_usd || 0)}" data-free="${isFreeVis ? "1" : "0"}" />
              <span>${escapeHtml(b.title)}</span>
            </span>
            <span class="${isFreeVis ? "ha-free-tag" : "ha-price-tag ha-dyn-price"}">${isFreeVis ? "مجانيّة للزوّار" : `${fmtNum(p)} ${escapeHtml(cur)}`}</span>
          </label>`;
      });
    }

    if (pricingData.courses && pricingData.courses.length) {
      html += `<div style="font-size:0.78rem;font-weight:800;color:#6B1D2F;margin-top:4px;">📘 المقرّرات المتاحة الآن</div>`;
      pricingData.courses.forEach((c) => {
        const label = getArabicCourseTitle(c);
        const isFree = c.access_mode !== "paid";
        const p = isSy ? Number(c.price || 0) * mult : Number(c.price_usd || 0) * mult;
        html += `
          <label class="ha-sub-item">
            <span class="ha-sub-item-left">
              <input type="checkbox" data-type="course" data-id="${escapeHtml(c.course_id)}" data-syp="${Number(c.price || 0)}" data-usd="${Number(c.price_usd || 0)}" data-free="${isFree ? "1" : "0"}" />
              <span>${escapeHtml(label)}</span>
            </span>
            <span class="${isFree ? "ha-free-tag" : "ha-price-tag ha-dyn-price"}">${isFree ? "مجانيّ" : `${fmtNum(p)} ${escapeHtml(cur)}`}</span>
          </label>`;
      });
    }

    const qOpts = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100]
      .map((n) => `<option value="${n}"${n === Number(pricingData.aiDailyLimit || 20) ? " selected" : ""}>${n} سؤالًا/يوميًّا</option>`)
      .join("");
    const aiBase = isSy ? Number(pricingData.aiPrice || 0) : Number(pricingData.aiPriceUsd || 0);
    const aiInit = aiBase * (Number(pricingData.aiDailyLimit || 20) / 10) * mult;

    html += `
      <div style="font-size:0.78rem;font-weight:800;color:#6B1D2F;margin-top:4px;">🤖 اشتراك المساعد الذكيّ (مخصّص)</div>
      <label class="ha-sub-item">
        <span class="ha-sub-item-left">
          <input type="checkbox" id="haIncludeAiCb" data-type="ai" />
          <span>المساعد الذكيّ</span>
          <select id="haAiQuestionsSelect" class="ha-select" style="width:auto;padding:3px 7px;font-size:0.78rem;">${qOpts}</select>
        </span>
        <span class="ha-price-tag" id="haAiPriceTag">${fmtNum(aiInit)} ${escapeHtml(cur)}</span>
      </label>`;

    if (!activeGateTenantInfo) {
      html += `<div style="font-size:0.78rem;font-weight:800;color:#6B1D2F;margin-top:6px;">🏫 باقة السنة الكاملة (المراحل المدرسيّة الـ 15)</div>`;
      SCHOOL_GRADES_15.forEach((g) => {
        html += `
          <div class="ha-sub-item disabled">
            <span class="ha-sub-item-left"><input type="checkbox" disabled /><span>باقة السنة الكاملة — ${escapeHtml(g)}</span></span>
            <span class="ha-soon-tag">قريبًا</span>
          </div>`;
      });

      html += `<div style="font-size:0.78rem;font-weight:800;color:#6B1D2F;margin-top:6px;">🎓 باقة الفصل الكامل (المرحلة الجامعيّة)</div>`;
      UNI_SEMESTERS.forEach((s) => {
        html += `
          <div class="ha-sub-item disabled">
            <span class="ha-sub-item-left"><input type="checkbox" disabled /><span>باقة الفصل الكامل — ${escapeHtml(s)}</span></span>
            <span class="ha-soon-tag">قريبًا</span>
          </div>`;
      });

      html += `
        <div style="font-size:0.78rem;font-weight:800;color:#6B1D2F;margin-top:6px;">🌍 مقرّر اللغة الأجنبيّة الموحّد — جامعة دمشق</div>
        <div class="ha-sub-item disabled"><span class="ha-sub-item-left"><input type="checkbox" disabled /><span>اللغة الأجنبيّة الموحّدة — اللغة الإنكليزيّة</span></span><span class="ha-soon-tag">قريبًا</span></div>
        <div class="ha-sub-item disabled"><span class="ha-sub-item-left"><input type="checkbox" disabled /><span>اللغة الأجنبيّة الموحّدة — اللغة الفرنسيّة</span></span><span class="ha-soon-tag">قريبًا</span></div>`;
    }

    listEl.innerHTML = html;
    listEl.querySelectorAll("input[type='checkbox']").forEach((cb) => cb.addEventListener("change", updateTotalPrice));
    const qSel = document.getElementById("haAiQuestionsSelect");
    if (qSel) {
      qSel.addEventListener("click", (e) => e.stopPropagation());
      qSel.addEventListener("change", updateTotalPrice);
    }
    updateTotalPrice();
    updatePaymentBox();
  }

  const pricingInFlight = {};
  async function getCachedPricing(tenantId, forceFresh) {
    const tParam = String(tenantId || "main").trim() || "main";
    const sKey = "ha_pricing_cache_" + tParam;
    if (!forceFresh) {
      try {
        const raw = sessionStorage.getItem(sKey);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && parsed.data && (Date.now() - Number(parsed.ts || 0)) < 300000) {
            return parsed.data;
          }
        }
      } catch (_) {}
      if (pricingInFlight[tParam]) return pricingInFlight[tParam];
    }
    const url = `${WORKER_BASE}/api/pricing?tenant=${encodeURIComponent(tParam)}${forceFresh ? "&fresh=1" : ""}`;
    const p = origFetch(url, forceFresh ? { cache: "no-store" } : {})
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && data.ok) {
          try { sessionStorage.setItem(sKey, JSON.stringify({ ts: Date.now(), data })); } catch (_) {}
        }
        return data;
      })
      .catch(() => null)
      .finally(() => { delete pricingInFlight[tParam]; });
    if (!forceFresh) pricingInFlight[tParam] = p;
    return p;
  }
  window.haGetCachedPricing = getCachedPricing;
  window.haClearPricingCache = function () {
    try {
      Object.keys(sessionStorage).forEach((k) => {
        if (k.startsWith("ha_pricing_cache_")) sessionStorage.removeItem(k);
      });
    } catch (_) {}
  };

  async function loadPricingForGate() {
    const tParam = URL_TENANT_PARAM || "main";
    try {
      const data = await getCachedPricing(tParam, false);
      if (data && data.ok) {
        pricingData = Object.assign(pricingData, data);
        if (data.apkUrl) currentApkUrl = data.apkUrl;
        if (typeof data.iosAppEnabled === "boolean") iosAppEnabled = data.iosAppEnabled;
        if (typeof data.iosAppUrl === "string") iosAppUrl = data.iosAppUrl;
        if (typeof data.pricingBadge === "string" && data.pricingBadge.trim()) {
          const pbEl = document.getElementById("pricingBadge");
          if (pbEl) pbEl.textContent = data.pricingBadge.trim();
        }
        if (typeof data.platformSubtitle === "string" && data.platformSubtitle.trim()) {
          const subEl = document.getElementById("siteSubtitle");
          if (subEl) subEl.textContent = data.platformSubtitle.trim();
        }
        if (Array.isArray(data.availableTenants)) {
          const tSel = document.getElementById("haGateTenantSelect");
          const selectPlatformOnGate = async (pickedTid) => {
            const tid = String(pickedTid || "main").trim() || "main";
            try { sessionStorage.setItem("ha_gate_picked_tenant", tid); } catch (_) {}
            if (tSel) tSel.value = tid;
            const gMsg = document.getElementById("haGateMsg");
            if (gMsg) gMsg.textContent = "";
            if (tid === "main") {
              activeGateTenantInfo = null;
              applyGateBranding(null);
              document.title = DEFAULT_BRANDING.title;
              applyTenantThemeColors(pricingData.themePrimary || "", pricingData.themeSecondary || "");
              const waSubBtn = gate.querySelector("#haPane-subscribe .wa-green");
              if (waSubBtn) {
                waSubBtn.href = DEFAULT_BRANDING.whatsappSubs;
                waSubBtn.textContent = "📲 إرسال الوصل عبر واتساب الاشتراكات (+963953801873)";
              }
              const mainData = await getCachedPricing("main", false);
              if (mainData && mainData.ok) {
                pricingData = Object.assign(pricingData, mainData);
                renderPricingList();
              }
            } else {
              const found = (pricingData.availableTenants || []).find((x) => x.tenantId === tid);
              if (found) {
                activeGateTenantInfo = found;
                applyGateBranding(found);
                document.title = found.platformTitle || ("منصّة " + found.teacherName);
                applyTenantThemeColors(found.primaryColor, found.secondaryColor);
                const waSubBtn = gate.querySelector("#haPane-subscribe .wa-green");
                if (waSubBtn && found.whatsapp) {
                  const digits = cleanWaDigits(found.whatsapp);
                  if (digits) {
                    waSubBtn.href = `https://wa.me/${digits}`;
                    waSubBtn.textContent = `📲 إرسال الوصل لواتساب الأستاذ (${found.whatsapp})`;
                  }
                }
              }
              const tData = await getCachedPricing(tid, false);
              if (tData && tData.ok && tData.tenantInfo) {
                activeGateTenantInfo = tData.tenantInfo;
                pricingData = Object.assign(pricingData, tData);
                pricingData.shamcashImage = tData.tenantInfo.shamcashImage || "";
                pricingData.shamcashNote = tData.tenantInfo.shamcashNote || "";
                applyGateBranding(tData.tenantInfo);
                applyTenantThemeColors(tData.tenantInfo.primaryColor, tData.tenantInfo.secondaryColor);
                renderPricingList();
              }
            }
          };

          const savedPicked = (function () { try { return sessionStorage.getItem("ha_gate_picked_tenant") || ""; } catch (_) { return ""; } })();
          const validIds = new Set(["main", ...data.availableTenants.map((x) => x.tenantId)]);
          let currentVal = (activeGateTenantInfo && activeGateTenantInfo.tenantId) || URL_TENANT_PARAM || savedPicked || "main";
          if (!validIds.has(currentVal)) currentVal = "main";

          if (tSel) {
            tSel.innerHTML = `<option value="main">مِنصَّةُ الأستاذِ حسَّان الحموي التَّعليميَّة الذَّكيَّة (المنصّة الرئيسة)</option>` +
              data.availableTenants.map((t) => `<option value="${escapeHtml(t.tenantId)}">🏫 ${escapeHtml(t.platformTitle || ("منصّة " + t.teacherName))}</option>`).join("");
            tSel.value = currentVal;
            if (!tSel.dataset.haBound) {
              tSel.dataset.haBound = "1";
              tSel.addEventListener("change", () => selectPlatformOnGate(tSel.value));
            }
          }

          if (currentVal !== "main" && !data.tenantInfo) {
            selectPlatformOnGate(currentVal);
          }
        }
        if (data.tenantInfo) {
          activeGateTenantInfo = data.tenantInfo;
          pricingData.shamcashImage = data.tenantInfo.shamcashImage || "";
          pricingData.shamcashNote = data.tenantInfo.shamcashNote || "";
          applyGateBranding(data.tenantInfo);
          document.title = data.tenantInfo.platformTitle || ("منصّة " + (data.tenantInfo.teacherName || "الأستاذ"));
          const waSubBtn = gate.querySelector("#haPane-subscribe .wa-green");
          if (waSubBtn && data.tenantInfo.whatsapp) {
            const digits = cleanWaDigits(data.tenantInfo.whatsapp);
            if (digits) {
              waSubBtn.href = `https://wa.me/${digits}`;
              waSubBtn.textContent = `📲 إرسال الوصل لواتساب الأستاذ (${data.tenantInfo.whatsapp})`;
            }
          }
          applyTenantThemeColors(data.tenantInfo.primaryColor, data.tenantInfo.secondaryColor);
        } else {
          applyGateBranding(null);
          if (data.themePrimary) applyTenantThemeColors(data.themePrimary, data.themeSecondary);
        }
        updatePushButtonsUI();
      }
    } catch (_) {}
    renderPricingList();
  }

  function updateAiRemainingUI(newRem, tenantRem) {
    const val = Math.max(0, Math.floor(Number(newRem)));
    if (!Number.isFinite(val)) return;
    if (activeSession) {
      activeSession.aiRemaining = val;
      if (tenantRem !== null && tenantRem !== undefined && !Number.isNaN(Number(tenantRem))) {
        activeSession.tenantAiRemaining = Math.max(0, Math.floor(Number(tenantRem)));
      }
    }
    const el = document.getElementById("haAiRemainingVal");
    if (el) {
      el.textContent = String(val);
      el.style.transition = "color 0.25s ease";
      el.style.color = "#F3D99B";
      setTimeout(() => { if (el) el.style.color = ""; }, 900);
    }
  }
  window.haSetAiRemaining = updateAiRemainingUI;

  function renderStudentBar(session) {
    const headerInner = document.querySelector(".header-inner");
    if (!headerInner) return;
    let bar = document.getElementById("haStudentBar");
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "haStudentBar";
      bar.className = "ha-student-bar";
      headerInner.appendChild(bar);
    }

    const startTxt = session.isGuest ? "زائر" : fmtDate(session.createdAt);
    const endTxt = session.isGuest ? "تصفّح" : (session.expiresAt ? fmtDate(session.expiresAt) : "مفتوح");
    const isStaff = ["super_admin", "supervisor", "teacher"].includes(session.role);
    const isHosted = !!(session.tenantId && session.tenantId !== "main");
    const canDiag = !session.tenant || session.tenant.allowDiag;

    bar.innerHTML = `
      <span>👤 ${escapeHtml(session.studentName)}</span>
      <span>•</span>
      <span>📅 الاشتراك: <strong>${escapeHtml(startTxt)}</strong></span>
      <span>•</span>
      <span>⏳ الانتهاء: <strong>${escapeHtml(endTxt)}</strong></span>
      <span>•</span>
      <span>🤖 المتبقّي اليوم: <strong id="haAiRemainingVal">${escapeHtml(session.aiRemaining)}</strong></span>
      ${!isHosted ? `<button type="button" class="ha-free-open-btn" id="haOpenFreeBtn">🎁 مجّانيّ للزوّار</button>` : ""}
      <button type="button" class="ha-notif-open-btn" id="haOpenNotifBtn">🔔 الإشعارات <span id="haNotifBadge" class="ha-notif-badge" style="display:none;"></span></button>
      <button type="button" class="ha-install-app-btn" id="haInstallAppBtn" style="display:none;">📲 تثبيت التطبيق</button>
      ${canDiag ? `<button type="button" class="ha-diag-open-btn" id="haOpenDiagBtn">🧠 المختبر التشخيصيّ</button>` : ""}
      ${isStaff ? `<button type="button" class="ha-staff-open-btn" id="haOpenStaffBtn">⚙️ لوحة التحكّم</button>` : ""}
      <button type="button" class="ha-logout-btn" id="haLogoutBtn">تسجيل خروج</button>
    `;

    const freeBtn = document.getElementById("haOpenFreeBtn");
    if (freeBtn) freeBtn.addEventListener("click", () => openFreeModal("courses"));

    const notifBtn = document.getElementById("haOpenNotifBtn");
    if (notifBtn) notifBtn.addEventListener("click", openNotifModal);

    const installBtn = document.getElementById("haInstallAppBtn");
    if (installBtn) installBtn.addEventListener("click", triggerAppInstall);
    updatePushButtonsUI();

    const diagBtn = document.getElementById("haOpenDiagBtn");
    if (diagBtn) diagBtn.addEventListener("click", openDiagnosticModal);

    const staffBtn = document.getElementById("haOpenStaffBtn");
    if (staffBtn) staffBtn.addEventListener("click", openStaffModal);

    injectFreeNavButton(isHosted);
    fetchNotificationsBadge(false, true);
    if (!notifPollTimer) {
      notifPollTimer = true;
      document.addEventListener("visibilitychange", () => {
        if (!document.hidden && activeSession) fetchNotificationsBadge(true, false);
      });
    }

    document.getElementById("haLogoutBtn").addEventListener("click", function () {
      if (!confirm("هل تريد تسجيل الخروج من هذا الكود؟")) return;
      clearCode();
      clearTenant();
      activeSession = null;
      notifySessionChange();
      lastLoggedCourse = "";
      bar.remove();
      activeGateTenantInfo = null;
      try { sessionStorage.removeItem("ha_gate_picked_tenant"); } catch (_) {}
      resetToMainBranding();
      loadPricingForGate();
      const inp = document.getElementById("haCodeInput");
      if (inp) inp.value = "";
      showGate("تمّ تسجيل الخروج بنجاح.", true);
    });
  }

  async function verifyCode(code, isAuto) {
    const btn = document.getElementById("haGateSubmit");
    const msgEl = document.getElementById("haGateMsg");
    const rawClean = String(code || "").trim();
    if (!rawClean) { showGate("يرجى كتابة كود التفعيل أوّلًا."); return; }

    if (btn) { btn.disabled = true; btn.textContent = "جارٍ التحقّق..."; }
    if (msgEl) {
      msgEl.className = "ha-gate-msg info";
      msgEl.textContent = isAuto ? "جارٍ استعادة جلستك..." : "جارٍ التحقّق من كود التفعيل...";
    }

    const tSelEl = document.getElementById("haGateTenantSelect");
    const selectedTenant = isAuto
      ? (URL_TENANT_PARAM || getSavedTenant() || "main")
      : ((tSelEl && tSelEl.value) || URL_TENANT_PARAM || "main");

    try {
      const res = await origFetch(`${WORKER_BASE}/api/login`, {
        method: "POST",
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: rawClean, deviceId: getDeviceId(), selectedTenant }),
      });
      const data = await res.json().catch(() => null);

      if (!res.ok || !data || !data.ok) {
        const err = (data && (typeof data.error === "string" ? data.error : data.error && data.error.message)) ||
          "تعذّر التحقّق من الكود. تأكّد من فتح المنصّة عبر رابطها الرسميّ.";
        if (isAuto && !(data && data.isTenantMismatch)) {
          clearCode();
          clearTenant();
        }
        showGate(err);
        return;
      }

      // حفظ رمز جلسة الإدارة الموقّع (24 ساعة) بدلًا من تخزين مفتاح ADMIN_KEY الصريح في المتصفّح
      const storedCode = (data.code === "SUPER-ADMIN" && data.sessionToken)
        ? data.sessionToken
        : (data.code === "SUPER-ADMIN" ? rawClean : (data.code || rawClean.toUpperCase()));
      saveCode(storedCode);
      saveTenant(data.tenantId || "main");
      activeSession = data;
      notifySessionChange();
      if (data.apkUrl) currentApkUrl = data.apkUrl;
      if (typeof data.iosAppEnabled === "boolean") iosAppEnabled = data.iosAppEnabled;
      if (typeof data.iosAppUrl === "string") iosAppUrl = data.iosAppUrl;
      if (typeof data.pricingBadge === "string" && data.pricingBadge.trim()) {
        const pbEl = document.getElementById("pricingBadge");
        if (pbEl) pbEl.textContent = data.pricingBadge.trim();
      }
      if (typeof data.platformSubtitle === "string" && data.platformSubtitle.trim()) {
        const subEl = document.getElementById("siteSubtitle");
        if (subEl) subEl.textContent = data.platformSubtitle.trim();
      }
      applyTenantBranding(data.tenant || null);
      if (!data.tenant && data.themePrimary) {
        applyTenantThemeColors(data.themePrimary, data.themeSecondary);
      }
      hideGate();
      renderStudentBar(data);
      if (isStaffSession()) ensureStaffPanelLoaded().catch(() => {});
      sendTenantToSw(data.tenantId || "main");
      if (swRegistration && swRegistration.pushManager) {
        swRegistration.pushManager.getSubscription().then((s) => { if (s) saveSubscriptionToServer(s); }).catch(() => {});
      }

      const initialCourse = extractCourseFromUrl(window.location.hash);
      if (initialCourse) logCourseOpen(initialCourse);
    } catch (_) {
      showGate("تعذّر الاتصال بالخادم. تحقّق من اتصالك بالإنترنت وحاول مجدّدًا.");
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = "دخول إلى المنصّة"; }
    }
  }

  function bindCountryFlagToggle(selectId, flagId, onChangeExtra) {
    const sel = document.getElementById(selectId);
    const flg = document.getElementById(flagId);
    if (!sel || !flg) return;
    const sync = () => {
      const opt = sel.options[sel.selectedIndex];
      const iso = opt ? opt.getAttribute("data-iso") : "sy";
      flg.innerHTML = renderCountryFlagHtml(iso);
      if (onChangeExtra) onChangeExtra();
    };
    sel.addEventListener("change", sync);
    sync();
  }

  function initGate() {
    document.body.appendChild(gate);
    registerPlatformServiceWorker();
    const gInst = document.getElementById("haGateInstallBtn");
    if (gInst) gInst.addEventListener("click", triggerAppInstall);
    const gPush = document.getElementById("haGatePushBtn");
    if (gPush) gPush.addEventListener("click", () => enablePushNotifications(true));
    document.body.style.overflow = "hidden";
    bindCountryFlagToggle("haVisCountry", "haVisFlag");
    function isTeacherSyriaSelected() {
      const sel = document.getElementById("haTchCountry");
      return !sel || sel.value === "+963";
    }
    function renderTeacherPlansAndPayment() {
      const isSy = isTeacherSyriaSelected();
      const cur = isSy ? "ل.س" : "$";
      const sel = document.getElementById("haTchPlanSelect");
      if (sel) {
        const list = teacherPlansData.plans || [];
        if (list.length) {
          sel.innerHTML = list.map((p) => {
            const pr = isSy ? Number(p.price_syp || 0) : Number(p.price_usd || 0);
            const priceTxt = p.is_free ? "مجّانيّة" : `${fmtNum(pr)} ${cur}`;
            return `<option value="${escapeHtml(p.id)}" data-price="${p.is_free ? 0 : pr}" data-title="${escapeHtml(p.title)}">${escapeHtml(p.title)} — ${priceTxt} (${p.duration_days || 30} يومًا)</option>`;
          }).join("");
        } else {
          sel.innerHTML = `<option value="basic" data-price="0" data-title="باقة أساسيّة">باقة استضافة أستاذ (يُحدّد السعر بالتنسيق مع الإدارة)</option>`;
        }
      }
      const payBox = document.getElementById("haTchPaymentBox");
      const refLbl = document.getElementById("haTchPayRefLabel");
      if (payBox) {
        if (isSy) {
          if (refLbl) refLbl.textContent = "رقم عمليّة شام كاش (اختياريّ)";
          if (teacherPlansData.shamcashImage || teacherPlansData.shamcashNote) {
            payBox.style.display = "block";
            payBox.innerHTML = (teacherPlansData.shamcashImage ? `<img src="${escapeHtml(teacherPlansData.shamcashImage)}" alt="شام كاش" /><br>` : "") +
              (teacherPlansData.shamcashNote ? `<small style="color:#4A1220;font-weight:700;">${escapeHtml(teacherPlansData.shamcashNote)}</small>` : "");
          } else payBox.style.display = "none";
        } else {
          if (refLbl) refLbl.textContent = "رقم الحوالة البنكيّة / الإيصال (اختياريّ)";
          if (teacherPlansData.bankAccountInfo) {
            payBox.style.display = "block";
            payBox.innerHTML = `<div style="font-weight:800;color:#6B1D2F;margin-bottom:4px;">🏦 بيانات التحويل البنكيّ (خارج سوريا)</div><div style="text-align:right;">${escapeHtml(teacherPlansData.bankAccountInfo)}</div>`;
          } else payBox.style.display = "none";
        }
      }
    }
    let teacherPlansLoaded = false;
    function loadTeacherPlansLazy() {
      if (teacherPlansLoaded) return;
      teacherPlansLoaded = true;
      origFetch(`${WORKER_BASE}/api/teacher/plans`)
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => { if (d && d.ok) { teacherPlansData = d; renderTeacherPlansAndPayment(); } else { teacherPlansLoaded = false; } })
        .catch(() => { teacherPlansLoaded = false; });
    }
    bindCountryFlagToggle("haTchCountry", "haTchFlag", renderTeacherPlansAndPayment);

    gate.querySelectorAll("[data-tmode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        teacherAppMode = btn.getAttribute("data-tmode") === "join" ? "join" : "hosted";
        gate.querySelectorAll("[data-tmode]").forEach((b) => b.classList.toggle("active", b === btn));
        const hostedBlock = document.getElementById("haTchHostedBlock");
        const desc = document.getElementById("haTchModeDesc");
        const subBtn = document.getElementById("haTchBtn");
        if (hostedBlock) hostedBlock.style.display = teacherAppMode === "join" ? "none" : "block";
        if (desc) desc.textContent = teacherAppMode === "join"
          ? "انضمّ إلى كادر منصّة الأستاذ حسّان الحموي الأساسيّة لتدريس مادّتك وطلّابك ضمن فريقنا."
          : "امتلك منصّتك التعليميّة المستقلّة باسمك وألوانك وصورتك ومقرّراتك وطلّابك المعزولين تمامًا.";
        if (subBtn) subBtn.textContent = teacherAppMode === "join" ? "إرسال طلب الانضمام للمنصّة الأساسيّة" : "إرسال طلب استضافة أستاذ";
      });
    });

    const specSel = document.getElementById("haTchSpecSelect");
    const specCus = document.getElementById("haTchSpecCustom");
    if (specSel && specCus) {
      specSel.addEventListener("change", () => {
        const isCus = specSel.value === "__custom__";
        specCus.style.display = isCus ? "block" : "none";
        specCus.required = isCus;
      });
    }

    const cvPdfInp = document.getElementById("haTchCvPdf");
    if (cvPdfInp) {
      cvPdfInp.addEventListener("change", (e) => {
        teacherCvPdfBase64 = ""; teacherCvPdfName = "";
        const f = e.target.files && e.target.files[0];
        const note = document.getElementById("haTchCvPdfNote");
        if (!f) { if (note) note.textContent = ""; return; }
        if (f.size > 2 * 1024 * 1024) { alert("حجم ملفّ PDF يتجاوز 2 ميجابايت، يرجى ضغطه أوّلًا."); cvPdfInp.value = ""; return; }
        const rd = new FileReader();
        rd.onload = () => {
          teacherCvPdfBase64 = rd.result;
          teacherCvPdfName = f.name;
          if (note) note.textContent = "✅ تمّ إرفاق الملفّ: " + f.name;
        };
        rd.readAsDataURL(f);
      });
    }

    const payProofInp = document.getElementById("haTchPayProof");
    if (payProofInp) {
      payProofInp.addEventListener("change", (e) => {
        teacherPayProofBase64 = "";
        const f = e.target.files && e.target.files[0];
        const note = document.getElementById("haTchPayProofNote");
        if (!f) { if (note) note.textContent = ""; return; }
        if (f.size > 2 * 1024 * 1024) { alert("حجم الصورة يتجاوز 2 ميجابايت."); payProofInp.value = ""; return; }
        const rd = new FileReader();
        rd.onload = () => {
          teacherPayProofBase64 = rd.result;
          if (note) note.textContent = "✅ تمّ إرفاق صورة الوصل: " + f.name;
        };
        rd.readAsDataURL(f);
      });
    }
    bindCountryFlagToggle("haSubCountry", "haSubFlag", () => {
      updateTotalPrice();
      updatePaymentBox();
    });

    const durSel = document.getElementById("haSubDuration");
    if (durSel) durSel.addEventListener("change", updateTotalPrice);

    loadPricingForGate();

    gate.querySelectorAll(".ha-gate-tab").forEach((tabBtn) => {
      tabBtn.addEventListener("click", function () {
        const target = tabBtn.dataset.pane;
        gate.querySelectorAll(".ha-gate-tab").forEach((b) => b.classList.toggle("active", b === tabBtn));
        gate.querySelectorAll(".ha-gate-pane").forEach((p) => p.classList.toggle("active", p.id === `haPane-${target}`));
        if (target === "teacher") loadTeacherPlansLazy();
      });
    });

    document.getElementById("haGateForm").addEventListener("submit", function (e) {
      e.preventDefault();
      verifyCode(document.getElementById("haCodeInput").value, false);
    });

    document.getElementById("haGateVisitorForm").addEventListener("submit", async function (e) {
      e.preventDefault();
      const btn = document.getElementById("haVisBtn");
      const msg = document.getElementById("haVisMsg");
      const phone = document.getElementById("haVisCountry").value + document.getElementById("haVisPhone").value.trim().replace(/^0+/, "");
      btn.disabled = true;
      btn.textContent = "جارٍ الإرسال...";
      msg.className = "ha-gate-msg info";
      msg.textContent = "جارٍ إنشاء الكود وإرساله إلى بريدك...";
      try {
        const res = await origFetch(`${WORKER_BASE}/api/visitor/register`, {
          method: "POST",
          cache: "no-store",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            studentName: document.getElementById("haVisName").value.trim(),
            phone,
            email: document.getElementById("haVisEmail").value.trim(),
          }),
        });
        const data = await res.json().catch(() => null);
        msg.className = "ha-gate-msg " + (data && data.ok ? "ok" : "");
        msg.textContent = (data && (data.message || data.error)) || "تعذّر إرسال الكود.";
      } catch (_) {
        msg.className = "ha-gate-msg";
        msg.textContent = "تعذّر الاتصال بالخادم.";
      } finally {
        btn.disabled = false;
        btn.textContent = "إرسال كود الزائر إلى بريدي";
      }
    });

    document.getElementById("haGateSubForm").addEventListener("submit", async function (e) {
      e.preventDefault();
      const btn = document.getElementById("haSubBtn");
      const msg = document.getElementById("haSubMsg");
      const phone = document.getElementById("haSubCountry").value + document.getElementById("haSubPhone").value.trim().replace(/^0+/, "");
      const isSy = isSyriaSelected();
      const currency = isSy ? "ل.س" : "$";
      const durationDays = Number((document.getElementById("haSubDuration") || {}).value || 30);
      const mult = getSelectedDurationMultiplier();

      const pickedCourses = [];
      let pickedBundleId = "";
      let totalPrice = 0;
      let includeAi = false;
      let aiDailyLimit = 0;

      document.querySelectorAll("#haPricingList input:checked").forEach((inp) => {
        if (inp.dataset.type === "ai") {
          includeAi = true;
          const qSel = document.getElementById("haAiQuestionsSelect");
          aiDailyLimit = qSel ? Number(qSel.value || 20) : 20;
          const base10 = isSy ? Number(pricingData.aiPrice || 0) : Number(pricingData.aiPriceUsd || 0);
          totalPrice += base10 * (aiDailyLimit / 10) * mult;
        } else if (inp.dataset.type === "bundle") {
          pickedBundleId = inp.dataset.id;
          if (inp.dataset.free !== "1") {
            totalPrice += (isSy ? Number(inp.dataset.syp || 0) : Number(inp.dataset.usd || 0)) * mult;
          }
          String(inp.dataset.courses || "").split(",").forEach((c) => { if (c.trim()) pickedCourses.push(c.trim()); });
        } else if (inp.dataset.type === "course") {
          if (inp.dataset.free !== "1") {
            totalPrice += (isSy ? Number(inp.dataset.syp || 0) : Number(inp.dataset.usd || 0)) * mult;
          }
          pickedCourses.push(inp.dataset.id);
        }
      });

      totalPrice = Math.round(totalPrice * 100) / 100;
      const uniqueCourses = Array.from(new Set(pickedCourses)).join(",");
      if (!uniqueCourses && !includeAi) {
        msg.className = "ha-gate-msg";
        msg.textContent = "يرجى تحديد مقرّر واحد أو باقة أو اشتراك المساعد الذكيّ أوّلًا.";
        return;
      }

      btn.disabled = true;
      btn.textContent = "جارٍ التثبيت...";
      msg.className = "ha-gate-msg info";
      msg.textContent = "جارٍ حفظ طلب الاشتراك...";
      try {
        const res = await origFetch(`${WORKER_BASE}/api/subscribe`, {
          method: "POST",
          cache: "no-store",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            studentName: document.getElementById("haSubName").value.trim(),
            phone,
            email: document.getElementById("haSubEmail").value.trim(),
            bundleId: pickedBundleId,
            courseIds: uniqueCourses || "none",
            totalPrice,
            currency,
            durationDays,
            includeAi,
            aiDailyLimit,
            shamcashRef: document.getElementById("haSubRef").value.trim(),
            tenantId: (activeGateTenantInfo && activeGateTenantInfo.tenantId) || URL_TENANT_PARAM || "main",
          }),
        });
        const data = await res.json().catch(() => null);
        msg.className = "ha-gate-msg " + (data && data.ok ? "ok" : "");
        msg.textContent = (data && (data.message || data.error)) || "تعذّر تثبيت الطلب.";
      } catch (_) {
        msg.className = "ha-gate-msg";
        msg.textContent = "تعذّر الاتصال بالخادم.";
      } finally {
        btn.disabled = false;
        btn.textContent = "تثبيت طلب الاشتراك";
      }
    });

    document.getElementById("haGateTeacherForm").addEventListener("submit", async function (e) {
      e.preventDefault();
      const btn = document.getElementById("haTchBtn");
      const msg = document.getElementById("haTchMsg");
      const phone = document.getElementById("haTchCountry").value + document.getElementById("haTchPhone").value.trim().replace(/^0+/, "");
      const specVal = document.getElementById("haTchSpecSelect").value;
      const specialty = specVal === "__custom__" ? document.getElementById("haTchSpecCustom").value.trim() : specVal;
      const cvText = document.getElementById("haTchCv").value.trim();

      if (!specialty) { msg.className = "ha-gate-msg"; msg.textContent = "يرجى اختيار التخصّص أو كتابة المادّة الجديدة."; return; }
      if (!cvText && !teacherCvPdfBase64) { msg.className = "ha-gate-msg"; msg.textContent = "يرجى كتابة نبذة عن خبرتك أو إرفاق السيرة الذاتيّة PDF."; return; }

      const planSel = document.getElementById("haTchPlanSelect");
      const opt = planSel && planSel.options[planSel.selectedIndex];
      const isSy = document.getElementById("haTchCountry").value === "+963";

      btn.disabled = true;
      btn.textContent = "جارٍ إرسال الطلب...";
      msg.className = "ha-gate-msg info";
      msg.textContent = "جارٍ حفظ طلبك وإرساله للإدارة...";
      try {
        const res = await origFetch(`${WORKER_BASE}/api/teacher/apply`, {
          method: "POST",
          cache: "no-store",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            appType: teacherAppMode,
            fullName: document.getElementById("haTchName").value.trim(),
            phone,
            email: document.getElementById("haTchEmail").value.trim(),
            specialty,
            targetScopes: document.getElementById("haTchScopes").value.trim(),
            cvText,
            cvPdfBase64: teacherCvPdfBase64,
            cvPdfName: teacherCvPdfName,
            selectedPlanId: teacherAppMode === "hosted" && opt ? opt.value : "",
            planText: teacherAppMode === "hosted" && opt ? (opt.getAttribute("data-title") || opt.textContent) : "انضمام للمنصّة الأساسيّة",
            totalPrice: teacherAppMode === "hosted" && opt ? Number(opt.getAttribute("data-price") || 0) : 0,
            currency: isSy ? "ل.س" : "$",
            paymentProofBase64: teacherAppMode === "hosted" ? teacherPayProofBase64 : "",
            paymentRef: teacherAppMode === "hosted" ? document.getElementById("haTchPayRef").value.trim() : "",
            selectedSubjects: teacherAppMode === "hosted" ? Array.from(document.querySelectorAll(".ha-tch-subj-cb:checked")).map((c) => c.value).join(",") : "",
          }),
        });
        const data = await res.json().catch(() => null);
        msg.className = "ha-gate-msg " + (data && data.ok ? "ok" : "");
        msg.textContent = (data && (data.message || data.error)) || "تعذّر إرسال الطلب.";
        if (data && data.ok) {
          document.getElementById("haGateTeacherForm").reset();
          teacherCvPdfBase64 = ""; teacherCvPdfName = ""; teacherPayProofBase64 = "";
          if (document.getElementById("haTchCvPdfNote")) document.getElementById("haTchCvPdfNote").textContent = "";
          if (document.getElementById("haTchPayProofNote")) document.getElementById("haTchPayProofNote").textContent = "";
        }
      } catch (_) {
        msg.className = "ha-gate-msg";
        msg.textContent = "تعذّر الاتصال بالخادم.";
      } finally {
        btn.disabled = false;
        btn.textContent = teacherAppMode === "join" ? "إرسال طلب الانضمام للمنصّة الأساسيّة" : "إرسال طلب استضافة أستاذ";
      }
    });

    const saved = getSavedCode();
    if (saved) {
      document.getElementById("haCodeInput").value = saved;
      verifyCode(saved, true);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initGate);
  } else {
    initGate();
  }
})();
