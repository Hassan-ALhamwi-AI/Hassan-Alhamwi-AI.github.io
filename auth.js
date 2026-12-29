/*
 * بوابة الحماية والتحقّق من أكواد التفعيل وتسجيل الدخول + حماية النسخ (auth.js)
 * منصّة الأستاذ حسّان الحموي التعليميّة الذكيّة
 */
(function () {
  "use strict";

  const WORKER_BASE = (
    (window.PLATFORM_CATALOG && window.PLATFORM_CATALOG.workerUrl) ||
    "https://long-dream-8fc1.hassan23121998.workers.dev"
  ).replace(/\/+$/, "");

  const CODE_KEY = "ha_access_code";
  const DEVICE_KEY = "ha_device_id";
  const origFetch = window.fetch.bind(window);
  let activeSession = null;
  let lastLoggedCourse = "";
  let pricingData = {
    currencyLabel: "ل.س",
    aiPrice: 0,
    aiDailyLimit: 20,
    shamcashImage: "",
    shamcashNote: "",
    courses: [],
    bundles: [],
  };

  const COURSE_ARABIC_TITLES = {
    "irab-level1": "النحو - المستوى الأول",
    "irab-level2": "النحو - المستوى الثاني",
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

  const COUNTRY_CODES = [
    // سوريا والدول العربيّة
    { iso: "sy", code: "+963", label: "سوريا (+963)" },
    { iso: "ps", code: "+970", label: "فلسطين (+970)" },
    { iso: "lb", code: "+961", label: "لبنان (+961)" },
    { iso: "jo", code: "+962", label: "الأردن (+962)" },
    { iso: "iq", code: "+964", label: "العراق (+964)" },
    { iso: "sa", code: "+966", label: "السعوديّة (+966)" },
    { iso: "ae", code: "+971", label: "الإمارات (+971)" },
    { iso: "kw", code: "+965", label: "الكويت (+965)" },
    { iso: "qa", code: "+974", label: "قطر (+974)" },
    { iso: "bh", code: "+973", label: "البحرين (+973)" },
    { iso: "om", code: "+968", label: "عُمان (+968)" },
    { iso: "ye", code: "+967", label: "اليمن (+967)" },
    { iso: "eg", code: "+20",  label: "مصر (+20)" },
    { iso: "sd", code: "+249", label: "السودان (+249)" },
    { iso: "ly", code: "+218", label: "ليبيا (+218)" },
    { iso: "tn", code: "+216", label: "تونس (+216)" },
    { iso: "dz", code: "+213", label: "الجزائر (+213)" },
    { iso: "ma", code: "+212", label: "المغرب (+212)" },
    { iso: "mr", code: "+222", label: "موريتانيا (+222)" },
    { iso: "so", code: "+252", label: "الصومال (+252)" },
    { iso: "dj", code: "+253", label: "جيبوتي (+253)" },
    { iso: "km", code: "+269", label: "جزر القمر (+269)" },

    // سائر دول العالم
    { iso: "af", code: "+93",   label: "أفغانستان (+93)" },
    { iso: "al", code: "+355",  label: "ألبانيا (+355)" },
    { iso: "de", code: "+49",   label: "ألمانيا (+49)" },
    { iso: "ad", code: "+376",  label: "أندورا (+376)" },
    { iso: "ao", code: "+244",  label: "أنغولا (+244)" },
    { iso: "ag", code: "+1268", label: "أنتيغوا وبربودا (+1268)" },
    { iso: "ar", code: "+54",   label: "الأرجنتين (+54)" },
    { iso: "am", code: "+374",  label: "أرمينيا (+374)" },
    { iso: "au", code: "+61",   label: "أستراليا (+61)" },
    { iso: "at", code: "+43",   label: "النمسا (+43)" },
    { iso: "az", code: "+994",  label: "أذربيجان (+994)" },
    { iso: "bs", code: "+1242", label: "البهاما (+1242)" },
    { iso: "bd", code: "+880",  label: "بنغلاديش (+880)" },
    { iso: "bb", code: "+1246", label: "بربادوس (+1246)" },
    { iso: "by", code: "+375",  label: "بيلاروسيا (+375)" },
    { iso: "be", code: "+32",   label: "بلجيكا (+32)" },
    { iso: "bz", code: "+501",  label: "بليز (+501)" },
    { iso: "bj", code: "+229",  label: "بنين (+229)" },
    { iso: "bt", code: "+975",  label: "بوتان (+975)" },
    { iso: "bo", code: "+591",  label: "بوليفيا (+591)" },
    { iso: "ba", code: "+387",  label: "البوسنة والهرسك (+387)" },
    { iso: "bw", code: "+267",  label: "بوتسوانا (+267)" },
    { iso: "br", code: "+55",   label: "البرازيل (+55)" },
    { iso: "bn", code: "+673",  label: "بروناي (+673)" },
    { iso: "bg", code: "+359",  label: "بلغاريا (+359)" },
    { iso: "bf", code: "+226",  label: "بوركينا فاسو (+226)" },
    { iso: "bi", code: "+257",  label: "بوروندي (+257)" },
    { iso: "kh", code: "+855",  label: "كمبوديا (+855)" },
    { iso: "cm", code: "+237",  label: "الكاميرون (+237)" },
    { iso: "ca", code: "+1",    label: "كندا (+1)" },
    { iso: "cv", code: "+238",  label: "الرأس الأخضر (+238)" },
    { iso: "cf", code: "+236",  label: "أفريقيا الوسطى (+236)" },
    { iso: "td", code: "+235",  label: "تشاد (+235)" },
    { iso: "cl", code: "+56",   label: "تشيلي (+56)" },
    { iso: "cn", code: "+86",   label: "الصين (+86)" },
    { iso: "co", code: "+57",   label: "كولومبيا (+57)" },
    { iso: "cg", code: "+242",  label: "الكونغو (+242)" },
    { iso: "cd", code: "+243",  label: "الكونغو الديمقراطيّة (+243)" },
    { iso: "cr", code: "+506",  label: "كوستاريكا (+506)" },
    { iso: "hr", code: "+385",  label: "كرواتيا (+385)" },
    { iso: "cu", code: "+53",   label: "كوبا (+53)" },
    { iso: "cy", code: "+357",  label: "قبرص (+357)" },
    { iso: "cz", code: "+420",  label: "التشيك (+420)" },
    { iso: "dk", code: "+45",   label: "الدنمارك (+45)" },
    { iso: "dm", code: "+1767", label: "دومينيكا (+1767)" },
    { iso: "do", code: "+1809", label: "الدومينيكان (+1809)" },
    { iso: "ec", code: "+593",  label: "الإكوادور (+593)" },
    { iso: "sv", code: "+503",  label: "السلفادور (+503)" },
    { iso: "gq", code: "+240",  label: "غينيا الاستوائيّة (+240)" },
    { iso: "er", code: "+291",  label: "إريتريا (+291)" },
    { iso: "ee", code: "+372",  label: "إستونيا (+372)" },
    { iso: "sz", code: "+268",  label: "إسواتيني (+268)" },
    { iso: "et", code: "+251",  label: "إثيوبيا (+251)" },
    { iso: "fj", code: "+679",  label: "فيجي (+679)" },
    { iso: "fi", code: "+358",  label: "فنلندا (+358)" },
    { iso: "fr", code: "+33",   label: "فرنسا (+33)" },
    { iso: "ga", code: "+241",  label: "الغابون (+241)" },
    { iso: "gm", code: "+220",  label: "غامبيا (+220)" },
    { iso: "ge", code: "+995",  label: "جورجيا (+995)" },
    { iso: "gh", code: "+233",  label: "غانا (+233)" },
    { iso: "gr", code: "+30",   label: "اليونان (+30)" },
    { iso: "gd", code: "+1473", label: "غرينادا (+1473)" },
    { iso: "gt", code: "+502",  label: "غواتيمالا (+502)" },
    { iso: "gn", code: "+224",  label: "غينيا (+224)" },
    { iso: "gw", code: "+245",  label: "غينيا بيساو (+245)" },
    { iso: "gy", code: "+592",  label: "غيانا (+592)" },
    { iso: "ht", code: "+509",  label: "هايتي (+509)" },
    { iso: "hn", code: "+504",  label: "هندوراس (+504)" },
    { iso: "hu", code: "+36",   label: "المجر (+36)" },
    { iso: "is", code: "+354",  label: "آيسلندا (+354)" },
    { iso: "in", code: "+91",   label: "الهند (+91)" },
    { iso: "id", code: "+62",   label: "إندونيسيا (+62)" },
    { iso: "ir", code: "+98",   label: "إيران (+98)" },
    { iso: "ie", code: "+353",  label: "أيرلندا (+353)" },
    { iso: "it", code: "+39",   label: "إيطاليا (+39)" },
    { iso: "ci", code: "+225",  label: "ساحل العاج (+225)" },
    { iso: "jm", code: "+1876", label: "جامايكا (+1876)" },
    { iso: "jp", code: "+81",   label: "اليابان (+81)" },
    { iso: "kz", code: "+7",    label: "كازاخستان (+7)" },
    { iso: "ke", code: "+254",  label: "كينيا (+254)" },
    { iso: "ki", code: "+686",  label: "كيريباتي (+686)" },
    { iso: "kp", code: "+850",  label: "كوريا الشماليّة (+850)" },
    { iso: "kr", code: "+82",   label: "كوريا الجنوبيّة (+82)" },
    { iso: "xk", code: "+383",  label: "كوسوفو (+383)" },
    { iso: "kg", code: "+996",  label: "قيرغيزستان (+996)" },
    { iso: "la", code: "+856",  label: "لاوس (+856)" },
    { iso: "lv", code: "+371",  label: "لاتفيا (+371)" },
    { iso: "ls", code: "+266",  label: "ليسوتو (+266)" },
    { iso: "lr", code: "+231",  label: "ليبيريا (+231)" },
    { iso: "li", code: "+423",  label: "ليختنشتاين (+423)" },
    { iso: "lt", code: "+370",  label: "ليتوانيا (+370)" },
    { iso: "lu", code: "+352",  label: "لوكسمبورغ (+352)" },
    { iso: "mg", code: "+261",  label: "مدغشقر (+261)" },
    { iso: "mw", code: "+265",  label: "مالاوي (+265)" },
    { iso: "my", code: "+60",   label: "ماليزيا (+60)" },
    { iso: "mv", code: "+960",  label: "المالديف (+960)" },
    { iso: "ml", code: "+223",  label: "مالي (+223)" },
    { iso: "mt", code: "+356",  label: "مالطا (+356)" },
    { iso: "mh", code: "+692",  label: "جزر مارشال (+692)" },
    { iso: "mu", code: "+230",  label: "موريشيوس (+230)" },
    { iso: "mx", code: "+52",   label: "المكسيك (+52)" },
    { iso: "fm", code: "+691",  label: "ميكرونيزيا (+691)" },
    { iso: "md", code: "+373",  label: "مولدوفا (+373)" },
    { iso: "mc", code: "+377",  label: "موناكو (+377)" },
    { iso: "mn", code: "+976",  label: "منغوليا (+976)" },
    { iso: "me", code: "+382",  label: "الجبل الأسود (+382)" },
    { iso: "mz", code: "+258",  label: "موزمبيق (+258)" },
    { iso: "mm", code: "+95",   label: "ميانمار (+95)" },
    { iso: "na", code: "+264",  label: "ناميبيا (+264)" },
    { iso: "nr", code: "+674",  label: "ناورو (+674)" },
    { iso: "np", code: "+977",  label: "نيبال (+977)" },
    { iso: "nl", code: "+31",   label: "هولندا (+31)" },
    { iso: "nz", code: "+64",   label: "نيوزيلندا (+64)" },
    { iso: "ni", code: "+505",  label: "نيكاراغوا (+505)" },
    { iso: "ne", code: "+227",  label: "النيجر (+227)" },
    { iso: "ng", code: "+234",  label: "نيجيريا (+234)" },
    { iso: "mk", code: "+389",  label: "مقدونيا الشماليّة (+389)" },
    { iso: "no", code: "+47",   label: "النرويج (+47)" },
    { iso: "pk", code: "+92",   label: "باكستان (+92)" },
    { iso: "pw", code: "+680",  label: "بالاو (+680)" },
    { iso: "pa", code: "+507",  label: "بنما (+507)" },
    { iso: "pg", code: "+675",  label: "بابوا غينيا الجديدة (+675)" },
    { iso: "py", code: "+595",  label: "باراغواي (+595)" },
    { iso: "pe", code: "+51",   label: "بيرو (+51)" },
    { iso: "ph", code: "+63",   label: "الفلبين (+63)" },
    { iso: "pl", code: "+48",   label: "بولندا (+48)" },
    { iso: "pt", code: "+351",  label: "البرتغال (+351)" },
    { iso: "ro", code: "+40",   label: "رومانيا (+40)" },
    { iso: "ru", code: "+7",    label: "روسيا (+7)" },
    { iso: "rw", code: "+250",  label: "رواندا (+250)" },
    { iso: "kn", code: "+1869", label: "سانت كيتس ونيفيس (+1869)" },
    { iso: "lc", code: "+1758", label: "سانت لوسيا (+1758)" },
    { iso: "vc", code: "+1784", label: "سانت فنسنت (+1784)" },
    { iso: "ws", code: "+685",  label: "ساموا (+685)" },
    { iso: "sm", code: "+378",  label: "سان مارينو (+378)" },
    { iso: "st", code: "+239",  label: "ساو تومي وبرينسيبي (+239)" },
    { iso: "sn", code: "+221",  label: "السنغال (+221)" },
    { iso: "rs", code: "+381",  label: "صربيا (+381)" },
    { iso: "sc", code: "+248",  label: "سيشل (+248)" },
    { iso: "sl", code: "+232",  label: "سيراليون (+232)" },
    { iso: "sg", code: "+65",   label: "سنغافورة (+65)" },
    { iso: "sk", code: "+421",  label: "سلوفاكيا (+421)" },
    { iso: "si", code: "+386",  label: "سلوفينيا (+386)" },
    { iso: "sb", code: "+677",  label: "جزر سليمان (+677)" },
    { iso: "za", code: "+27",   label: "جنوب أفريقيا (+27)" },
    { iso: "ss", code: "+211",  label: "جنوب السودان (+211)" },
    { iso: "es", code: "+34",   label: "إسبانيا (+34)" },
    { iso: "lk", code: "+94",   label: "سريلانكا (+94)" },
    { iso: "sr", code: "+597",  label: "سورينام (+597)" },
    { iso: "se", code: "+46",   label: "السويد (+46)" },
    { iso: "ch", code: "+41",   label: "سويسرا (+41)" },
    { iso: "tw", code: "+886",  label: "تايوان (+886)" },
    { iso: "tj", code: "+992",  label: "طاجيكستان (+992)" },
    { iso: "tz", code: "+255",  label: "تنزانيا (+255)" },
    { iso: "th", code: "+66",   label: "تايلاند (+66)" },
    { iso: "tl", code: "+670",  label: "تيمور الشرقيّة (+670)" },
    { iso: "tg", code: "+228",  label: "توغو (+228)" },
    { iso: "to", code: "+676",  label: "تونغا (+676)" },
    { iso: "tt", code: "+1868", label: "ترينيداد وتوباغو (+1868)" },
    { iso: "tr", code: "+90",   label: "تركيا (+90)" },
    { iso: "tm", code: "+993",  label: "تركمانستان (+993)" },
    { iso: "tv", code: "+688",  label: "توفالو (+688)" },
    { iso: "ug", code: "+256",  label: "أوغندا (+256)" },
    { iso: "ua", code: "+380",  label: "أوكرانيا (+380)" },
    { iso: "gb", code: "+44",   label: "المملكة المتّحدة (+44)" },
    { iso: "us", code: "+1",    label: "الولايات المتّحدة (+1)" },
    { iso: "uy", code: "+598",  label: "أوروغواي (+598)" },
    { iso: "uz", code: "+998",  label: "أوزبكستان (+998)" },
    { iso: "vu", code: "+678",  label: "فانواتو (+678)" },
    { iso: "va", code: "+379",  label: "الفاتيكان (+379)" },
    { iso: "ve", code: "+58",   label: "فنزويلا (+58)" },
    { iso: "vn", code: "+84",   label: "فيتنام (+84)" },
    { iso: "zm", code: "+260",  label: "زامبيا (+260)" },
    { iso: "zw", code: "+263",  label: "زيمبابوي (+263)" }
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
    try { return (localStorage.getItem(CODE_KEY) || "").trim().toUpperCase(); } catch (_) { return ""; }
  }
  function saveCode(code) {
    try { localStorage.setItem(CODE_KEY, String(code || "").trim().toUpperCase()); } catch (_) {}
  }
  function clearCode() {
    try { localStorage.removeItem(CODE_KEY); } catch (_) {}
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

  // =====================================================================
  // حماية النسخ: منع التحديد والنسخ والزرّ الأيمن واختصارات الطباعة
  // =====================================================================
  function isEditableTarget(el) {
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
  document.addEventListener("keydown", function (e) {
    const k = String(e.key || "").toLowerCase();
    const ctrl = e.ctrlKey || e.metaKey;
    if (ctrl && ["p", "s", "u"].includes(k)) {
      e.preventDefault();
      return;
    }
    if (ctrl && ["c", "x", "a"].includes(k) && !isEditableTarget(e.target)) {
      e.preventDefault();
      return;
    }
    if (e.key === "F12" || (ctrl && e.shiftKey && ["i", "j", "c"].includes(k))) {
      e.preventDefault();
    }
  });

  // حقن ترويستَي الكود والجهاز ومنع التخزين المؤقّت مع الطلبات المحميّة
  window.fetch = async function (input, init) {
    const urlStr = typeof input === "string" ? input : (input && input.url) || "";
    const isPublicEndpoint =
      urlStr.includes("/api/login") ||
      urlStr.includes("/api/visitor/register") ||
      urlStr.includes("/api/subscribe") ||
      urlStr.includes("/api/pricing");
    const isWorkerReq = urlStr.startsWith(WORKER_BASE) && !isPublicEndpoint;

    if (urlStr.startsWith(WORKER_BASE)) {
      init = Object.assign({ cache: "no-store" }, init);
    }

    if (isWorkerReq) {
      const headers = new Headers(init.headers || {});
      const code = getSavedCode();
      if (code) headers.set("X-Access-Code", code);
      headers.set("X-Device-Id", getDeviceId());
      init.headers = headers;
    }

    const res = await origFetch(input, init);

    if (isWorkerReq && (res.status === 401 || res.status === 403)) {
      try {
        const clone = res.clone();
        const data = await clone.json();
        const msg = (data && data.error && (data.error.message || data.error)) || "";
        if (msg && !String(msg).includes("النطاق")) {
          clearCode();
          activeSession = null;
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
      if (!activeSession || activeSession.allowedCourses === "all") return;
      const target = e.target.closest("[data-open-course]");
      if (!target) return;
      const cid = target.getAttribute("data-open-course");
      const allowedList = String(activeSession.allowedCourses || "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      if (cid && !allowedList.includes(cid)) {
        e.preventDefault();
        e.stopImmediatePropagation();
        alert("هذا المقرّر غير مشمول في كود التفعيل الخاصّ بك حاليًّا.");
      }
    },
    true
  );

  // تنسيقات الحماية والبوابة الخارجيّة وشريط الطالب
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
      max-width: 520px;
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
      grid-template-columns: repeat(3, 1fr);
      gap: 6px;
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
      font-size: 0.82rem;
      font-weight: 700;
      padding: 8px 4px;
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
    .ha-gate-input, .ha-select {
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
    .ha-gate-input.code-box { font-size: 1.05rem; font-weight: 700; text-align: center; direction: ltr; letter-spacing: 1px; margin-bottom: 10px; }
    .ha-gate-input:focus, .ha-select:focus { border-color: #B8862D; box-shadow: 0 0 0 3px rgba(184, 134, 45, 0.18); }
    .ha-phone-row { display: flex; align-items: center; gap: 6px; direction: ltr; }
    .ha-phone-row .ha-select { width: 148px; flex-shrink: 0; font-size: 0.82rem; padding: 8px 6px; }
    .ha-country-flag { display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; width: 28px; height: 19px; }
    .ha-box-list {
      border: 1px solid #DFD0BD;
      border-radius: 10px;
      background: #FBF7F0;
      padding: 8px;
      max-height: 210px;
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
    .ha-sub-item-left { display: flex; align-items: center; gap: 7px; font-weight: 700; color: #2A191D; }
    .ha-price-tag { font-size: 0.78rem; font-weight: 800; color: #6B1D2F; background: #F7EBEE; padding: 2px 8px; border-radius: 999px; white-space: nowrap; }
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
    .ha-qr-box { text-align: center; margin: 8px 0; padding: 8px; border: 1px dashed #DFC38A; border-radius: 10px; background: #FFFBF4; }
    .ha-qr-box img { max-width: 150px; border-radius: 8px; border: 1px solid #DFD0BD; }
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
    .ha-logout-btn {
      appearance: none;
      border: 1px solid #DFC38A;
      background: rgba(74, 18, 32, 0.65);
      color: #FFF6E6;
      font-family: inherit;
      font-size: 0.78rem;
      font-weight: 700;
      padding: 3px 10px;
      border-radius: 8px;
      cursor: pointer;
    }
    .ha-logout-btn:hover { background: rgba(184, 134, 45, 0.35); }
  `;
  document.head.appendChild(style);

  const countryOptsHtml = COUNTRY_CODES.map(
    (c) => `<option value="${c.code}" data-iso="${c.iso}">${c.label}</option>`
  ).join("");

  const gate = document.createElement("div");
  gate.id = "haAuthGate";
  gate.innerHTML = `
    <div class="ha-gate-card">
      <img src="teacher.webp" alt="الأستاذ حسّان الحموي" class="ha-gate-avatar" />
      <div class="ha-gate-badge">بوابة الدخول المخصّصة للطلبة والزوّار</div>
      <h2 class="ha-gate-title">مِنَصَّةُ الأستاذِ حسَّان الحموي</h2>

      <div class="ha-gate-tabs">
        <button type="button" class="ha-gate-tab active" data-pane="login">🔑 دخول بالكود</button>
        <button type="button" class="ha-gate-tab" data-pane="visitor">✉️ كود زائر</button>
        <button type="button" class="ha-gate-tab" data-pane="subscribe">💳 اشتراك</button>
      </div>

      <!-- 1. دخول بالكود -->
      <div class="ha-gate-pane active" id="haPane-login">
        <p class="ha-gate-desc">أدخل كود التفعيل (HA-XXXX-XXXX) أو كود الزائر (VIS-XXXX) للدخول إلى المنصّة.</p>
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

      <!-- 3. طلب اشتراك مع التسعيرة والباقات -->
      <div class="ha-gate-pane" id="haPane-subscribe">
        <form id="haGateSubForm">
          <div class="ha-field">
            <label for="haSubName">اسم الطالب الثلاثيّ</label>
            <input id="haSubName" class="ha-gate-input" required placeholder="مثال: حسَّان محمود الحموي" />
          </div>
          <div class="ha-field">
            <label for="haSubPhone">رقم الهاتف (اختر الدولة أوّلًا)</label>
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
            <label>الباقات والموادّ المتاحة (اختر ما تريد الاشتراك به):</label>
            <div id="haPricingList" class="ha-box-list">
              <div style="text-align:center;color:#5F474C;font-size:0.84rem;">جارٍ تحميل الموادّ والتسعيرة...</div>
            </div>
          </div>

          <div class="ha-total-bar">
            <span>المجموع التقريبيّ:</span>
            <span id="haTotalPrice">0 ل.س</span>
          </div>

          <div id="haShamcashBox" class="ha-qr-box" style="display:none;"></div>

          <div class="ha-field">
            <label for="haSubRef">رقم عمليّة شام كاش (اختياريّ)</label>
            <input id="haSubRef" class="ha-gate-input" placeholder="أو أرسل صورة الوصل على واتساب الاشتراكات" />
          </div>
          <button id="haSubBtn" class="ha-gate-btn" type="submit">تثبيت طلب الاشتراك</button>
          <a href="https://wa.me/963953801873" target="_blank" rel="noopener" class="ha-gate-btn wa-green">
            📲 إرسال الوصل عبر واتساب الاشتراكات (+963953801873)
          </a>
        </form>
        <div id="haSubMsg" class="ha-gate-msg"></div>
      </div>
    </div>
  `;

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

  function updateTotalPrice() {
    const cur = pricingData.currencyLabel || "ل.س";
    let total = 0;
    document.querySelectorAll("#haPricingList input:checked").forEach((inp) => {
      total += Number(inp.dataset.price || 0);
    });
    const el = document.getElementById("haTotalPrice");
    if (el) el.textContent = `${total} ${cur}`;
  }

  function getArabicCourseTitle(c) {
    const cid = String(c.course_id || "").trim();
    const srvTitle = String(c.title || "").trim();
    if (srvTitle && srvTitle !== cid) return srvTitle;
    return COURSE_ARABIC_TITLES[cid] || cid;
  }

  async function loadPricingForGate() {
    const listEl = document.getElementById("haPricingList");
    const qrBox = document.getElementById("haShamcashBox");
    try {
      const res = await origFetch(`${WORKER_BASE}/api/pricing?t=${Date.now()}`, { cache: "no-store" });
      const data = await res.json();
      if (data && data.ok) pricingData = data;
    } catch (_) {}

    const cur = pricingData.currencyLabel || "ل.س";
    let html = "";

    if (pricingData.bundles && pricingData.bundles.length) {
      html += `<div style="font-size:0.78rem;font-weight:800;color:#6B1D2F;">🎁 الباقات المتاحة حاليًّا</div>`;
      pricingData.bundles.forEach((b) => {
        html += `
          <label class="ha-sub-item">
            <span class="ha-sub-item-left">
              <input type="checkbox" data-type="bundle" data-id="${escapeHtml(b.id)}" data-courses="${escapeHtml(b.course_ids)}" data-price="${Number(b.price || 0)}" />
              <span>${escapeHtml(b.title)}</span>
            </span>
            <span class="ha-price-tag">${Number(b.price || 0)} ${escapeHtml(cur)}</span>
          </label>`;
      });
    }

    if (pricingData.courses && pricingData.courses.length) {
      html += `<div style="font-size:0.78rem;font-weight:800;color:#6B1D2F;margin-top:4px;">📘 المقرّرات المتاحة الآن</div>`;
      pricingData.courses.forEach((c) => {
        const label = getArabicCourseTitle(c);
        const priceTxt = c.access_mode === "paid" ? `${Number(c.price || 0)} ${cur}` : "مجانيّ";
        html += `
          <label class="ha-sub-item">
            <span class="ha-sub-item-left">
              <input type="checkbox" data-type="course" data-id="${escapeHtml(c.course_id)}" data-price="${c.access_mode === "paid" ? Number(c.price || 0) : 0}" />
              <span>${escapeHtml(label)}</span>
            </span>
            <span class="ha-price-tag">${escapeHtml(priceTxt)}</span>
          </label>`;
      });
    }

    html += `
      <div style="font-size:0.78rem;font-weight:800;color:#6B1D2F;margin-top:4px;">🤖 المساعد الذكيّ</div>
      <label class="ha-sub-item">
        <span class="ha-sub-item-left">
          <input type="checkbox" id="haIncludeAiCb" data-type="ai" data-price="${Number(pricingData.aiPrice || 0)}" />
          <span>اشتراك المساعد الذكيّ (${Number(pricingData.aiDailyLimit || 20)} سؤالًا/يوميًّا)</span>
        </span>
        <span class="ha-price-tag">${Number(pricingData.aiPrice || 0)} ${escapeHtml(cur)}</span>
      </label>`;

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

    listEl.innerHTML = html;
    listEl.querySelectorAll("input[type='checkbox']").forEach((cb) => cb.addEventListener("change", updateTotalPrice));
    updateTotalPrice();

    if (pricingData.shamcashImage || pricingData.shamcashNote) {
      qrBox.style.display = "block";
      qrBox.innerHTML =
        (pricingData.shamcashImage ? `<img src="${escapeHtml(pricingData.shamcashImage)}" alt="شام كاش" /><br>` : "") +
        (pricingData.shamcashNote ? `<small style="color:#4A1220;font-weight:700;">${escapeHtml(pricingData.shamcashNote)}</small>` : "");
    }
  }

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
    bar.innerHTML = `
      <span>👤 ${escapeHtml(session.studentName)}</span>
      <span>•</span>
      <span>📅 الاشتراك: <strong>${escapeHtml(startTxt)}</strong></span>
      <span>•</span>
      <span>⏳ الانتهاء: <strong>${escapeHtml(endTxt)}</strong></span>
      <span>•</span>
      <span>🤖 المتبقّي اليوم: <strong>${escapeHtml(session.aiRemaining)}</strong></span>
      <button type="button" class="ha-logout-btn" id="haLogoutBtn">تسجيل خروج</button>
    `;
    document.getElementById("haLogoutBtn").addEventListener("click", function () {
      if (!confirm("هل تريد تسجيل الخروج من هذا الكود؟")) return;
      clearCode();
      activeSession = null;
      lastLoggedCourse = "";
      bar.remove();
      const inp = document.getElementById("haCodeInput");
      if (inp) inp.value = "";
      showGate("تمّ تسجيل الخروج بنجاح.", true);
    });
  }

  async function verifyCode(code, isAuto) {
    const btn = document.getElementById("haGateSubmit");
    const msgEl = document.getElementById("haGateMsg");
    const clean = String(code || "").trim().toUpperCase();
    if (!clean) { showGate("يرجى كتابة كود التفعيل أوّلًا."); return; }

    if (btn) { btn.disabled = true; btn.textContent = "جارٍ التحقّق..."; }
    if (msgEl) {
      msgEl.className = "ha-gate-msg info";
      msgEl.textContent = isAuto ? "جارٍ استعادة جلستك..." : "جارٍ التحقّق من كود التفعيل...";
    }

    try {
      const res = await origFetch(`${WORKER_BASE}/api/login`, {
        method: "POST",
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: clean, deviceId: getDeviceId() }),
      });
      const data = await res.json().catch(() => null);

      if (!res.ok || !data || !data.ok) {
        const err = (data && (typeof data.error === "string" ? data.error : data.error && data.error.message)) ||
          "تعذّر التحقّق من الكود. تأكّد من فتح المنصّة عبر رابطها الرسميّ.";
        if (isAuto) clearCode();
        showGate(err);
        return;
      }

      saveCode(data.code || clean);
      activeSession = data;
      hideGate();
      renderStudentBar(data);

      const initialCourse = extractCourseFromUrl(window.location.hash);
      if (initialCourse) logCourseOpen(initialCourse);
    } catch (_) {
      showGate("تعذّر الاتصال بالخادم. تحقّق من اتصالك بالإنترنت وحاول مجدّدًا.");
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = "دخول إلى المنصّة"; }
    }
  }

  function bindCountryFlagToggle(selectId, flagId) {
    const sel = document.getElementById(selectId);
    const flg = document.getElementById(flagId);
    if (!sel || !flg) return;
    const sync = () => {
      const opt = sel.options[sel.selectedIndex];
      const iso = opt ? opt.getAttribute("data-iso") : "sy";
      flg.innerHTML = renderCountryFlagHtml(iso);
    };
    sel.addEventListener("change", sync);
    sync();
  }

  function initGate() {
    document.body.appendChild(gate);
    document.body.style.overflow = "hidden";
    bindCountryFlagToggle("haVisCountry", "haVisFlag");
    bindCountryFlagToggle("haSubCountry", "haSubFlag");
    loadPricingForGate();

    gate.querySelectorAll(".ha-gate-tab").forEach((tabBtn) => {
      tabBtn.addEventListener("click", function () {
        const target = tabBtn.dataset.pane;
        gate.querySelectorAll(".ha-gate-tab").forEach((b) => b.classList.toggle("active", b === tabBtn));
        gate.querySelectorAll(".ha-gate-pane").forEach((p) => p.classList.toggle("active", p.id === `haPane-${target}`));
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

      const pickedCourses = [];
      let pickedBundleId = "";
      let totalPrice = 0;
      let includeAi = false;

      document.querySelectorAll("#haPricingList input:checked").forEach((inp) => {
        totalPrice += Number(inp.dataset.price || 0);
        if (inp.dataset.type === "ai") includeAi = true;
        else if (inp.dataset.type === "bundle") {
          pickedBundleId = inp.dataset.id;
          String(inp.dataset.courses || "").split(",").forEach((c) => { if (c.trim()) pickedCourses.push(c.trim()); });
        } else if (inp.dataset.type === "course") {
          pickedCourses.push(inp.dataset.id);
        }
      });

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
            includeAi,
            shamcashRef: document.getElementById("haSubRef").value.trim(),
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
