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

  function getMainPlatformSubjectGroups(curriculumFromDash) {
    const irabItems = [
      { id: "irab-level1", title: "النحو - المستوى الأوّل" },
      { id: "irab-level2", title: "النحو - المستوى الثاني" },
      { id: "irab-level3", title: "النحو - المستوى الثالث" }
    ];

    const fallbackSchool = [
      { id: "g1",   name: "الصفّ الأوّل",         subjects: ["اللغة العربيّة", "الرياضيّات", "العلوم", "اللغة الإنكليزيّة", "الدراسات الاجتماعيّة", "التربية الدينيّة"] },
      { id: "g2",   name: "الصفّ الثاني",         subjects: ["اللغة العربيّة", "الرياضيّات", "العلوم", "اللغة الإنكليزيّة", "الدراسات الاجتماعيّة", "التربية الدينيّة"] },
      { id: "g3",   name: "الصفّ الثالث",         subjects: ["اللغة العربيّة", "الرياضيّات", "العلوم", "اللغة الإنكليزيّة", "الدراسات الاجتماعيّة", "التربية الدينيّة"] },
      { id: "g4",   name: "الصفّ الرابع",         subjects: ["اللغة العربيّة", "الرياضيّات", "العلوم", "اللغة الإنكليزيّة", "الدراسات الاجتماعيّة", "التربية الدينيّة"] },
      { id: "g5",   name: "الصفّ الخامس",         subjects: ["اللغة العربيّة", "الرياضيّات", "العلوم", "اللغة الإنكليزيّة", "الدراسات الاجتماعيّة", "التربية الدينيّة", "المعلوماتيّة"] },
      { id: "g6",   name: "الصفّ السادس",         subjects: ["اللغة العربيّة", "الرياضيّات", "العلوم", "اللغة الإنكليزيّة", "الدراسات الاجتماعيّة", "التربية الدينيّة", "المعلوماتيّة"] },
      { id: "g7",   name: "الصفّ السابع",         subjects: ["اللغة العربيّة", "الرياضيّات", "الفيزياء والكيمياء", "علم الأحياء والأرض", "اللغة الإنكليزيّة", "اللغة الفرنسيّة", "التاريخ", "الجغرافيا", "التربية الدينيّة", "المعلوماتيّة"] },
      { id: "g8",   name: "الصفّ الثامن",         subjects: ["اللغة العربيّة", "الرياضيّات", "الفيزياء والكيمياء", "علم الأحياء والأرض", "اللغة الإنكليزيّة", "اللغة الفرنسيّة", "التاريخ", "الجغرافيا", "التربية الدينيّة", "المعلوماتيّة"] },
      { id: "g9",   name: "الصفّ التاسع",         subjects: ["اللغة العربيّة", "الرياضيّات", "الفيزياء والكيمياء", "علم الأحياء والأرض", "اللغة الإنكليزيّة", "اللغة الفرنسيّة", "التاريخ", "الجغرافيا", "التربية الدينيّة"] },
      { id: "g10s", name: "الصفّ العاشر (العلميّ)", subjects: ["اللغة العربيّة", "الرياضيّات", "الفيزياء", "الكيمياء", "علم الأحياء", "اللغة الإنكليزيّة", "اللغة الفرنسيّة", "التربية الدينيّة", "المعلوماتيّة"] },
      { id: "g10l", name: "الصفّ العاشر (الأدبيّ)", subjects: ["اللغة العربيّة", "التاريخ", "الجغرافيا", "الفلسفة والعلوم الإنسانيّة", "اللغة الإنكليزيّة", "اللغة الفرنسيّة", "التربية الدينيّة", "المعلوماتيّة"] },
      { id: "g11s", name: "الحادي عشر (العلميّ)",  subjects: ["اللغة العربيّة", "الرياضيّات", "الفيزياء", "الكيمياء", "علم الأحياء", "اللغة الإنكليزيّة", "اللغة الفرنسيّة", "التربية الدينيّة", "المعلوماتيّة"] },
      { id: "g11l", name: "الحادي عشر (الأدبيّ)",  subjects: ["اللغة العربيّة", "التاريخ", "الجغرافيا", "الفلسفة والعلوم الإنسانيّة", "اللغة الإنكليزيّة", "اللغة الفرنسيّة", "التربية الدينيّة", "المعلوماتيّة"] },
      { id: "g12s", name: "البكالوريا (العلميّ)",  subjects: ["اللغة العربيّة", "الرياضيّات", "الفيزياء", "الكيمياء", "علم الأحياء", "اللغة الإنكليزيّة", "اللغة الفرنسيّة", "التربية الدينيّة"] },
      { id: "g12l", name: "البكالوريا (الأدبيّ)",  subjects: ["اللغة العربيّة", "التاريخ", "الجغرافيا", "الفلسفة والعلوم الإنسانيّة", "اللغة الإنكليزيّة", "اللغة الفرنسيّة", "التربية الدينيّة"] }
    ];
    const schoolGrades = (Array.isArray(curriculumFromDash) && curriculumFromDash.length) ? curriculumFromDash : fallbackSchool;

    const uniYears = [];
    const catStages = (window.PLATFORM_CATALOG && Array.isArray(window.PLATFORM_CATALOG.stages)) ? window.PLATFORM_CATALOG.stages : [];
    const uniStage = catStages.find((s) => Array.isArray(s.years) && s.years.length);
    if (uniStage) {
      uniStage.years.forEach((y) => {
        const items = [];
        (y.semesters || []).forEach((sem) => {
          (sem.courses || []).forEach((c) => {
            if (Array.isArray(c.branches) && c.branches.length) {
              c.branches.forEach((br) => {
                items.push({ id: br.id, title: `${y.title} (${sem.title}) — ${c.title}: ${br.title}` });
              });
            } else {
              items.push({ id: c.id, title: `${y.title} (${sem.title}) — ${c.title}` });
            }
          });
        });
        uniYears.push({ id: y.id, title: y.title, items });
      });
    }
    uniYears.push({
      id: "uni-unified-lang",
      title: "اللغة الأجنبيّة الموحّدة — جامعة دمشق",
      items: [
        { id: "uni-unified-en", title: "اللغة الأجنبيّة الموحّدة — اللغة الإنكليزيّة" },
        { id: "uni-unified-fr", title: "اللغة الأجنبيّة الموحّدة — اللغة الفرنسيّة" }
      ]
    });

    return { irabItems, schoolGrades, uniYears };
  }

  function mountMainSubjectsPicker(containerEl, initialRaw, curriculumFromDash) {
    const groups = getMainPlatformSubjectGroups(curriculumFromDash);
    const selectedMap = new Map();
    parseSelectedSubjects(initialRaw).forEach((it) => selectedMap.set(it.id, it.title));
    let showAllSelectedChips = false;

    function getGradeItems(g, semFilter) {
      const sems = semFilter === "both" ? ["f1", "f2"] : [semFilter === "f2" ? "f2" : "f1"];
      const out = [];
      sems.forEach((sem) => {
        const semTxt = sem === "f1" ? "ف1" : "ف2";
        (g.subjects || []).forEach((subj, idx) => {
          out.push({
            id: `${g.id}-${sem}-s${idx + 1}`,
            title: `${g.name} (${semTxt}) — ${subj}`
          });
        });
      });
      return out;
    }

    function getAllSchoolItems() {
      const out = [];
      groups.schoolGrades.forEach((g) => out.push(...getGradeItems(g, "both")));
      return out;
    }

    function getAllUniItems() {
      const out = [];
      groups.uniYears.forEach((y) => out.push(...(y.items || [])));
      return out;
    }

    function getAllPlatformItems() {
      return [...getAllSchoolItems(), ...getAllUniItems(), ...groups.irabItems];
    }

    function countSelectedIn(items) {
      let c = 0;
      for (const it of items) if (selectedMap.has(it.id)) c++;
      return c;
    }

    containerEl.innerHTML = `
      <div style="border:1px solid #DFD0BD;border-radius:10px;padding:10px;background:#FFFDF9;">
        <div style="background:#FBF7F0;border:1px dashed #DFC38A;border-radius:8px;padding:7px;margin-bottom:9px;display:flex;gap:5px;flex-wrap:wrap;align-items:center;">
          <span style="font-size:0.76rem;font-weight:800;color:#4A1220;margin-left:4px;">⚡ تحديد سريع:</span>
          <button type="button" class="ha-staff-btn-sm ok" data-sp-all-platform>🌟 كلّ موادّ المنصّة</button>
          <button type="button" class="ha-staff-btn-sm ok" data-sp-all-school>🏫 كلّ المراحل المدرسيّة</button>
          <button type="button" class="ha-staff-btn-sm ok" data-sp-all-uni>🏛️ كلّ السنوات الجامعيّة</button>
          <button type="button" class="ha-staff-btn-sm ok" data-sp-all-irab>📘 كلّ النحو</button>
          <button type="button" class="ha-staff-btn-sm del" data-sp-clear-all>🗑️ إفراغ الكلّ</button>
        </div>

        <div style="display:flex;gap:5px;flex-wrap:wrap;margin-bottom:8px;">
          <button type="button" class="ha-staff-btn-sm ok" data-sp-tab="school">🏫 المراحل المدرسيّة</button>
          <button type="button" class="ha-staff-btn-sm" data-sp-tab="uni">🏛️ المرحلة الجامعيّة</button>
          <button type="button" class="ha-staff-btn-sm" data-sp-tab="irab">📘 النحو والإعراب</button>
        </div>

        <div data-sp-pane="school">
          <div style="font-size:0.78rem;font-weight:700;color:#4A1220;margin-bottom:4px;">✅ حدّد صفًّا أو عدّة صفوف معًا (ف1 + ف2 معًا):</div>
          <div class="ha-chip-wrap" data-sp-grade-multi style="margin-bottom:8px;max-height:125px;"></div>
          <div style="font-size:0.78rem;font-weight:700;color:#5F474C;margin-bottom:4px;">أو خصّص موادّ صفّ وفصل محدّد بدقّة:</div>
          <div style="display:grid;grid-template-columns:1fr auto;gap:6px;margin-bottom:6px;">
            <select class="ha-select" data-sp-grade>
              ${groups.schoolGrades.map((g) => `<option value="${escapeHtml(g.id)}">${escapeHtml(g.name)}</option>`).join("")}
            </select>
            <select class="ha-select" data-sp-sem style="width:auto;">
              <option value="both">ف1 + ف2</option>
              <option value="f1">ف1 فقط</option>
              <option value="f2">ف2 فقط</option>
            </select>
          </div>
          <div style="margin-bottom:6px;display:flex;gap:6px;flex-wrap:wrap;">
            <button type="button" class="ha-staff-btn-sm ok" data-sp-add-all-grade>+ تحديد كلّ موادّ الظاهر</button>
            <button type="button" class="ha-staff-btn-sm del" data-sp-rem-all-grade>− إلغاء موادّ الظاهر</button>
          </div>
          <div class="ha-chip-wrap" data-sp-school-chips></div>
        </div>

        <div data-sp-pane="uni" style="display:none;">
          <div style="font-size:0.78rem;font-weight:700;color:#4A1220;margin-bottom:4px;">✅ حدّد سنةً أو أكثر معًا (أو الأربع سنوات كاملةً):</div>
          <div class="ha-chip-wrap" data-sp-uni-multi style="margin-bottom:8px;"></div>
          <div style="font-size:0.78rem;font-weight:700;color:#5F474C;margin-bottom:4px;">أو استعرض وخصّص مقرّرات سنة محدّدة:</div>
          <div style="display:flex;gap:6px;margin-bottom:6px;flex-wrap:wrap;">
            <select class="ha-select" data-sp-uni-year style="flex:1;">
              ${groups.uniYears.map((y) => `<option value="${escapeHtml(y.id)}">${escapeHtml(y.title)}</option>`).join("")}
            </select>
            <button type="button" class="ha-staff-btn-sm ok" data-sp-add-all-uni>+ تحديد مقرّرات هذه السنة</button>
            <button type="button" class="ha-staff-btn-sm del" data-sp-rem-all-uni>− إلغاء هذه السنة</button>
          </div>
          <div class="ha-chip-wrap" data-sp-uni-chips></div>
        </div>

        <div data-sp-pane="irab" style="display:none;">
          <div style="margin-bottom:6px;display:flex;gap:6px;flex-wrap:wrap;">
            <button type="button" class="ha-staff-btn-sm ok" data-sp-add-irab-pane>+ تحديد كلّ مستويات النحو</button>
            <button type="button" class="ha-staff-btn-sm del" data-sp-rem-irab-pane>− إلغاء مستويات النحو</button>
          </div>
          <div class="ha-chip-wrap" data-sp-irab-chips></div>
        </div>

        <div style="display:flex;gap:6px;margin-top:8px;">
          <input type="text" class="ha-gate-input" data-sp-custom-inp placeholder="➕ أو أضف اسم مادّة إضافيّة غير موجودة..." />
          <button type="button" class="ha-staff-btn-sm ok" data-sp-custom-btn style="white-space:nowrap;">إضافة</button>
        </div>

        <div style="margin-top:10px;padding-top:8px;border-top:1px dashed #DFD0BD;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:5px;">
            <span style="font-size:0.8rem;font-weight:800;color:#6B1D2F;">
              الموادّ المحدّدة (ستُنشأ فارغةً ليضع الأستاذ/المؤسّسة ملفّاته فيها) — العدد: <span data-sp-count>0</span>
            </span>
          </div>
          <div class="ha-chip-wrap" data-sp-selected-list style="background:#FBF7F0;"></div>
        </div>
      </div>
    `;

    const gradeMultiEl = containerEl.querySelector("[data-sp-grade-multi]");
    const uniMultiEl = containerEl.querySelector("[data-sp-uni-multi]");
    const gradeSel = containerEl.querySelector("[data-sp-grade]");
    const semSel = containerEl.querySelector("[data-sp-sem]");
    const schoolChipsEl = containerEl.querySelector("[data-sp-school-chips]");
    const uniSel = containerEl.querySelector("[data-sp-uni-year]");
    const uniChipsEl = containerEl.querySelector("[data-sp-uni-chips]");
    const irabChipsEl = containerEl.querySelector("[data-sp-irab-chips]");
    const selListEl = containerEl.querySelector("[data-sp-selected-list]");
    const cntEl = containerEl.querySelector("[data-sp-count]");

    function renderSelectedBar() {
      cntEl.textContent = String(selectedMap.size);
      if (!selectedMap.size) {
        selListEl.innerHTML = `<span style="font-size:0.78rem;color:#5F474C;">لم تُحدَّد أيّ مادّة بعد.</span>`;
        return;
      }
      const entries = Array.from(selectedMap.entries());
      const limit = showAllSelectedChips ? entries.length : 45;
      const visible = entries.slice(0, limit);
      selListEl.innerHTML = visible.map(([id, title]) => `
        <span class="ha-chip" style="background:#E7F5ED;border-color:#89C8A6;color:#165E3B;">
          <span>📘 ${escapeHtml(title)}</span>
          <button type="button" data-sp-rm="${escapeHtml(id)}" style="border:none;background:transparent;color:#8E1F32;font-weight:800;cursor:pointer;padding:0 3px;">✕</button>
        </span>
      `).join("") + (entries.length > limit
        ? `<button type="button" class="ha-staff-btn-sm" data-sp-show-all style="margin-top:4px;">عرض بقيّة الموادّ (${entries.length - limit}+)</button>`
        : "");
      selListEl.querySelectorAll("[data-sp-rm]").forEach((btn) => {
        btn.addEventListener("click", () => {
          selectedMap.delete(btn.getAttribute("data-sp-rm"));
          syncAllPanes();
        });
      });
      const showAllBtn = selListEl.querySelector("[data-sp-show-all]");
      if (showAllBtn) {
        showAllBtn.addEventListener("click", () => {
          showAllSelectedChips = true;
          renderSelectedBar();
        });
      }
    }

    function renderMultiGradeBar() {
      gradeMultiEl.innerHTML = groups.schoolGrades.map((g) => {
        const items = getGradeItems(g, "both");
        const selCnt = countSelectedIn(items);
        const allIn = items.length > 0 && selCnt === items.length;
        const partial = selCnt > 0 && selCnt < items.length;
        return `
          <label class="ha-chip" style="${allIn ? "background:#E7F5ED;border-color:#165E3B;color:#165E3B;" : (partial ? "background:#FFF3CD;border-color:#B8862D;" : "")}">
            <input type="checkbox" data-sp-mgrade="${escapeHtml(g.id)}" ${allIn ? "checked" : ""} />
            <span>${escapeHtml(g.name)}${selCnt > 0 ? ` (${selCnt}/${items.length})` : ""}</span>
          </label>
        `;
      }).join("");
      gradeMultiEl.querySelectorAll("input[data-sp-mgrade]").forEach((cb) => {
        cb.addEventListener("change", () => {
          const gid = cb.getAttribute("data-sp-mgrade");
          const g = groups.schoolGrades.find((x) => x.id === gid);
          if (!g) return;
          const items = getGradeItems(g, "both");
          if (cb.checked) items.forEach((it) => selectedMap.set(it.id, it.title));
          else items.forEach((it) => selectedMap.delete(it.id));
          gradeSel.value = gid;
          syncAllPanes();
        });
      });
    }

    function renderMultiUniBar() {
      uniMultiEl.innerHTML = groups.uniYears.map((y) => {
        const items = y.items || [];
        const selCnt = countSelectedIn(items);
        const allIn = items.length > 0 && selCnt === items.length;
        const partial = selCnt > 0 && selCnt < items.length;
        return `
          <label class="ha-chip" style="${allIn ? "background:#E7F5ED;border-color:#165E3B;color:#165E3B;" : (partial ? "background:#FFF3CD;border-color:#B8862D;" : "")}">
            <input type="checkbox" data-sp-muni="${escapeHtml(y.id)}" ${allIn ? "checked" : ""} />
            <span>${escapeHtml(y.title)}${selCnt > 0 ? ` (${selCnt}/${items.length})` : ""}</span>
          </label>
        `;
      }).join("");
      uniMultiEl.querySelectorAll("input[data-sp-muni]").forEach((cb) => {
        cb.addEventListener("change", () => {
          const yid = cb.getAttribute("data-sp-muni");
          const y = groups.uniYears.find((x) => x.id === yid);
          if (!y) return;
          const items = y.items || [];
          if (cb.checked) items.forEach((it) => selectedMap.set(it.id, it.title));
          else items.forEach((it) => selectedMap.delete(it.id));
          uniSel.value = yid;
          syncAllPanes();
        });
      });
    }

    function drawChipItems(targetEl, items) {
      targetEl.innerHTML = items.map((it) => `
        <label class="ha-chip">
          <input type="checkbox" data-sp-item-id="${escapeHtml(it.id)}" data-sp-item-title="${escapeHtml(it.title)}" ${selectedMap.has(it.id) ? "checked" : ""} />
          <span>${escapeHtml(it.title)}</span>
        </label>
      `).join("");
      targetEl.querySelectorAll("input[data-sp-item-id]").forEach((cb) => {
        cb.addEventListener("change", () => {
          const id = cb.getAttribute("data-sp-item-id");
          const title = cb.getAttribute("data-sp-item-title");
          if (cb.checked) selectedMap.set(id, title);
          else selectedMap.delete(id);
          renderMultiGradeBar();
          renderMultiUniBar();
          renderSelectedBar();
        });
      });
    }

    function getCurrentSchoolItems() {
      const g = groups.schoolGrades.find((x) => x.id === gradeSel.value) || groups.schoolGrades[0];
      return getGradeItems(g, semSel.value);
    }

    function getCurrentUniItems() {
      const y = groups.uniYears.find((x) => x.id === uniSel.value) || groups.uniYears[0];
      return (y && y.items) || [];
    }

    function syncAllPanes() {
      renderMultiGradeBar();
      renderMultiUniBar();
      drawChipItems(schoolChipsEl, getCurrentSchoolItems());
      drawChipItems(uniChipsEl, getCurrentUniItems());
      drawChipItems(irabChipsEl, groups.irabItems);
      renderSelectedBar();
    }

    // أزرار التحديد السريع الشامل
    containerEl.querySelector("[data-sp-all-platform]").addEventListener("click", () => {
      getAllPlatformItems().forEach((it) => selectedMap.set(it.id, it.title));
      syncAllPanes();
    });
    containerEl.querySelector("[data-sp-all-school]").addEventListener("click", () => {
      getAllSchoolItems().forEach((it) => selectedMap.set(it.id, it.title));
      syncAllPanes();
    });
    containerEl.querySelector("[data-sp-all-uni]").addEventListener("click", () => {
      getAllUniItems().forEach((it) => selectedMap.set(it.id, it.title));
      syncAllPanes();
    });
    containerEl.querySelector("[data-sp-all-irab]").addEventListener("click", () => {
      groups.irabItems.forEach((it) => selectedMap.set(it.id, it.title));
      syncAllPanes();
    });
    containerEl.querySelector("[data-sp-clear-all]").addEventListener("click", () => {
      if (selectedMap.size > 0 && !confirm("إلغاء تحديد جميع الموادّ؟")) return;
      selectedMap.clear();
      showAllSelectedChips = false;
      syncAllPanes();
    });

    containerEl.querySelectorAll("[data-sp-tab]").forEach((tb) => {
      tb.addEventListener("click", () => {
        const t = tb.getAttribute("data-sp-tab");
        containerEl.querySelectorAll("[data-sp-tab]").forEach((b) => b.classList.toggle("ok", b === tb));
        containerEl.querySelectorAll("[data-sp-pane]").forEach((p) => {
          p.style.display = p.getAttribute("data-sp-pane") === t ? "block" : "none";
        });
      });
    });

    gradeSel.addEventListener("change", () => drawChipItems(schoolChipsEl, getCurrentSchoolItems()));
    semSel.addEventListener("change", () => drawChipItems(schoolChipsEl, getCurrentSchoolItems()));
    uniSel.addEventListener("change", () => drawChipItems(uniChipsEl, getCurrentUniItems()));

    containerEl.querySelector("[data-sp-add-all-grade]").addEventListener("click", () => {
      getCurrentSchoolItems().forEach((it) => selectedMap.set(it.id, it.title));
      syncAllPanes();
    });
    containerEl.querySelector("[data-sp-rem-all-grade]").addEventListener("click", () => {
      getCurrentSchoolItems().forEach((it) => selectedMap.delete(it.id));
      syncAllPanes();
    });
    containerEl.querySelector("[data-sp-add-all-uni]").addEventListener("click", () => {
      getCurrentUniItems().forEach((it) => selectedMap.set(it.id, it.title));
      syncAllPanes();
    });
    containerEl.querySelector("[data-sp-rem-all-uni]").addEventListener("click", () => {
      getCurrentUniItems().forEach((it) => selectedMap.delete(it.id));
      syncAllPanes();
    });
    containerEl.querySelector("[data-sp-add-irab-pane]").addEventListener("click", () => {
      groups.irabItems.forEach((it) => selectedMap.set(it.id, it.title));
      syncAllPanes();
    });
    containerEl.querySelector("[data-sp-rem-irab-pane]").addEventListener("click", () => {
      groups.irabItems.forEach((it) => selectedMap.delete(it.id));
      syncAllPanes();
    });
    containerEl.querySelector("[data-sp-custom-btn]").addEventListener("click", () => {
      const inp = containerEl.querySelector("[data-sp-custom-inp]");
      const title = inp.value.trim();
      if (!title) return;
      const id = "sub-" + Math.random().toString(36).slice(2, 7);
      selectedMap.set(id, title);
      inp.value = "";
      renderSelectedBar();
    });

    syncAllPanes();

    return {
      getJson() {
        const arr = Array.from(selectedMap.entries()).map(([id, title]) => ({ id, title }));
        return arr.length ? JSON.stringify(arr) : "";
      }
    };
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

  function compressAvatarDataUrl(file) {
    return new Promise((resolve) => {
      if (!file) { resolve(""); return; }
      const fallbackRead = () => {
        const rd = new FileReader();
        rd.onload = () => resolve(String(rd.result || ""));
        rd.onerror = () => resolve("");
        rd.readAsDataURL(file);
      };
      if (!String(file.type || "").startsWith("image/") || file.type === "image/gif") {
        fallbackRead();
        return;
      }
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        try {
          const maxDim = 320;
          let w = img.naturalWidth || img.width;
          let h = img.naturalHeight || img.height;
          if (w > maxDim || h > maxDim) {
            if (w >= h) { h = Math.round((h * maxDim) / w); w = maxDim; }
            else { w = Math.round((w * maxDim) / h); h = maxDim; }
          }
          const canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, w, h);
          let dataUrl = "";
          try { dataUrl = canvas.toDataURL("image/webp", 0.85); } catch (_) {}
          if (!dataUrl || !dataUrl.startsWith("data:image/")) {
            dataUrl = canvas.toDataURL("image/jpeg", 0.85);
          }
          URL.revokeObjectURL(url);
          resolve(dataUrl);
        } catch (_) {
          URL.revokeObjectURL(url);
          fallbackRead();
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        fallbackRead();
      };
      img.src = url;
    });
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
    #haDiagModal, #haStaffModal {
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
    #haDiagModal.hidden, #haStaffModal.hidden { display: none; }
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
    #haAttachModal {
      position: fixed; inset: 0; z-index: 10002; background: rgba(42, 25, 29, 0.72);
      display: flex; align-items: center; justify-content: center; padding: 12px; direction: rtl;
      font-family: "Tajawal", Tahoma, Arial, sans-serif;
    }
    #haAttachModal.hidden { display: none; }
    .ha-rec-panel {
      background: #241317; color: #FFFDF9; border: 2px solid #B8862D; border-radius: 14px;
      padding: 16px; text-align: center; margin-bottom: 12px;
    }
    .ha-rec-timer {
      font-size: 2rem; font-weight: 800; letter-spacing: 2px; color: #F3D99B; margin: 6px 0; direction: ltr;
      display: flex; align-items: center; justify-content: center; gap: 10px;
    }
    .ha-rec-dot {
      width: 14px; height: 14px; border-radius: 50%; background: #CE1126; display: inline-block;
      opacity: 0.25; transition: opacity 0.2s;
    }
    .ha-rec-dot.live { opacity: 1; animation: haRecPulse 1s infinite; }
    @keyframes haRecPulse { 0%, 100% { transform: scale(1); opacity: 1; } 50% { transform: scale(1.35); opacity: 0.45; } }
    .ha-rec-meter-wrap {
      width: 100%; height: 10px; background: rgba(255,255,255,0.14); border-radius: 999px;
      overflow: hidden; margin: 10px 0 12px;
    }
    .ha-rec-meter-fill {
      height: 100%; width: 4%; background: linear-gradient(90deg, #16A34A, #FACC15, #EF4444);
      transition: width 0.08s linear;
    }
    .ha-rec-actions { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; }
    .ha-rec-btn {
      padding: 9px 15px; border-radius: 10px; border: 1.5px solid #F3D99B; font-family: inherit;
      font-size: 0.88rem; font-weight: 800; cursor: pointer;
    }
    .ha-rec-btn.start { background: #CE1126; color: #fff; border-color: #ff9aa5; }
    .ha-rec-btn.pause { background: #B8862D; color: #141418; }
    .ha-rec-btn.stop { background: #FFFDF9; color: #4A1220; }
    .ha-rec-btn:disabled { opacity: 0.45; cursor: not-allowed; }
    .ha-up-prog-wrap {
      width: 100%; height: 12px; background: #EDE2D3; border-radius: 999px; overflow: hidden;
      border: 1px solid #DFD0BD; margin: 8px 0; display: none;
    }
    .ha-up-prog-fill {
      height: 100%; width: 0%; background: linear-gradient(90deg, #B8862D, #6B1D2F);
      transition: width 0.2s ease;
    }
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
    .ha-limit-banner {
      background: #FFFBF4;
      border: 1.5px solid #DFC38A;
      border-right: 4px solid #6B1D2F;
      border-radius: 10px;
      padding: 9px 11px;
      margin-bottom: 10px;
      font-size: 0.82rem;
      color: #4A1220;
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      justify-content: space-between;
      align-items: center;
    }
    .ha-preset-nums {
      display: flex;
      flex-wrap: wrap;
      gap: 5px;
      margin-top: 5px;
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

  const staffModal = document.createElement("div");
  staffModal.id = "haStaffModal";
  staffModal.className = "hidden";
  staffModal.innerHTML = `
    <div class="ha-diag-box">
      <div class="ha-diag-head">
        <h3 id="haStaffTitle">⚙️ لوحة التحكّم</h3>
        <button type="button" class="ha-diag-close" id="haStaffCloseBtn">إغلاق ✕</button>
      </div>
      <div class="ha-diag-tabs" id="haStaffTabs"></div>
      <div id="haStaffBody"></div>
    </div>
  `;

  let staffDashData = null;
  let staffCurrentTab = "codes";

  function openStaffModal() {
    if (!staffModal.parentNode) document.body.appendChild(staffModal);
    staffModal.classList.remove("hidden");
    document.body.style.overflow = "hidden";
    loadStaffDashboard();
  }

  function closeStaffModal() {
    staffModal.classList.add("hidden");
    document.body.style.overflow = "";
  }

  async function loadStaffDashboard() {
    if (typeof window.haClearPricingCache === "function") window.haClearPricingCache();
    const bodyEl = document.getElementById("haStaffBody");
    const tabsEl = document.getElementById("haStaffTabs");
    if (bodyEl) bodyEl.innerHTML = `<div style="text-align:center;padding:18px;color:#5F474C;">جارٍ تحميل لوحة التحكّم...</div>`;
    try {
      const res = await fetch(`${WORKER_BASE}/api/staff/dashboard?t=${Date.now()}`);
      const data = await res.json().catch(() => null);
      if (!res.ok || !data || !data.ok) {
        if (bodyEl) bodyEl.innerHTML = `<div class="ha-gate-msg">${escapeHtml((data && data.error) || "تعذّر تحميل لوحة التحكّم.")}</div>`;
        return;
      }
      staffDashData = data;
      const roleLabel = data.role === "super_admin" ? "المدير العامّ" : (data.role === "teacher" ? "الأستاذ المستضاف" : "المشرف");
      document.getElementById("haStaffTitle").textContent = `⚙️ لوحة التحكّم (${roleLabel})`;

      const tabs = [
        { id: "codes", label: "🔑 الأكواد" },
        { id: "courses", label: "📘 المقرّرات" },
        { id: "notifs", label: "📢 الإشعارات" }
      ];
      if (data.role === "super_admin" || (data.tenantId && data.tenantId !== "main")) {
        tabs.push({ id: "subreqs", label: `💳 طلبات الطلّاب (${(data.subRequests || []).filter((r) => r.status === "pending").length})` });
      }
      if (data.tenantId && data.tenantId !== "main") {
        tabs.push({ id: "profile", label: "🎨 هويّة منصّتي" });
      }
      if (data.role === "super_admin") {
        tabs.push({ id: "apps", label: `📋 طلبات الأساتذة (${(data.teacherApps || []).length})` });
        tabs.push({ id: "tenants", label: `🏫 المنصّات (${(data.tenants || []).length})` });
        tabs.push({ id: "plans", label: "💼 باقات الأساتذة" });
        tabs.push({ id: "theme", label: "🎨 ألوان المنصّة والتطبيقات" });
        tabs.push({ id: "free", label: "🎁 المجّانيّ والدينيّ" });
      }

      if (!tabs.some((t) => t.id === staffCurrentTab)) staffCurrentTab = "codes";
      tabsEl.innerHTML = tabs.map((t) =>
        `<button type="button" class="ha-diag-tab ${t.id === staffCurrentTab ? "active" : ""}" data-stab="${t.id}">${t.label}</button>`
      ).join("");

      renderStaffTab();
    } catch (_) {
      if (bodyEl) bodyEl.innerHTML = `<div class="ha-gate-msg">تعذّر الاتصال بالخادم.</div>`;
    }
  }

  function parseCourseFileTextStaff(rawText, fileName) {
    const trimmed = String(rawText || "").replace(/^\uFEFF/, "").trim();
    if (!trimmed) throw new Error("الملفّ فارغ.");
    const fallbackId = String(fileName || "").replace(/\.(js|json)$/i, "").trim();
    if (trimmed.charAt(0) === "{") {
      const obj = JSON.parse(trimmed);
      return { courseId: obj.id || fallbackId, obj };
    }
    const mockWin = { PLATFORM_COURSES: {} };
    const fn = new Function("window", "self", "globalThis", trimmed + "\nreturn window.PLATFORM_COURSES;");
    const map = fn(mockWin, mockWin, mockWin) || {};
    const keys = Object.keys(map);
    if (!keys.length) throw new Error("لم يُعثر على بيانات المقرّر داخل الملف.");
    const cid = keys[0];
    return { courseId: map[cid].id || cid || fallbackId, obj: map[cid] };
  }

  function buildAllKnownCourseList(d) {
    const map = new Map();
    const isSuper = d.role === "super_admin";

    if (isSuper) {
      KNOWN_COURSE_CATALOG.forEach((x) => map.set(x.id, x.label));
    }

    (d.courses || []).forEach((c) => {
      map.set(c.course_id, `${c.title || c.course_id} (${c.course_id})`);
    });

    (d.customSubjects || []).forEach((cs) => {
      if (!isSuper && cs.tenant_id && cs.tenant_id !== (d.tenantId || "main")) return;
      if (!map.has(cs.id)) map.set(cs.id, `${cs.title} (${cs.id})`);
    });

    // للمنصّة المستضافة: إظهار قوالب الموادّ المختارة الخاصّة بها فقط إن وُجدت
    if (!isSuper && d.tenantId && d.tenantId !== "main" && d.tenant && d.tenant.selected_subjects) {
      parseSelectedSubjects(d.tenant.selected_subjects).forEach((item) => {
        const sid = item.id;
        const scopedId = sid.startsWith(d.tenantId + "-") ? sid : `${d.tenantId}-${sid}`;
        if (!map.has(scopedId) && !map.has(sid)) {
          map.set(scopedId, `${item.title} (${scopedId})`);
        }
      });
    }

    return Array.from(map.entries()).map(([id, label]) => ({ id, label }));
  }

  function renderStaffTab() {
    const bodyEl = document.getElementById("haStaffBody");
    if (!bodyEl || !staffDashData) return;
    const d = staffDashData;
    const allKnown = buildAllKnownCourseList(d);

    if (staffCurrentTab === "codes") {
      const roleSelect = d.role === "super_admin"
        ? `<div class="ha-field"><label>الدور</label><select id="stfRole" class="ha-select"><option value="student">طالب</option><option value="supervisor">مشرف / أستاذ منضمّ</option><option value="teacher">أستاذ مستضاف</option></select></div>`
        : "";
      const aiAllow = d.tenant ? d.tenant.allow_ai === 1 : true;
      const allLabelText = (d.tenantId && d.tenantId !== "main") ? "كلّ مقرّرات منصّتي (all)" : "كلّ المقرّرات (all)";
      const chipsHtml = `<label class="ha-chip"><input type="checkbox" id="stfAllCoursesCb" checked /><span>${allLabelText}</span></label>` +
        (allKnown.length
          ? allKnown.map((item) => `<label class="ha-chip"><input type="checkbox" class="stf-cid-cb" value="${escapeHtml(item.id)}" disabled /><span>${escapeHtml(item.label)}</span></label>`).join("")
          : `<span class="ha-empty-courses-hint" style="font-size:0.78rem;color:#5F474C;padding:4px 6px;">لا توجد مقرّرات مرفوعة في منصّتك بعد؛ ارفع مقرّراتك من تبويب «المقرّرات» أو أضف مادّة أدناه.</span>`);

      const codesHtml = (d.codes || []).map((c) => `
        <div class="ha-staff-card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
            <strong>${escapeHtml(c.student_name)}</strong>
            <code style="background:#F7EBEE;padding:2px 7px;border-radius:6px;color:#4A1220;">${escapeHtml(c.code)}</code>
          </div>
          <div style="font-size:0.78rem;color:#5F474C;margin:4px 0;">
            الدور: ${escapeHtml(c.role || "student")} • النطاق: ${escapeHtml(c.allowed_courses)} • الذكاء اليوم: ${Number(c.ai_today || 0)} / ${c.daily_ai_limit} • الانتهاء: ${c.expires_at ? escapeHtml(c.expires_at.slice(0, 10)) : "مفتوح"}
          </div>
          <div>
            <button type="button" class="ha-staff-btn-sm" data-stf-copy="${escapeHtml(c.code)}">نسخ الكود</button>
            <button type="button" class="ha-staff-btn-sm ${c.active ? "del" : "ok"}" data-stf-toggle="${escapeHtml(c.code)}" data-next="${c.active ? "0" : "1"}">${c.active ? "إيقاف" : "تفعيل"}</button>
            <button type="button" class="ha-staff-btn-sm del" data-stf-del-code="${escapeHtml(c.code)}">🗑️ حذف</button>
          </div>
        </div>
      `).join("") || `<div style="text-align:center;color:#5F474C;">لا توجد أكواد بعد.</div>`;

      const tMaxSt = (d.tenant && Number(d.tenant.max_students || 0)) || 0;
      const tCurSt = (d.tenant && d.tenant.student_count != null) ? Number(d.tenant.student_count) : (d.codes || []).filter((x) => (x.role || "student") === "student").length;
      const tAiAllow = !!(d.tenant && d.tenant.allow_ai === 1);
      const tAiMonthly = (d.tenant && Number(d.tenant.ai_monthly_quota || 0)) || 0;
      const tAiUsed = (d.tenant && Number(d.tenant.ai_used_current_month ?? d.tenant.ai_used_month ?? 0)) || 0;
      const tAiRem = Math.max(0, tAiMonthly - tAiUsed);
      const limitReached = d.role !== "super_admin" && tMaxSt > 0 && tCurSt >= tMaxSt;
      const tenantQuotaBanner = (d.tenant && d.role !== "super_admin") ? `
        <div class="ha-limit-banner">
          <span>👥 <strong>الطلّاب:</strong> ${tCurSt} / ${tMaxSt > 0 ? tMaxSt : "بلا حدّ"}${limitReached ? " <strong style='color:#8E1F32;'>(اكتمل الحدّ الأقصى)</strong>" : ""}</span>
          <span>🤖 <strong>رصيد الذكاء الشهريّ:</strong> ${tAiAllow ? `المتبقّي ${tAiRem} من ${tAiMonthly} سؤال` : "غير مشمول في الباقة"}</span>
        </div>` : "";
      bodyEl.innerHTML = `
        ${tenantQuotaBanner}
        <div class="ha-staff-card">
          <div style="font-weight:800;color:#6B1D2F;margin-bottom:8px;">+ توليد كود جديد</div>
          <div class="ha-field"><label>الاسم</label><input id="stfName" class="ha-gate-input" placeholder="مثال: حسَّان محمود الحموي" /></div>
          ${roleSelect}
          <div class="ha-field">
            <label>الموادّ والمقرّرات المسموحة (اختر من القائمة أو أضف مادّة غير موجودة):</label>
            <div class="ha-chip-wrap" id="stfCoursesChipBox">${chipsHtml}</div>
            <div style="display:flex;gap:6px;margin-top:6px;">
              <input id="stfCustomCourseName" class="ha-gate-input" placeholder="➕ إضافة مادّة غير موجودة (اكتب اسمها بالعربيّة أو الإنجليزيّة)..." />
              <button type="button" class="ha-staff-btn-sm ok" id="stfAddCustomSubBtn" style="white-space:nowrap;">إضافة</button>
            </div>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <div class="ha-field"><label>الأيّام (0=مفتوح)</label><input id="stfDays" type="number" class="ha-gate-input" value="30" min="0" /></div>
            <div class="ha-field"><label>الأجهزة (0=بلا حدّ)</label><input id="stfDev" type="number" class="ha-gate-input" value="2" min="0" /></div>
          </div>
          ${aiAllow ? `<div class="ha-field"><label>أسئلة الذكاء يوميًّا (0=بدون${d.tenant && d.role !== "super_admin" ? ` • الحدّ الأقصى حسب باقتك: ${tAiMonthly} سؤالًا` : ""})</label><input id="stfAi" type="number" class="ha-gate-input" value="0" min="0" ${d.tenant && d.role !== "super_admin" ? `max="${tAiMonthly}"` : ""} /></div>` : ""}
          <button type="button" class="ha-gate-btn" id="stfCreateCodeBtn">إنشاء الكود</button>
          <div id="stfCodeMsg" class="ha-gate-msg"></div>
        </div>
        <div style="font-weight:800;color:#4A1220;margin:8px 0;">الأكواد الحاليّة (${tCurSt}${tMaxSt > 0 ? ` / ${tMaxSt} طالبًا` : ""})</div>
        ${codesHtml}
      `;

      const allCb = document.getElementById("stfAllCoursesCb");
      const syncCbs = () => {
        bodyEl.querySelectorAll(".stf-cid-cb").forEach((cb) => {
          cb.disabled = allCb.checked;
          if (allCb.checked) cb.checked = false;
        });
      };
      allCb.addEventListener("change", syncCbs);

      document.getElementById("stfAddCustomSubBtn").addEventListener("click", async () => {
        const inp = document.getElementById("stfCustomCourseName");
        const title = inp.value.trim();
        if (!title) return;
        const r = await fetch(`${WORKER_BASE}/api/staff/subject/custom`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ title })
        });
        const out = await r.json().catch(() => null);
        if (out && out.ok) {
          allCb.checked = false;
          syncCbs();
          const box = document.getElementById("stfCoursesChipBox");
          const emptyHint = box.querySelector(".ha-empty-courses-hint");
          if (emptyHint) emptyHint.remove();
          const lbl = document.createElement("label");
          lbl.className = "ha-chip";
          lbl.innerHTML = `<input type="checkbox" class="stf-cid-cb" value="${escapeHtml(out.id)}" checked /><span>${escapeHtml(out.title)} (${escapeHtml(out.id)})</span>`;
          box.appendChild(lbl);
          inp.value = "";
        }
      });

      document.getElementById("stfCreateCodeBtn").addEventListener("click", async () => {
        const msg = document.getElementById("stfCodeMsg");
        const name = document.getElementById("stfName").value.trim();
        if (!name) { msg.textContent = "أدخل الاسم أوّلًا."; return; }
        if (limitReached) {
          msg.className = "ha-gate-msg";
          msg.textContent = `بلغت المنصّة الحدّ الأقصى لعدد الطلّاب (${tMaxSt} طالبًا) حسب باقتها.`;
          return;
        }
        const reqAiVal = document.getElementById("stfAi") ? Math.max(0, Math.floor(Number(document.getElementById("stfAi").value || 0))) : 0;
        if (d.role !== "super_admin" && d.tenant && reqAiVal > tAiMonthly) {
          msg.className = "ha-gate-msg";
          msg.textContent = `لا يمكن منح الطالب (${reqAiVal}) سؤالًا لأنّه يتجاوز رصيد المنصّة (${tAiMonthly} سؤالًا حسب باقتك).`;
          return;
        }
        let allowedCourses = "all";
        if (!allCb.checked) {
          const picked = Array.from(bodyEl.querySelectorAll(".stf-cid-cb:checked")).map((c) => c.value);
          allowedCourses = picked.length ? picked.join(",") : "none";
        }
        msg.className = "ha-gate-msg info"; msg.textContent = "جارٍ الإنشاء...";
        const res = await fetch(`${WORKER_BASE}/api/staff/code/create`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            studentName: name,
            role: document.getElementById("stfRole") ? document.getElementById("stfRole").value : "student",
            allowedCourses,
            days: Number(document.getElementById("stfDays").value || 0),
            maxDevices: Number(document.getElementById("stfDev").value || 2),
            dailyAiLimit: document.getElementById("stfAi") ? Number(document.getElementById("stfAi").value || 0) : 0
          })
        });
        const out = await res.json().catch(() => null);
        if (out && out.ok) {
          msg.className = "ha-gate-msg ok";
          msg.textContent = `تمّ الإنشاء بنجاح: ${out.code}`;
          try { await navigator.clipboard.writeText(out.code); } catch (_) {}
          loadStaffDashboard();
        } else {
          msg.className = "ha-gate-msg";
          msg.textContent = (out && out.error) || "فشل الإنشاء.";
        }
      });

      bodyEl.querySelectorAll("[data-stf-copy]").forEach((b) => {
        b.addEventListener("click", async () => {
          const c = b.getAttribute("data-stf-copy");
          try { await navigator.clipboard.writeText(c); alert("تمّ نسخ الكود: " + c); } catch (_) { prompt("انسخ الكود:", c); }
        });
      });
      bodyEl.querySelectorAll("[data-stf-toggle]").forEach((b) => {
        b.addEventListener("click", async () => {
          await fetch(`${WORKER_BASE}/api/staff/code/toggle`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ code: b.getAttribute("data-stf-toggle"), active: b.getAttribute("data-next") === "1" })
          });
          loadStaffDashboard();
        });
      });
      bodyEl.querySelectorAll("[data-stf-del-code]").forEach((b) => {
        b.addEventListener("click", async () => {
          const c = b.getAttribute("data-stf-del-code");
          if (!confirm(`هل أنت متأكّد من حذف الكود (${c}) نهائيًّا؟`)) return;
          const r = await fetch(`${WORKER_BASE}/api/staff/code/delete`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ code: c })
          });
          const out = await r.json().catch(() => null);
          if (out && out.ok) loadStaffDashboard();
          else alert((out && out.error) || "تعذّر حذف الكود.");
        });
      });
      return;
    }

    if (staffCurrentTab === "courses") {
      let parsedPayload = "";
      const courseOptsHtml = `<option value="">— اختر معرّف المقرّر (عربي / إنجليزي) —</option>` +
        allKnown.map((x) => `<option value="${escapeHtml(x.id)}">${escapeHtml(x.label)}</option>`).join("") +
        `<option value="__custom__">➕ تصميم مادّة غير موجودة (توليد معرّف تلقائيّ)</option>`;

      const listHtml = (d.courses || []).map((c) => `
        <div class="ha-staff-card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
            <strong>${escapeHtml(c.title)}</strong>
            <div>
              <button type="button" class="ha-staff-btn-sm ok" data-stf-att-course="${escapeHtml(c.course_id)}" data-stf-att-title="${escapeHtml(c.title)}">📎 مرفقات وصوتيّات</button>
              <button type="button" class="ha-staff-btn-sm" data-stf-edit-course="${escapeHtml(c.course_id)}">✏️ تعديل الدروس</button>
              <button type="button" class="ha-staff-btn-sm del" data-stf-del-course="${escapeHtml(c.course_id)}">حذف</button>
            </div>
          </div>
          <div style="font-size:0.78rem;color:#5F474C;">المعرّف: ${escapeHtml(c.course_id)} • السعر: ${c.price} ل.س • الإتاحة: ${escapeHtml(c.access_mode)}</div>
        </div>
      `).join("") || `<div style="text-align:center;color:#5F474C;">لا توجد مقرّرات مرفوعة بعد.</div>`;

      bodyEl.innerHTML = `
        <div class="ha-staff-card">
          <div style="font-weight:800;color:#6B1D2F;margin-bottom:8px;">+ إضافة / تعديل مقرّر أو رفع ملفّ (.js / .json)</div>
          <div class="ha-field">
            <label>اختيار المقرّر ومعرّفه (عربي / إنجليزي)</label>
            <select id="stfCourseIdSelect" class="ha-select">${courseOptsHtml}</select>
          </div>
          <div class="ha-field"><label>اسم المقرّر بالعربيّة</label><input id="stfCourseTitle" class="ha-gate-input" placeholder="مثال: الفيزياء — الوحدة الأولى" /></div>
          <div class="ha-field" id="stfCustomIdWrap" style="display:none;">
            <label>معرّف المقرّر الإنجليزيّ (يُولّد تلقائيًّا أو عدّله)</label>
            <input id="stfCourseId" class="ha-gate-input" dir="ltr" placeholder="physics-u1" />
          </div>
          <div class="ha-field"><label>رفع ملفّ المقرّر (.js أو .json) — أو أضف درسًا مباشرًا أدناه</label><input id="stfCourseFile" type="file" accept=".js,.json" class="ha-gate-input" /></div>
          <div class="ha-field">
            <label>أو محرّر الدروس المباشر (أضف عنوان درس ومحتواه مباشرةً)</label>
            <input id="stfQuickLessonTitle" class="ha-gate-input" placeholder="عنوان الدرس (مثال: الدرس الأوّل — مقدّمة)" style="margin-bottom:6px;" />
            <textarea id="stfQuickLessonBody" class="ha-textarea" placeholder="اكتب نصّ الدرس هنا (أو اتركه فارغًا إذا رفعت ملفّ .js/.json أعلاه)..."></textarea>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <div class="ha-field"><label>السعر (ل.س)</label><input id="stfCoursePrice" type="number" class="ha-gate-input" value="0" min="0" /></div>
            <div class="ha-field"><label>الإتاحة</label><select id="stfCourseMode" class="ha-select"><option value="paid">باشتراك</option><option value="free_activated">مجانيّ للمشتركين</option><option value="free_all">مجانيّ للجميع</option></select></div>
          </div>
          <button type="button" class="ha-gate-btn" id="stfSaveCourseBtn">حفظ المقرّر / الدرس</button>
          <div id="stfCourseMsg" class="ha-gate-msg"></div>
        </div>
        <div style="font-weight:800;color:#4A1220;margin:8px 0;">المقرّرات (${(d.courses || []).length})</div>
        ${listHtml}
      `;

      const cidSel = document.getElementById("stfCourseIdSelect");
      const cidWrap = document.getElementById("stfCustomIdWrap");
      const cidInp = document.getElementById("stfCourseId");
      cidSel.addEventListener("change", () => {
        if (cidSel.value === "__custom__") {
          cidWrap.style.display = "block";
          cidInp.value = "sub-" + Math.random().toString(36).slice(2, 7);
        } else if (cidSel.value) {
          cidWrap.style.display = "none";
          cidInp.value = cidSel.value;
          const optTxt = cidSel.options[cidSel.selectedIndex].textContent;
          if (!document.getElementById("stfCourseTitle").value) {
            document.getElementById("stfCourseTitle").value = optTxt.replace(/\s*\([^)]+\)$/, "").trim();
          }
        }
      });

      document.getElementById("stfCourseFile").addEventListener("change", (e) => {
        const f = e.target.files && e.target.files[0];
        if (!f) return;
        const rd = new FileReader();
        rd.onload = () => {
          try {
            const res = parseCourseFileTextStaff(rd.result, f.name);
            parsedPayload = JSON.stringify(res.obj);
            cidInp.value = res.courseId;
            if (Array.from(cidSel.options).some((o) => o.value === res.courseId)) {
              cidSel.value = res.courseId;
              cidWrap.style.display = "none";
            } else {
              cidSel.value = "__custom__";
              cidWrap.style.display = "block";
            }
            if (res.obj.title) document.getElementById("stfCourseTitle").value = res.obj.title;
            const m = document.getElementById("stfCourseMsg");
            m.className = "ha-gate-msg ok"; m.textContent = "تمّت قراءة الملفّ بنجاح، اضغط حفظ المقرّر.";
          } catch (err) {
            const m = document.getElementById("stfCourseMsg");
            m.className = "ha-gate-msg"; m.textContent = err.message || "خطأ في الملفّ.";
          }
        };
        rd.readAsText(f, "UTF-8");
      });

      document.getElementById("stfSaveCourseBtn").addEventListener("click", async () => {
        const msg = document.getElementById("stfCourseMsg");
        const cid = cidInp.value.trim() || (cidSel.value && cidSel.value !== "__custom__" ? cidSel.value : "");
        const cTitle = document.getElementById("stfCourseTitle").value.trim() || cid;
        const qTitle = document.getElementById("stfQuickLessonTitle").value.trim();
        const qBody = document.getElementById("stfQuickLessonBody").value.trim();

        if (!cid) { msg.textContent = "اختر المقرّر أو أنشئ مادّة جديدة أوّلًا."; return; }
        let finalPayload = parsedPayload;
        if (!finalPayload) {
          if (!qTitle && !qBody) { msg.textContent = "ارفع ملفّ مقرّر أو اكتب درسًا في محرّر الدروس أوّلًا."; return; }
          let existingObj = { id: cid, title: cTitle, shortTitle: cTitle, lessons: [] };
          try {
            const gRes = await fetch(`${WORKER_BASE}/api/staff/course/get?id=${encodeURIComponent(cid)}`);
            const gData = await gRes.json().catch(() => null);
            if (gData && gData.ok && gData.payload) {
              const pObj = JSON.parse(gData.payload);
              if (pObj && typeof pObj === "object") existingObj = pObj;
            }
          } catch (_) {}
          if (!Array.isArray(existingObj.lessons)) existingObj.lessons = [];
          existingObj.title = cTitle;
          existingObj.lessons.push({
            id: "lesson-" + Date.now(),
            title: qTitle || ("درس " + (existingObj.lessons.length + 1)),
            content: qBody
          });
          finalPayload = JSON.stringify(existingObj);
        }

        msg.className = "ha-gate-msg info"; msg.textContent = "جارٍ الحفظ...";
        const res = await fetch(`${WORKER_BASE}/api/staff/course/save`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            courseId: cid,
            payload: finalPayload,
            title: cTitle,
            price: Number(document.getElementById("stfCoursePrice").value || 0),
            accessMode: document.getElementById("stfCourseMode").value
          })
        });
        const out = await res.json().catch(() => null);
        if (out && out.ok) {
          msg.className = "ha-gate-msg ok"; msg.textContent = "تمّ حفظ المقرّر / الدرس بنجاح!";
          loadStaffDashboard();
        } else {
          msg.className = "ha-gate-msg"; msg.textContent = (out && out.error) || "فشل الحفظ.";
        }
      });

      bodyEl.querySelectorAll("[data-stf-att-course]").forEach((b) => {
        b.addEventListener("click", () => {
          openAttachmentsUploader(b.getAttribute("data-stf-att-course"), b.getAttribute("data-stf-att-title"));
        });
      });

      bodyEl.querySelectorAll("[data-stf-edit-course]").forEach((b) => {
        b.addEventListener("click", async () => {
          const cid = b.getAttribute("data-stf-edit-course");
          cidInp.value = cid;
          if (Array.from(cidSel.options).some((o) => o.value === cid)) {
            cidSel.value = cid;
            cidWrap.style.display = "none";
          } else {
            cidSel.value = "__custom__";
            cidWrap.style.display = "block";
          }
          const found = (d.courses || []).find((x) => x.course_id === cid);
          if (found) document.getElementById("stfCourseTitle").value = found.title || cid;
          document.getElementById("stfQuickLessonTitle").focus();
          const m = document.getElementById("stfCourseMsg");
          m.className = "ha-gate-msg info";
          m.textContent = "جاهز لإضافة درس جديد أو استبدال ملفّ المقرّر (" + cid + ").";
        });
      });

      bodyEl.querySelectorAll("[data-stf-del-course]").forEach((b) => {
        b.addEventListener("click", async () => {
          const cid = b.getAttribute("data-stf-del-course");
          if (!confirm("حذف المقرّر (" + cid + ") نهائيًّا؟")) return;
          await fetch(`${WORKER_BASE}/api/staff/course/delete`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ courseId: cid })
          });
          loadStaffDashboard();
        });
      });
      return;
    }

    if (staffCurrentTab === "notifs") {
      const nList = (d.notifications || []).map((n) => `
        <div class="ha-staff-card">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <strong>📢 ${escapeHtml(n.title)}</strong>
            <button type="button" class="ha-staff-btn-sm del" data-del-notif="${n.id}">حذف</button>
          </div>
          <div style="font-size:0.82rem;color:#5F474C;margin-top:4px;">${escapeHtml(n.body)}</div>
          <small style="color:#888;">الجمهور: ${escapeHtml(n.tenant_id)} • ${escapeHtml(String(n.created_at || "").slice(0, 10))}</small>
        </div>
      `).join("") || `<div style="text-align:center;color:#5F474C;">لا توجد إشعارات مرسلة بعد.</div>`;

      const targetSelect = d.role === "super_admin"
        ? `<div class="ha-field"><label>الجمهور المستهدف</label><select id="stfNotifTarget" class="ha-select"><option value="all">🌍 جميع مثبّتي التطبيق بالكامل</option><option value="main">🏫 طلّاب المنصّة الأساسيّة فقط</option>${(d.tenants || []).map((t) => `<option value="${escapeHtml(t.tenant_id)}">طلّاب: ${escapeHtml(t.platform_title)}</option>`).join("")}</select></div>`
        : "";

      bodyEl.innerHTML = `
        <div class="ha-staff-card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:8px;">
            <span style="font-weight:800;color:#6B1D2F;">📢 إرسال إشعار فوريّ لكلّ مثبّتي التطبيق</span>
            <span class="ha-free-tag">📱 ${Number(d.pushSubscribersCount || 0)} جهاز مشترك</span>
          </div>
          ${targetSelect}
          <div class="ha-field"><label>عنوان الإشعار</label><input id="stfNotifTitle" class="ha-gate-input" placeholder="مثال: انضمام أستاذ جديد / إضافة دروس جديدة" /></div>
          <div class="ha-field"><label>نصّ الإشعار</label><textarea id="stfNotifBody" class="ha-textarea" placeholder="اكتب تفاصيل الإعلان هنا..."></textarea></div>
          <div class="ha-field"><label>رابط مرفق (اختياريّ)</label><input id="stfNotifLink" class="ha-gate-input" dir="ltr" placeholder="https://..." /></div>
          <button type="button" class="ha-gate-btn" id="stfSendNotifBtn">إرسال الإشعار الآن</button>
          <div id="stfNotifMsg" class="ha-gate-msg"></div>
        </div>
        <div style="font-weight:800;color:#4A1220;margin:8px 0;">الإشعارات المرسلة (${(d.notifications || []).length})</div>
        ${nList}
      `;

      document.getElementById("stfSendNotifBtn").addEventListener("click", async () => {
        const msg = document.getElementById("stfNotifMsg");
        const title = document.getElementById("stfNotifTitle").value.trim();
        const body = document.getElementById("stfNotifBody").value.trim();
        if (!title || !body) { msg.textContent = "أدخل العنوان والنصّ أوّلًا."; return; }
        const res = await fetch(`${WORKER_BASE}/api/staff/notifications/send`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            tenantId: document.getElementById("stfNotifTarget") ? document.getElementById("stfNotifTarget").value : d.tenantId,
            title, body,
            link: document.getElementById("stfNotifLink").value.trim()
          })
        });
        const out = await res.json().catch(() => null);
        msg.className = "ha-gate-msg " + (out && out.ok ? "ok" : "");
        if (out && out.ok) {
          const ps = out.pushStats || { total: 0, sent: 0 };
          msg.textContent = `✅ تمّ نشر الإشعار وإرساله فوريًّا إلى ${ps.sent} جهازًا (من أصل ${ps.total} مشترك)!`;
          loadStaffDashboard();
        } else {
          msg.textContent = (out && out.error) || "فشل الإرسال.";
        }
      });

      bodyEl.querySelectorAll("[data-del-notif]").forEach((b) => {
        b.addEventListener("click", async () => {
          await fetch(`${WORKER_BASE}/api/staff/notifications/delete`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id: Number(b.getAttribute("data-del-notif")) })
          });
          loadStaffDashboard();
        });
      });
      return;
    }

    if (staffCurrentTab === "profile" && d.tenant) {
      const t = d.tenant;
      let uploadedAvatar = t.avatar_url || "";
      let uploadedShamcash = t.shamcash_image || "";
      bodyEl.innerHTML = `
        <div class="ha-staff-card">
          <div style="font-weight:800;color:#6B1D2F;margin-bottom:8px;">🎨 تخصيص هويّة منصّتك وألوانها</div>
          <div class="ha-field"><label>اسم المنصّة</label><input id="stfProfTitle" class="ha-gate-input" value="${escapeHtml(t.platform_title || "")}" /></div>
          <div class="ha-field">
            <label><input type="checkbox" id="stfProfShowAv" ${t.show_avatar !== 0 ? "checked" : ""} /> إظهار الصورة الشخصيّة في المنصّة (أزل التحديد للعمل بدون صورة)</label>
          </div>
          <div class="ha-field"><label>صورة الأستاذ أو شعار المؤسّسة (رابط URL أو رفع مباشر من جهازك)</label>
            <div style="display:flex;align-items:center;gap:10px;margin-bottom:6px;">
              <img id="stfProfAvatarPrev" src="${escapeHtml(t.avatar_url || "")}" alt="" style="width:60px;height:60px;border-radius:50%;object-fit:cover;border:2px solid #B8862D;${t.avatar_url ? "display:block;" : "display:none;"}" />
              <input id="stfProfAvatar" class="ha-gate-input" dir="ltr" value="${escapeHtml(t.avatar_url || "")}" placeholder="https://... أو ارفع صورة أدناه" />
            </div>
            <input id="stfProfAvatarFile" type="file" accept="image/*" class="ha-gate-input" />
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <div class="ha-field"><label>اللون الرئيس للمنصّة</label><input id="stfProfPColor" type="color" class="ha-gate-input" style="height:42px;padding:3px;" value="${escapeHtml(t.primary_color || "#6B1D2F")}" /></div>
            <div class="ha-field"><label>اللون الثانويّ (الإطارات والأزرار)</label><input id="stfProfSColor" type="color" class="ha-gate-input" style="height:42px;padding:3px;" value="${escapeHtml(t.secondary_color || "#B8862D")}" /></div>
          </div>
          <div class="ha-field"><label>رقم الواتساب المباشر لطلّابك</label><input id="stfProfWa" class="ha-gate-input" dir="ltr" value="${escapeHtml(t.whatsapp || "")}" placeholder="+9639..." /></div>
          <div class="ha-field"><label>ملاحظة شام كاش / الدفع</label><input id="stfProfNote" class="ha-gate-input" value="${escapeHtml(t.shamcash_note || "")}" /></div>
          <div class="ha-field">
            <label>صورة كود شام كاش الخاصّة بمنصّتك (تظهر لطلّابك عند الاشتراك)</label>
            <input id="stfProfShamFile" type="file" accept="image/*" class="ha-gate-input" />
            ${t.shamcash_image ? `<img src="${escapeHtml(t.shamcash_image)}" style="max-width:130px;border-radius:8px;margin-top:6px;border:1px solid #DFD0BD;" />` : ""}
          </div>
          <div class="ha-field">
            <label>قوالب الموادّ الفارغة المعروضة في منصّتك المستقلّة (يمكنك إضافة أو إزالة أيّ مادّة):</label>
            <div id="stfProfSubjectsMount"></div>
          </div>
          <div class="ha-field">
            <label>رابط منصّتك المخصّص لطلّابك (يفتح واجهتك وموادّك حصرًا)</label>
            <div style="display:flex;gap:6px;">
              <input class="ha-gate-input" dir="ltr" readonly value="${escapeHtml(window.location.origin + "/?tenant=" + t.tenant_id)}" />
              <button type="button" class="ha-staff-btn-sm ok" id="stfCopyMyLinkBtn" style="white-space:nowrap;">نسخ الرابط</button>
            </div>
          </div>
          <div style="margin:8px 0;display:flex;flex-wrap:wrap;gap:6px;">
            ${THEME_PRESETS.map((pr) => `<button type="button" class="ha-staff-btn-sm" data-prof-preset-p="${pr.p}" data-prof-preset-s="${pr.s}" style="border-right:5px solid ${pr.p};">${escapeHtml(pr.name)}</button>`).join("")}
          </div>
          <button type="button" class="ha-gate-btn" id="stfSaveProfBtn">حفظ الهويّة والألوان وشام كاش</button>
          <div id="stfProfMsg" class="ha-gate-msg"></div>
        </div>
      `;
      const profSubsPicker = mountMainSubjectsPicker(document.getElementById("stfProfSubjectsMount"), t.selected_subjects || "", d.curriculum);
      document.getElementById("stfProfAvatarFile").addEventListener("change", async (e) => {
        const f = e.target.files && e.target.files[0];
        if (!f) return;
        const dataUrl = await compressAvatarDataUrl(f);
        if (!dataUrl) return;
        uploadedAvatar = dataUrl;
        document.getElementById("stfProfAvatar").value = uploadedAvatar;
        document.getElementById("stfProfShowAv").checked = true;
        const prev = document.getElementById("stfProfAvatarPrev");
        if (prev) { prev.src = uploadedAvatar; prev.style.display = "block"; }
      });
      const shamF = document.getElementById("stfProfShamFile");
      if (shamF) shamF.addEventListener("change", (e) => {
        const f = e.target.files && e.target.files[0];
        if (!f) return;
        const rd = new FileReader();
        rd.onload = () => { uploadedShamcash = rd.result; };
        rd.readAsDataURL(f);
      });
      const copyLnk = document.getElementById("stfCopyMyLinkBtn");
      if (copyLnk) copyLnk.addEventListener("click", async () => {
        const lnk = window.location.origin + "/?tenant=" + t.tenant_id;
        try { await navigator.clipboard.writeText(lnk); alert("تمّ نسخ رابط منصّتك: " + lnk); } catch (_) { prompt("انسخ رابط منصّتك:", lnk); }
      });
      bodyEl.querySelectorAll("[data-prof-preset-p]").forEach((pb) => {
        pb.addEventListener("click", () => {
          document.getElementById("stfProfPColor").value = pb.getAttribute("data-prof-preset-p");
          document.getElementById("stfProfSColor").value = pb.getAttribute("data-prof-preset-s");
          applyTenantThemeColors(pb.getAttribute("data-prof-preset-p"), pb.getAttribute("data-prof-preset-s"));
        });
      });
      document.getElementById("stfSaveProfBtn").addEventListener("click", async () => {
        const msg = document.getElementById("stfProfMsg");
        msg.className = "ha-gate-msg info"; msg.textContent = "جارٍ الحفظ...";
        const res = await fetch(`${WORKER_BASE}/api/staff/tenant/profile`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            platformTitle: document.getElementById("stfProfTitle").value.trim(),
            avatarUrl: document.getElementById("stfProfAvatar").value.trim() || uploadedAvatar,
            showAvatar: document.getElementById("stfProfShowAv").checked,
            primaryColor: document.getElementById("stfProfPColor").value,
            secondaryColor: document.getElementById("stfProfSColor").value,
            whatsapp: document.getElementById("stfProfWa").value.trim(),
            shamcashNote: document.getElementById("stfProfNote").value.trim(),
            shamcashImage: uploadedShamcash,
            selectedSubjects: profSubsPicker.getJson()
          })
        });
        const out = await res.json().catch(() => null);
        if (out && out.ok) {
          const updatedTenant = {
            tenantId: t.tenant_id,
            teacherName: t.teacher_name,
            platformTitle: document.getElementById("stfProfTitle").value.trim() || t.platform_title,
            avatarUrl: document.getElementById("stfProfAvatar").value.trim() || uploadedAvatar,
            showAvatar: document.getElementById("stfProfShowAv").checked,
            primaryColor: document.getElementById("stfProfPColor").value,
            secondaryColor: document.getElementById("stfProfSColor").value,
            whatsapp: document.getElementById("stfProfWa").value.trim(),
            shamcashNote: document.getElementById("stfProfNote").value.trim(),
            shamcashImage: uploadedShamcash,
            selectedSubjects: profSubsPicker.getJson(),
            allowDiag: t.allow_diag === 1,
            allowAi: t.allow_ai === 1
          };
          if (activeSession && activeSession.tenant && activeSession.tenant.tenantId === t.tenant_id) {
            activeSession.tenant = Object.assign(activeSession.tenant, updatedTenant);
          }
          if (activeGateTenantInfo && activeGateTenantInfo.tenantId === t.tenant_id) {
            activeGateTenantInfo = Object.assign(activeGateTenantInfo, updatedTenant);
          }
          applyTenantBranding(updatedTenant);
        }
        msg.className = "ha-gate-msg " + (out && out.ok ? "ok" : "");
        msg.textContent = (out && out.ok) ? "تمّ حفظ هويّة منصّتك وألوانها وصورتها! ستظهر فورًا لطلّابك." : ((out && out.error) || "فشل الحفظ.");
      });
      return;
    }

    function openEditTeacherPlanModal(opts) {
      const old = document.getElementById("haEditPlanModal");
      if (old) old.remove();
      const plans = d.teacherPlans || [];
      const m = document.createElement("div");
      m.id = "haEditPlanModal";
      m.style.cssText = "position:fixed;inset:0;z-index:10085;background:rgba(24,14,17,0.72);display:flex;align-items:center;justify-content:center;padding:12px;direction:rtl;font-family:'Tajawal',Tahoma,Arial,sans-serif;";
      const planOptions = `<option value="">— اختر باقة جاهزة لتعبئة الحقول تلقائيًّا (أو عدّل يدويًّا أدناه) —</option>` +
        plans.map((p) => `<option value="${escapeHtml(p.id)}" ${opts.selectedPlanId === p.id ? "selected" : ""}>${escapeHtml(p.title)} (${p.is_free ? "مجّانيّة" : `${fmtNum(p.price_syp)} ل.س / ${fmtNum(p.price_usd)} $`} • ${p.duration_days || 30} يومًا)</option>`).join("");

      m.innerHTML = `
        <div class="ha-diag-box" style="max-width:520px;">
          <div class="ha-diag-head">
            <h3>💼 تعديل باقة: ${escapeHtml(opts.teacherName || "")}</h3>
            <button type="button" class="ha-diag-close" id="haEpClose">إغلاق ✕</button>
          </div>
          <div class="ha-field">
            <label for="haEpPreset">اختيار من باقات الأساتذة الجاهزة</label>
            <select id="haEpPreset" class="ha-select">${planOptions}</select>
          </div>
          <div class="ha-field">
            <label for="haEpName">اسم الباقة</label>
            <input id="haEpName" class="ha-gate-input" value="${escapeHtml(opts.planName || "")}" placeholder="مثال: باقة VIP / تفاعليّة / أساسيّة" />
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <div class="ha-field">
              <label for="haEpPrice">السعر</label>
              <input id="haEpPrice" type="number" min="0" step="0.5" class="ha-gate-input" value="${Number(opts.totalPrice || 0)}" />
            </div>
            <div class="ha-field">
              <label for="haEpCur">العملة</label>
              <select id="haEpCur" class="ha-select">
                <option value="ل.س" ${(opts.currency || "ل.س") === "ل.س" ? "selected" : ""}>ل.س</option>
                <option value="$" ${opts.currency === "$" ? "selected" : ""}>$</option>
              </select>
            </div>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:14px;margin:8px 0 10px;font-size:0.86rem;">
            <label style="cursor:pointer;"><input type="checkbox" id="haEpDiag" ${opts.allowDiag ? "checked" : ""} /> 🧠 تفعيل المختبر التشخيصيّ</label>
            <label style="cursor:pointer;"><input type="checkbox" id="haEpAi" ${opts.allowAi ? "checked" : ""} /> 🤖 تفعيل المساعد الذكيّ</label>
          </div>
          <div class="ha-field">
            <label for="haEpQuota">رصيد أسئلة الذكاء الشهريّ للمنصّة</label>
            <input id="haEpQuota" type="number" min="0" class="ha-gate-input" value="${Number(opts.aiMonthlyQuota || 0)}" />
          </div>
          <div class="ha-field">
            <label for="haEpMaxStudents">الحدّ الأقصى لعدد الطلّاب (اختر من 10 فأكثر أو 0 = بلا حدّ)</label>
            <input id="haEpMaxStudents" type="number" min="0" class="ha-gate-input" value="${Number(opts.maxStudents || 0)}" />
            <div class="ha-preset-nums">
              ${[10, 25, 50, 100, 250, 500, 0].map((n) => `<button type="button" class="ha-staff-btn-sm" data-ep-st="${n}">${n === 0 ? "مفتوح (0)" : `${n} طالب`}</button>`).join("")}
            </div>
          </div>
          <div class="ha-staff-card" style="background:#FFFBF4;margin-bottom:10px;">
            <label style="font-size:0.84rem;font-weight:700;cursor:pointer;">
              <input type="checkbox" id="haEpUpdExp" /> تحديث تاريخ انتهاء الاستضافة (من اليوم)
            </label>
            <div id="haEpDaysWrap" style="display:none;margin-top:8px;">
              <label for="haEpDays" style="font-size:0.8rem;">المدّة الجديدة بالأيّام (0 = مفتوح بلا انتهاء):</label>
              <input id="haEpDays" type="number" min="0" class="ha-gate-input" value="30" />
            </div>
          </div>
          <button type="button" class="ha-gate-btn" id="haEpSaveBtn">💾 حفظ وتطبيق الباقة الجديدة</button>
          <div id="haEpMsg" class="ha-gate-msg"></div>
        </div>
      `;

      m.addEventListener("click", (e) => {
        if (e.target === m || e.target.id === "haEpClose") m.remove();
      });
      document.body.appendChild(m);

      const presetSel = document.getElementById("haEpPreset");
      m.querySelectorAll("[data-ep-st]").forEach((sb) => {
        sb.addEventListener("click", () => { document.getElementById("haEpMaxStudents").value = sb.getAttribute("data-ep-st"); });
      });
      const updExpCb = document.getElementById("haEpUpdExp");
      const daysWrap = document.getElementById("haEpDaysWrap");
      updExpCb.addEventListener("change", () => {
        daysWrap.style.display = updExpCb.checked ? "block" : "none";
      });

      presetSel.addEventListener("change", () => {
        const picked = plans.find((x) => x.id === presetSel.value);
        if (!picked) return;
        const cur = document.getElementById("haEpCur").value;
        document.getElementById("haEpName").value = picked.title || "";
        document.getElementById("haEpPrice").value = picked.is_free ? 0 : (cur === "$" ? Number(picked.price_usd || 0) : Number(picked.price_syp || 0));
        document.getElementById("haEpDiag").checked = picked.allow_diag === 1;
        document.getElementById("haEpAi").checked = picked.allow_ai === 1;
        document.getElementById("haEpQuota").value = picked.allow_ai === 1 ? Number(picked.ai_monthly_quota || 1000) : 0;
        document.getElementById("haEpDays").value = Number(picked.duration_days || 30);
        document.getElementById("haEpMaxStudents").value = Number(picked.max_students || 0);
      });

      document.getElementById("haEpSaveBtn").addEventListener("click", async function () {
        const btn = this;
        const msg = document.getElementById("haEpMsg");
        const planName = document.getElementById("haEpName").value.trim();
        if (!planName) { msg.textContent = "يرجى كتابة اسم الباقة."; return; }
        btn.disabled = true;
        msg.className = "ha-gate-msg info";
        msg.textContent = "جارٍ حفظ التعديلات...";
        try {
          const r = await fetch(`${WORKER_BASE}/api/staff/teacher/update-plan`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              appId: opts.appId || 0,
              tenantId: opts.tenantId || "",
              planId: presetSel.value || "",
              planName,
              totalPrice: Number(document.getElementById("haEpPrice").value || 0),
              currency: document.getElementById("haEpCur").value,
              allowDiag: document.getElementById("haEpDiag").checked,
              allowAi: document.getElementById("haEpAi").checked,
              aiMonthlyQuota: Number(document.getElementById("haEpQuota").value || 0),
              maxStudents: Number(document.getElementById("haEpMaxStudents").value || 0),
              updateExpiry: updExpCb.checked,
              days: Number(document.getElementById("haEpDays").value || 0)
            })
          });
          const out = await r.json().catch(() => null);
          if (out && out.ok) {
            m.remove();
            loadStaffDashboard();
          } else {
            msg.className = "ha-gate-msg";
            msg.textContent = (out && out.error) || "فشل حفظ الباقة.";
          }
        } catch (_) {
          msg.className = "ha-gate-msg";
          msg.textContent = "تعذّر الاتصال بالخادم.";
        } finally {
          btn.disabled = false;
        }
      });
    }

    if (staffCurrentTab === "apps" && d.role === "super_admin") {
      bodyEl.innerHTML = (d.teacherApps || []).map((a) => `
        <div class="ha-staff-card">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;">
            <strong>${escapeHtml(a.full_name)}</strong>
            <div>
              <span class="ha-soon-tag">${a.app_type === "join" ? "🤝 منضمّ للأساسيّة" : "🏫 أستاذ مستضاف"}</span>
              <span class="${a.status === "approved" ? "ha-free-tag" : (a.status === "rejected" ? "ha-price-tag" : "ha-soon-tag")}">${escapeHtml(a.status)}</span>
            </div>
          </div>
          <div style="font-size:0.8rem;color:#5F474C;margin:4px 0;">
            التخصّص: <strong>${escapeHtml(a.specialty)}</strong> • الهاتف: <span dir="ltr">${escapeHtml(a.phone)}</span> • البريد: <span dir="ltr">${escapeHtml(a.email || "—")}</span>
            ${a.plan_text ? `<br>الباقة: ${escapeHtml(a.plan_text)} (${fmtNum(a.total_price || 0)} ${escapeHtml(a.currency || "ل.س")})` : ""}
            ${a.payment_ref ? `<br>رقم إشعار الدفع: ${escapeHtml(a.payment_ref)}` : ""}
            ${a.cv_text ? `<br>السيرة: ${escapeHtml(a.cv_text)}` : ""}
            ${a.generated_code ? `<br>الكود المولّد: <strong>${escapeHtml(a.generated_code)}</strong>` : ""}
          </div>
          <div style="margin-top:6px;">
            ${a.cv_pdf_base64 ? `<a href="${escapeHtml(a.cv_pdf_base64)}" download="${escapeHtml(a.cv_pdf_name || "cv.pdf")}" class="ha-staff-btn-sm" style="text-decoration:none;">📄 تحميل السيرة PDF</a>` : ""}
            ${a.payment_proof_base64 ? `<button type="button" class="ha-staff-btn-sm" data-view-proof="${a.id}">🧾 معاينة الوصل</button>` : ""}
            ${a.status === "pending" ? `<button type="button" class="ha-staff-btn-sm ok" data-app-act="approve" data-app-id="${a.id}" data-app-type="${escapeHtml(a.app_type || "hosted")}">اعتماد وتفعيل</button><button type="button" class="ha-staff-btn-sm" data-app-act="reject" data-app-id="${a.id}">رفض</button>` : ""}
            ${a.app_type !== "join" ? `<button type="button" class="ha-staff-btn-sm ok" data-app-edit-plan="${a.id}">💼 تعديل الباقة</button>` : ""}
            <button type="button" class="ha-staff-btn-sm del" data-app-act="delete" data-app-id="${a.id}">حذف</button>
          </div>
        </div>
      `).join("") || `<div style="text-align:center;color:#5F474C;">لا توجد طلبات أساتذة حاليًّا.</div>`;

      bodyEl.querySelectorAll("[data-app-edit-plan]").forEach((b) => {
        b.addEventListener("click", () => {
          const id = Number(b.getAttribute("data-app-edit-plan"));
          const appItem = (d.teacherApps || []).find((x) => x.id === id);
          if (!appItem) return;
          let linkedTenant = null;
          if (appItem.generated_code) {
            const cRow = (d.codes || []).find((c) => c.code === appItem.generated_code);
            if (cRow && cRow.tenant_id && cRow.tenant_id !== "main") {
              linkedTenant = (d.tenants || []).find((t) => t.tenant_id === cRow.tenant_id) || null;
            }
          }
          openEditTeacherPlanModal({
            appId: appItem.id,
            tenantId: linkedTenant ? linkedTenant.tenant_id : "",
            teacherName: appItem.full_name,
            selectedPlanId: appItem.selected_plan_id || "",
            planName: (linkedTenant && linkedTenant.plan_name) || appItem.plan_text || "باقة أساسيّة",
            totalPrice: Number(appItem.total_price || 0),
            currency: appItem.currency || "ل.س",
            allowDiag: linkedTenant ? linkedTenant.allow_diag === 1 : false,
            allowAi: linkedTenant ? linkedTenant.allow_ai === 1 : false,
            aiMonthlyQuota: linkedTenant ? Number(linkedTenant.ai_monthly_quota || 0) : 0,
            maxStudents: linkedTenant ? Number(linkedTenant.max_students || 0) : 0
          });
        });
      });

      bodyEl.querySelectorAll("[data-view-proof]").forEach((b) => {
        b.addEventListener("click", () => {
          const id = Number(b.getAttribute("data-view-proof"));
          const item = (d.teacherApps || []).find((x) => x.id === id);
          if (item && item.payment_proof_base64) {
            const win = window.open("");
            if (win) win.document.write(`<img src="${item.payment_proof_base64}" style="max-width:100%;" />`);
          }
        });
      });

      bodyEl.querySelectorAll("[data-app-act]").forEach((b) => {
        b.addEventListener("click", async () => {
          const act = b.getAttribute("data-app-act");
          const id = Number(b.getAttribute("data-app-id"));
          const appType = b.getAttribute("data-app-type") || "hosted";
          const payload = { id, action: act };
          if (act === "approve") {
            if (appType === "join") {
              payload.allowedCourses = prompt("حدّد المقرّرات المسموحة للأستاذ المنضمّ (all للكلّ، أو معرّفات مفصولة بفاصلة):", "all") || "all";
              payload.days = Number(prompt("مدّة الصلاحيّة بالأيّام (0 = مفتوح):", "0") || 0);
            } else {
              const appObj = (d.teacherApps || []).find((x) => x.id === id);
              const matchedP = appObj && appObj.selected_plan_id ? (d.teacherPlans || []).find((p) => p.id === appObj.selected_plan_id) : null;
              payload.days = Number(prompt("مدّة الاستضافة بالأيّام (0 = مفتوح/مجّانيّ):", String((matchedP && matchedP.duration_days) || 30)) || 30);
              payload.maxStudents = Math.max(0, Math.floor(Number(prompt("الحدّ الأقصى لعدد الطلّاب لهذه المنصّة (10 فأكثر، أو 0 = بلا حدّ):", String((matchedP && matchedP.max_students) || 10)) || 0)));
              payload.allowDiag = confirm("هل تشمل الباقة المختبر التشخيصيّ؟");
              payload.allowAi = confirm("هل تشمل الباقة المساعد الذكيّ؟");
              if (payload.allowAi) {
                payload.aiMonthlyQuota = Math.max(0, Math.floor(Number(prompt("رصيد أسئلة الذكاء الشهريّ لهذه المنصّة:", String((matchedP && matchedP.ai_monthly_quota) || 50)) || 0)));
              } else {
                payload.aiMonthlyQuota = 0;
              }
            }
            payload.sendWelcomeNotif = confirm("هل تريد إرسال إشعار ترحيبيّ للطلّاب تلقائيًّا بانضمام هذا الأستاذ؟");
          } else if (!confirm("تأكيد الإجراء؟")) return;

          const res = await fetch(`${WORKER_BASE}/api/staff/teacher/action`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
          });
          const out = await res.json().catch(() => null);
          if (out && out.ok) {
            if (out.code) alert(`تمّ التفعيل بنجاح وإرسال الكود عبر البريد الإلكترونيّ!\nالكود: ${out.code}`);
            loadStaffDashboard();
          } else {
            alert((out && out.error) || "تعذّر تنفيذ الإجراء.");
          }
        });
      });
      return;
    }

    if (staffCurrentTab === "tenants" && d.role === "super_admin") {
      const openCreateTenantModal = () => {
        const old = document.getElementById("haCreateTenantModal");
        if (old) old.remove();
        const plans = d.teacherPlans || [];
        const planOpts = `<option value="">— تخصيص يدويّ (أو اختر باقة جاهزة) —</option>` +
          plans.map((p) => `<option value="${escapeHtml(p.id)}">${escapeHtml(p.title)} (${p.is_free ? "مجّانيّة" : `${fmtNum(p.price_syp)} ل.س`} • ${p.duration_days || 30} يومًا)</option>`).join("");

        const m = document.createElement("div");
        m.id = "haCreateTenantModal";
        m.style.cssText = "position:fixed;inset:0;z-index:10088;background:rgba(24,14,17,0.74);display:flex;align-items:center;justify-content:center;padding:12px;direction:rtl;font-family:'Tajawal',Tahoma,Arial,sans-serif;";
        m.innerHTML = `
          <div class="ha-diag-box" style="max-width:680px;max-height:92vh;overflow-y:auto;">
            <div class="ha-diag-head">
              <h3>🏫 إنشاء منصّة مباشرة لأستاذ أو مؤسّسة (بدون طلب)</h3>
              <button type="button" class="ha-diag-close" id="haCtClose">إغلاق ✕</button>
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
              <div class="ha-field">
                <label for="haCtName">اسم الأستاذ أو المؤسّسة (إجباريّ)</label>
                <input id="haCtName" class="ha-gate-input" placeholder="مثال: أ. سعيد محمد أو معهد النور" />
              </div>
              <div class="ha-field">
                <label for="haCtTitle">اسم المنصّة</label>
                <input id="haCtTitle" class="ha-gate-input" placeholder="مثال: منصّة أ. سعيد محمد التعليميّة" />
              </div>
              <div class="ha-field">
                <label for="haCtWa">رقم الواتساب (اختياريّ)</label>
                <input id="haCtWa" class="ha-gate-input" dir="ltr" placeholder="+9639..." />
              </div>
              <div class="ha-field">
                <label for="haCtEmail">البريد الإلكترونيّ (اختياريّ — يُرسل عليه الكود والرابط)</label>
                <input id="haCtEmail" type="email" class="ha-gate-input" dir="ltr" placeholder="example@gmail.com" />
              </div>
            </div>
            <div class="ha-field">
              <label for="haCtPlanPreset">اختيار باقة جاهزة (اختياريّ)</label>
              <select id="haCtPlanPreset" class="ha-select">${planOpts}</select>
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
              <div class="ha-field"><label for="haCtPlanName">اسم الباقة</label><input id="haCtPlanName" class="ha-gate-input" value="VIP" /></div>
              <div class="ha-field"><label for="haCtDays">المدّة بالأيّام (0=مفتوح)</label><input id="haCtDays" type="number" min="0" class="ha-gate-input" value="30" /></div>
              <div class="ha-field"><label for="haCtQuota">رصيد الذكاء الشهريّ</label><input id="haCtQuota" type="number" min="0" class="ha-gate-input" value="50" /></div>
              <div class="ha-field">
                <label for="haCtMaxStudents">حدّ الطلّاب (10 فأكثر، 0=مفتوح)</label>
                <input id="haCtMaxStudents" type="number" min="0" class="ha-gate-input" value="10" />
                <div class="ha-preset-nums">
                  ${[10, 25, 50, 100, 250, 0].map((n) => `<button type="button" class="ha-staff-btn-sm" data-ct-st="${n}">${n === 0 ? "مفتوح" : n}</button>`).join("")}
                </div>
              </div>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:14px;margin:6px 0 10px;font-size:0.84rem;">
              <label style="cursor:pointer;"><input type="checkbox" id="haCtDiag" checked /> 🧠 تفعيل المختبر التشخيصيّ</label>
              <label style="cursor:pointer;"><input type="checkbox" id="haCtAi" checked /> 🤖 تفعيل المساعد الذكيّ</label>
              <label style="cursor:pointer;"><input type="checkbox" id="haCtShowAv" checked /> 🖼️ إظهار صورة الأستاذ / شعار المؤسّسة</label>
              <label style="cursor:pointer;"><input type="checkbox" id="haCtNotif" /> 📢 إرسال إشعار ترحيبيّ للطلّاب</label>
            </div>
            <div class="ha-field">
              <label for="haCtAvFile">صورة الأستاذ أو شعار المؤسّسة (تظهر في بوابة الدخول وأعلى المنصّة — اختياريّ)</label>
              <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;">
                <img id="haCtAvPrev" alt="" style="width:54px;height:54px;border-radius:50%;object-fit:cover;border:2px solid #B8862D;display:none;" />
                <input id="haCtAvUrl" class="ha-gate-input" dir="ltr" placeholder="رابط الصورة (URL) أو ارفع صورة من جهازك أدناه" />
              </div>
              <input id="haCtAvFile" type="file" accept="image/*" class="ha-gate-input" />
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
              <div class="ha-field"><label for="haCtPColor">اللون الأساسيّ</label><input id="haCtPColor" type="color" class="ha-gate-input" style="height:40px;padding:3px;" value="#6B1D2F" /></div>
              <div class="ha-field"><label for="haCtSColor">اللون الثانويّ</label><input id="haCtSColor" type="color" class="ha-gate-input" style="height:40px;padding:3px;" value="#B8862D" /></div>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:5px;margin-bottom:10px;">
              ${THEME_PRESETS.map((pr) => `<button type="button" class="ha-staff-btn-sm" data-ct-p="${pr.p}" data-ct-s="${pr.s}" style="border-right:5px solid ${pr.p};">${escapeHtml(pr.name)}</button>`).join("")}
            </div>
            <div class="ha-field">
              <label>📚 حدّد أسماء الموادّ من المنصّة الأساسيّة (تُنشأ فارغةً ليضع الأستاذ/المؤسّسة ملفّاته فيها):</label>
              <div id="haCtSubjectsMount"></div>
            </div>
            <button type="button" class="ha-gate-btn" id="haCtSubmitBtn">✅ إنشاء المنصّة وتوليد كود الدخول فورًا</button>
            <div id="haCtMsg" class="ha-gate-msg"></div>
          </div>
        `;
        m.addEventListener("click", (e) => {
          if (e.target === m || e.target.id === "haCtClose") m.remove();
        });
        document.body.appendChild(m);

        const ctPicker = mountMainSubjectsPicker(document.getElementById("haCtSubjectsMount"), "", d.curriculum);
        let ctUploadedAv = "";
        const ctAvFile = document.getElementById("haCtAvFile");
        const ctAvUrl = document.getElementById("haCtAvUrl");
        const ctAvPrev = document.getElementById("haCtAvPrev");
        if (ctAvFile) {
          ctAvFile.addEventListener("change", async (e) => {
            const f = e.target.files && e.target.files[0];
            if (!f) return;
            const dataUrl = await compressAvatarDataUrl(f);
            if (!dataUrl) return;
            ctUploadedAv = dataUrl;
            if (ctAvUrl) ctAvUrl.value = dataUrl;
            if (ctAvPrev) { ctAvPrev.src = dataUrl; ctAvPrev.style.display = "block"; }
            document.getElementById("haCtShowAv").checked = true;
          });
        }
        if (ctAvUrl) {
          ctAvUrl.addEventListener("input", () => {
            const v = ctAvUrl.value.trim();
            if (v && ctAvPrev) { ctAvPrev.src = v; ctAvPrev.style.display = "block"; }
            else if (ctAvPrev) { ctAvPrev.style.display = "none"; }
          });
        }
        const nameInp = document.getElementById("haCtName");
        const titleInp = document.getElementById("haCtTitle");
        let titleTouched = false;
        titleInp.addEventListener("input", () => { titleTouched = !!titleInp.value.trim(); });
        nameInp.addEventListener("input", () => {
          if (!titleTouched && nameInp.value.trim()) {
            titleInp.value = `منصّة ${nameInp.value.trim()} التعليميّة`;
          }
        });

        m.querySelectorAll("[data-ct-st]").forEach((sb) => {
          sb.addEventListener("click", () => { document.getElementById("haCtMaxStudents").value = sb.getAttribute("data-ct-st"); });
        });
        m.querySelectorAll("[data-ct-p]").forEach((pb) => {
          pb.addEventListener("click", () => {
            document.getElementById("haCtPColor").value = pb.getAttribute("data-ct-p");
            document.getElementById("haCtSColor").value = pb.getAttribute("data-ct-s");
          });
        });

        document.getElementById("haCtPlanPreset").addEventListener("change", (e) => {
          const picked = plans.find((x) => x.id === e.target.value);
          if (!picked) return;
          document.getElementById("haCtPlanName").value = picked.title || "";
          document.getElementById("haCtDays").value = Number(picked.duration_days || 30);
          document.getElementById("haCtDiag").checked = picked.allow_diag === 1;
          document.getElementById("haCtAi").checked = picked.allow_ai === 1;
          document.getElementById("haCtQuota").value = picked.allow_ai === 1 ? Number(picked.ai_monthly_quota || 1000) : 0;
          document.getElementById("haCtMaxStudents").value = Number(picked.max_students || 0);
        });

        document.getElementById("haCtSubmitBtn").addEventListener("click", async function () {
          const btn = this;
          const msg = document.getElementById("haCtMsg");
          const teacherName = nameInp.value.trim();
          if (!teacherName) { msg.textContent = "أدخل اسم الأستاذ أو المؤسّسة أوّلًا."; return; }
          btn.disabled = true;
          msg.className = "ha-gate-msg info";
          msg.textContent = "جارٍ إنشاء المنصّة وتوليد الكود...";
          try {
            const res = await fetch(`${WORKER_BASE}/api/staff/tenants/create`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                teacherName,
                platformTitle: titleInp.value.trim() || `منصّة ${teacherName} التعليميّة`,
                whatsapp: document.getElementById("haCtWa").value.trim(),
                email: document.getElementById("haCtEmail").value.trim(),
                planName: document.getElementById("haCtPlanName").value.trim(),
                days: Number(document.getElementById("haCtDays").value || 0),
                allowDiag: document.getElementById("haCtDiag").checked,
                allowAi: document.getElementById("haCtAi").checked,
                aiMonthlyQuota: Number(document.getElementById("haCtQuota").value || 0),
                maxStudents: Number(document.getElementById("haCtMaxStudents").value || 0),
                primaryColor: document.getElementById("haCtPColor").value,
                secondaryColor: document.getElementById("haCtSColor").value,
                showAvatar: document.getElementById("haCtShowAv").checked,
                avatarUrl: (document.getElementById("haCtAvUrl") ? document.getElementById("haCtAvUrl").value.trim() : "") || ctUploadedAv,
                sendWelcomeNotif: document.getElementById("haCtNotif").checked,
                selectedSubjects: ctPicker.getJson()
              })
            });
            const out = await res.json().catch(() => null);
            if (out && out.ok) {
              const box = m.querySelector(".ha-diag-box");
              box.innerHTML = `
                <div class="ha-diag-head">
                  <h3>✅ تمّ إنشاء المنصّة بنجاح!</h3>
                  <button type="button" class="ha-diag-close" id="haCtDoneClose">إغلاق ✕</button>
                </div>
                <div class="ha-staff-card" style="background:#E7F5ED;border-color:#89C8A6;">
                  <div style="font-weight:800;color:#165E3B;margin-bottom:6px;">🏫 ${escapeHtml(out.platformTitle)}</div>
                  <div style="font-size:0.86rem;margin-bottom:8px;">
                    <strong>كود الدخول للأستاذ / المؤسّسة:</strong><br>
                    <code style="font-size:1.05rem;background:#fff;padding:4px 10px;border-radius:8px;display:inline-block;margin-top:4px;">${escapeHtml(out.code)}</code>
                    <button type="button" class="ha-staff-btn-sm ok" id="haCtCopyCode">نسخ الكود</button>
                  </div>
                  <div style="font-size:0.84rem;">
                    <strong>رابط المنصّة المخصّص للطلّاب:</strong><br>
                    <input class="ha-gate-input" dir="ltr" readonly value="${escapeHtml(out.platformLink)}" style="margin-top:4px;" />
                    <button type="button" class="ha-staff-btn-sm ok" id="haCtCopyLink" style="margin-top:6px;">نسخ الرابط</button>
                  </div>
                  ${out.emailSent ? `<div style="margin-top:8px;font-size:0.8rem;color:#165E3B;font-weight:700;">✉️ تمّ إرسال الكود والرابط تلقائيًّا إلى البريد الإلكترونيّ.</div>` : ""}
                </div>
              `;
              document.getElementById("haCtDoneClose").addEventListener("click", () => { m.remove(); loadStaffDashboard(); });
              document.getElementById("haCtCopyCode").addEventListener("click", async () => {
                try { await navigator.clipboard.writeText(out.code); alert("تمّ نسخ الكود: " + out.code); } catch (_) { prompt("انسخ الكود:", out.code); }
              });
              document.getElementById("haCtCopyLink").addEventListener("click", async () => {
                try { await navigator.clipboard.writeText(out.platformLink); alert("تمّ نسخ الرابط!"); } catch (_) { prompt("انسخ الرابط:", out.platformLink); }
              });
              loadStaffDashboard();
            } else {
              msg.className = "ha-gate-msg";
              msg.textContent = (out && out.error) || "فشل إنشاء المنصّة.";
            }
          } catch (_) {
            msg.className = "ha-gate-msg";
            msg.textContent = "تعذّر الاتصال بالخادم.";
          } finally {
            btn.disabled = false;
          }
        });
      };

      const openEditTenantSubjectsModal = (tenantObj) => {
        const old = document.getElementById("haEditTenSubsModal");
        if (old) old.remove();
        const m = document.createElement("div");
        m.id = "haEditTenSubsModal";
        m.style.cssText = "position:fixed;inset:0;z-index:10088;background:rgba(24,14,17,0.74);display:flex;align-items:center;justify-content:center;padding:12px;direction:rtl;font-family:'Tajawal',Tahoma,Arial,sans-serif;";
        m.innerHTML = `
          <div class="ha-diag-box" style="max-width:660px;max-height:92vh;overflow-y:auto;">
            <div class="ha-diag-head">
              <h3>📚 تعديل الموادّ الفارغة — ${escapeHtml(tenantObj.platform_title)}</h3>
              <button type="button" class="ha-diag-close" id="haEtsClose">إغلاق ✕</button>
            </div>
            <p style="font-size:0.84rem;color:#5F474C;margin:0 0 10px;">الموادّ المحدّدة تظهر فارغةً في منصّة الأستاذ/المؤسّسة ليقوم برفع ملفّاته ودروسه فيها بنفسه دون أن يرى ملفّات المنصّة الأساسيّة.</p>
            <div id="haEtsMount"></div>
            <button type="button" class="ha-gate-btn" id="haEtsSave" style="margin-top:10px;">💾 حفظ موادّ المنصّة</button>
            <div id="haEtsMsg" class="ha-gate-msg"></div>
          </div>
        `;
        m.addEventListener("click", (e) => {
          if (e.target === m || e.target.id === "haEtsClose") m.remove();
        });
        document.body.appendChild(m);
        const picker = mountMainSubjectsPicker(document.getElementById("haEtsMount"), tenantObj.selected_subjects || "", d.curriculum);
        document.getElementById("haEtsSave").addEventListener("click", async function () {
          this.disabled = true;
          const msg = document.getElementById("haEtsMsg");
          msg.className = "ha-gate-msg info"; msg.textContent = "جارٍ الحفظ...";
          try {
            const r = await fetch(`${WORKER_BASE}/api/staff/tenants/subjects`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ tenantId: tenantObj.tenant_id, selectedSubjects: picker.getJson() })
            });
            const out = await r.json().catch(() => null);
            if (out && out.ok) { m.remove(); loadStaffDashboard(); }
            else { msg.className = "ha-gate-msg"; msg.textContent = (out && out.error) || "فشل الحفظ."; }
          } finally { this.disabled = false; }
        });
      };

      const createBarHtml = `
        <div class="ha-staff-card" style="background:#FFFBF4;border:1.5px solid #B8862D;text-align:center;">
          <button type="button" class="ha-gate-btn" id="stfOpenCreateTenantBtn">➕ إنشاء منصّة مباشرة لأستاذ أو مؤسّسة (بدون تقديم طلب)</button>
        </div>
      `;

      bodyEl.innerHTML = createBarHtml + ((d.tenants || []).map((t) => {
        const subCount = parseSelectedSubjects(t.selected_subjects).length;
        return `
        <div class="ha-staff-card">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <strong>${escapeHtml(t.platform_title)}</strong>
            <span class="${t.active ? "ha-free-tag" : "ha-price-tag"}">${t.active ? "فعّالة" : "موقوفة"}</span>
          </div>
          <div style="font-size:0.8rem;color:#5F474C;margin:4px 0;">
            الأستاذ / المؤسّسة: ${escapeHtml(t.teacher_name)} • الباقة: ${escapeHtml(t.plan_name)} • المعرّف: ${escapeHtml(t.tenant_id)}
            <br>تشخيص: ${t.allow_diag ? "نعم" : "لا"} • ذكاء: ${t.allow_ai ? `${t.ai_used_month || 0}/${t.ai_monthly_quota}` : "لا"} • الطلّاب: <strong>${Number(t.student_count || 0)} / ${Number(t.max_students || 0) > 0 ? t.max_students : "مفتوح"}</strong> • الموادّ: <strong>${subCount}</strong>
            <br>الألوان: <span style="display:inline-block;width:14px;height:14px;background:${escapeHtml(t.primary_color || "#6B1D2F")};vertical-align:middle;border-radius:3px;"></span> / <span style="display:inline-block;width:14px;height:14px;background:${escapeHtml(t.secondary_color || "#B8862D")};vertical-align:middle;border-radius:3px;"></span> • الصورة: ${t.show_avatar === 0 ? "مخفيّة" : "ظاهرة"}
          </div>
          <div style="margin-top:6px;">
            <button type="button" class="ha-staff-btn-sm ${t.active ? "del" : "ok"}" data-ten-toggle="${escapeHtml(t.tenant_id)}" data-next="${t.active ? "0" : "1"}">${t.active ? "إيقاف المنصّة" : "تفعيل المنصّة"}</button>
            <button type="button" class="ha-staff-btn-sm ok" data-ten-subs="${escapeHtml(t.tenant_id)}">📚 تعديل موادّ المنصّة</button>
            <button type="button" class="ha-staff-btn-sm" data-ten-edit="${escapeHtml(t.tenant_id)}">🎨 تعديل الألوان والهويّة</button>
            <button type="button" class="ha-staff-btn-sm ok" data-ten-quota="${escapeHtml(t.tenant_id)}">🤖 تخصيص الباقة ورصيد الذكاء</button>
            <button type="button" class="ha-staff-btn-sm del" data-ten-delete="${escapeHtml(t.tenant_id)}" data-ten-title="${escapeHtml(t.platform_title)}">🗑️ حذف المنصّة نهائيًّا</button>
          </div>
        </div>
      `;
      }).join("") || `<div style="text-align:center;color:#5F474C;">لا توجد منصّات مستضافة بعد.</div>`);

      document.getElementById("stfOpenCreateTenantBtn").addEventListener("click", openCreateTenantModal);
      bodyEl.querySelectorAll("[data-ten-subs]").forEach((b) => {
        b.addEventListener("click", () => {
          const tid = b.getAttribute("data-ten-subs");
          const t = (d.tenants || []).find((x) => x.tenant_id === tid);
          if (t) openEditTenantSubjectsModal(t);
        });
      });

      bodyEl.querySelectorAll("[data-ten-toggle]").forEach((b) => {
        b.addEventListener("click", async () => {
          await fetch(`${WORKER_BASE}/api/staff/tenants/toggle`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ tenantId: b.getAttribute("data-ten-toggle"), active: b.getAttribute("data-next") === "1" })
          });
          loadStaffDashboard();
        });
      });

      bodyEl.querySelectorAll("[data-ten-edit]").forEach((b) => {
        b.addEventListener("click", () => {
          const tid = b.getAttribute("data-ten-edit");
          const t = (d.tenants || []).find((x) => x.tenant_id === tid);
          if (!t) return;
          const old = document.getElementById("haEditTenIdModal");
          if (old) old.remove();
          let upAv = t.avatar_url || "";
          const m = document.createElement("div");
          m.id = "haEditTenIdModal";
          m.style.cssText = "position:fixed;inset:0;z-index:10088;background:rgba(24,14,17,0.74);display:flex;align-items:center;justify-content:center;padding:12px;direction:rtl;font-family:'Tajawal',Tahoma,Arial,sans-serif;";
          m.innerHTML = `
            <div class="ha-diag-box" style="max-width:540px;max-height:92vh;overflow-y:auto;">
              <div class="ha-diag-head">
                <h3>🎨 تعديل الهويّة والصورة — ${escapeHtml(t.platform_title || "")}</h3>
                <button type="button" class="ha-diag-close" id="haEtiClose">إغلاق ✕</button>
              </div>
              <div class="ha-field">
                <label for="haEtiTitle">اسم المنصّة</label>
                <input id="haEtiTitle" class="ha-gate-input" value="${escapeHtml(t.platform_title || "")}" />
              </div>
              <div class="ha-field">
                <label style="cursor:pointer;">
                  <input type="checkbox" id="haEtiShowAv" ${t.show_avatar !== 0 ? "checked" : ""} /> 🖼️ إظهار صورة الأستاذ / شعار المؤسّسة (في بوابة الدخول وأعلى المنصّة)
                </label>
              </div>
              <div class="ha-field">
                <label>صورة الأستاذ أو شعار المؤسّسة (ارفع من جهازك أو ضع رابط URL)</label>
                <div style="display:flex;align-items:center;gap:10px;margin-bottom:6px;">
                  <img id="haEtiAvPrev" src="${escapeHtml(t.avatar_url || "")}" alt="" style="width:64px;height:64px;border-radius:50%;object-fit:cover;border:2px solid #B8862D;${t.avatar_url ? "display:block;" : "display:none;"}" />
                  <input id="haEtiAvUrl" class="ha-gate-input" dir="ltr" value="${escapeHtml(t.avatar_url || "")}" placeholder="https://... أو ارفع صورة أدناه" />
                </div>
                <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
                  <input id="haEtiAvFile" type="file" accept="image/*" class="ha-gate-input" style="flex:1;" />
                  <button type="button" class="ha-staff-btn-sm del" id="haEtiClearAv">إزالة الصورة</button>
                </div>
              </div>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                <div class="ha-field"><label for="haEtiP">اللون الأساسيّ</label><input id="haEtiP" type="color" class="ha-gate-input" style="height:42px;padding:3px;" value="${escapeHtml(t.primary_color || "#6B1D2F")}" /></div>
                <div class="ha-field"><label for="haEtiS">اللون الثانويّ</label><input id="haEtiS" type="color" class="ha-gate-input" style="height:42px;padding:3px;" value="${escapeHtml(t.secondary_color || "#B8862D")}" /></div>
              </div>
              <div style="display:flex;flex-wrap:wrap;gap:5px;margin-bottom:10px;">
                ${THEME_PRESETS.map((pr) => `<button type="button" class="ha-staff-btn-sm" data-eti-p="${pr.p}" data-eti-s="${pr.s}" style="border-right:5px solid ${pr.p};">${escapeHtml(pr.name)}</button>`).join("")}
              </div>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                <div class="ha-field"><label for="haEtiWa">رقم الواتساب</label><input id="haEtiWa" class="ha-gate-input" dir="ltr" value="${escapeHtml(t.whatsapp || "")}" /></div>
                <div class="ha-field"><label for="haEtiNote">ملاحظة الدفع / شام كاش</label><input id="haEtiNote" class="ha-gate-input" value="${escapeHtml(t.shamcash_note || "")}" /></div>
              </div>
              <button type="button" class="ha-gate-btn" id="haEtiSave">💾 حفظ التعديلات</button>
              <div id="haEtiMsg" class="ha-gate-msg"></div>
            </div>
          `;
          m.addEventListener("click", (e) => {
            if (e.target === m || e.target.id === "haEtiClose") m.remove();
          });
          document.body.appendChild(m);

          const avPrev = document.getElementById("haEtiAvPrev");
          const avUrlInp = document.getElementById("haEtiAvUrl");
          document.getElementById("haEtiAvFile").addEventListener("change", async (e) => {
            const f = e.target.files && e.target.files[0];
            if (!f) return;
            const dataUrl = await compressAvatarDataUrl(f);
            if (!dataUrl) return;
            upAv = dataUrl;
            avUrlInp.value = dataUrl;
            avPrev.src = dataUrl;
            avPrev.style.display = "block";
            document.getElementById("haEtiShowAv").checked = true;
          });
          avUrlInp.addEventListener("input", () => {
            const v = avUrlInp.value.trim();
            upAv = v;
            if (v) { avPrev.src = v; avPrev.style.display = "block"; }
            else { avPrev.style.display = "none"; }
          });
          document.getElementById("haEtiClearAv").addEventListener("click", () => {
            upAv = "";
            avUrlInp.value = "";
            avPrev.style.display = "none";
            document.getElementById("haEtiShowAv").checked = false;
          });
          m.querySelectorAll("[data-eti-p]").forEach((pb) => {
            pb.addEventListener("click", () => {
              document.getElementById("haEtiP").value = pb.getAttribute("data-eti-p");
              document.getElementById("haEtiS").value = pb.getAttribute("data-eti-s");
            });
          });
          document.getElementById("haEtiSave").addEventListener("click", async function () {
            this.disabled = true;
            const msg = document.getElementById("haEtiMsg");
            msg.className = "ha-gate-msg info"; msg.textContent = "جارٍ الحفظ...";
            try {
              const r = await fetch(`${WORKER_BASE}/api/staff/tenant/profile`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  tenantId: tid,
                  platformTitle: document.getElementById("haEtiTitle").value.trim() || t.platform_title,
                  primaryColor: document.getElementById("haEtiP").value,
                  secondaryColor: document.getElementById("haEtiS").value,
                  showAvatar: document.getElementById("haEtiShowAv").checked,
                  avatarUrl: avUrlInp.value.trim() || upAv,
                  whatsapp: document.getElementById("haEtiWa").value.trim(),
                  shamcashNote: document.getElementById("haEtiNote").value.trim()
                })
              });
              const out = await r.json().catch(() => null);
              if (out && out.ok) {
                m.remove();
                loadStaffDashboard();
              } else {
                msg.className = "ha-gate-msg";
                msg.textContent = (out && out.error) || "فشل الحفظ.";
              }
            } finally { this.disabled = false; }
          });
        });
      });

      bodyEl.querySelectorAll("[data-ten-quota]").forEach((b) => {
        b.addEventListener("click", () => {
          const tid = b.getAttribute("data-ten-quota");
          const t = (d.tenants || []).find((x) => x.tenant_id === tid);
          if (!t) return;
          const tCodeRow = (d.codes || []).find((c) => c.tenant_id === tid && c.role === "teacher");
          const linkedApp = tCodeRow ? (d.teacherApps || []).find((x) => x.generated_code === tCodeRow.code) : null;
          openEditTeacherPlanModal({
            appId: linkedApp ? linkedApp.id : 0,
            tenantId: tid,
            teacherName: t.teacher_name || t.platform_title,
            selectedPlanId: linkedApp ? (linkedApp.selected_plan_id || "") : "",
            planName: t.plan_name || "أساسيّة",
            totalPrice: linkedApp ? Number(linkedApp.total_price || 0) : 0,
            currency: linkedApp ? (linkedApp.currency || "ل.س") : "ل.س",
            allowDiag: t.allow_diag === 1,
            allowAi: t.allow_ai === 1,
            aiMonthlyQuota: Number(t.ai_monthly_quota || 0),
            maxStudents: Number(t.max_students || 0)
          });
        });
      });
      bodyEl.querySelectorAll("[data-ten-delete]").forEach((b) => {
        b.addEventListener("click", async () => {
          const tid = b.getAttribute("data-ten-delete");
          const title = b.getAttribute("data-ten-title");
          if (!confirm(`⚠️ تحذير: هل أنت متأكّد من حذف منصّة «${title}» (${tid}) بالكامل مع جميع مقرّراتها وأكواد طلّابها نهائيًّا؟`)) return;
          if (!confirm(`تأكيد أخير لحذف المنصّة (${tid}) نهائيًّا؟ لن تتأثّر المنصّة الأساسيّة.`)) return;
          const res = await fetch(`${WORKER_BASE}/api/staff/tenants/delete`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ tenantId: tid })
          });
          const out = await res.json().catch(() => null);
          if (out && out.ok) {
            alert("تمّ حذف المنصّة وجميع بياناتها نهائيًّا.");
            loadStaffDashboard();
          } else {
            alert((out && out.error) || "فشل الحذف.");
          }
        });
      });
      return;
    }

    if (staffCurrentTab === "plans" && d.role === "super_admin") {
      const pList = (d.teacherPlans || []).map((p) => `
        <div class="ha-staff-card">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <strong>💼 ${escapeHtml(p.title)}</strong>
            <span class="${p.is_free ? "ha-free-tag" : "ha-price-tag"}">${p.is_free ? "مجّانيّة" : `${fmtNum(p.price_syp)} ل.س / ${fmtNum(p.price_usd)} $`}</span>
          </div>
          <div style="font-size:0.78rem;color:#5F474C;margin:4px 0;">
            المدّة: ${p.duration_days} يوم • حدّ الطلّاب: <strong>${Number(p.max_students || 0) > 0 ? `${p.max_students} طالب` : "مفتوح"}</strong> • تشخيص: ${p.allow_diag ? "نعم" : "لا"} • ذكاء: ${p.allow_ai ? p.ai_monthly_quota : "لا"}
          </div>
          <div>
            <button type="button" class="ha-staff-btn-sm ok" data-edit-tplan="${escapeHtml(p.id)}">✏️ تعديل الباقة</button>
            <button type="button" class="ha-staff-btn-sm del" data-del-tplan="${escapeHtml(p.id)}">حذف الباقة</button>
          </div>
        </div>
      `).join("") || `<div style="text-align:center;color:#5F474C;">لا توجد باقات استضافة مضافة بعد.</div>`;

      bodyEl.innerHTML = `
        <div class="ha-staff-card">
          <div id="tpFormHeading" style="font-weight:800;color:#6B1D2F;margin-bottom:8px;">+ إضافة / تعديل باقة استضافة للأساتذة (قوالب سريعة للباقات الأربع)</div>
          <input type="hidden" id="tpEditId" value="" />
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px;">
            <button type="button" class="ha-staff-btn-sm" data-plan-preset="basic">1️⃣ باقة عاديّة (بدون مختبر/مساعد)</button>
            <button type="button" class="ha-staff-btn-sm" data-plan-preset="diag">2️⃣ باقة مع مختبر تشخيصيّ</button>
            <button type="button" class="ha-staff-btn-sm" data-plan-preset="ai">3️⃣ باقة ذكاء محدود</button>
            <button type="button" class="ha-staff-btn-sm ok" data-plan-preset="vip">4️⃣ باقة VIP (مختبر + ذكاء)</button>
          </div>
          <div class="ha-field"><label>اسم الباقة</label><input id="tpTitle" class="ha-gate-input" placeholder="مثال: الباقة الاحترافيّة (VIP)" /></div>
          <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;">
            <div class="ha-field"><label>السعر سوريا (ل.س)</label><input id="tpSyp" type="number" class="ha-gate-input" value="0" min="0" /></div>
            <div class="ha-field"><label>السعر الخارج ($)</label><input id="tpUsd" type="number" class="ha-gate-input" value="0" min="0" step="0.5" /></div>
            <div class="ha-field"><label>المدّة (أيّام)</label><input id="tpDays" type="number" class="ha-gate-input" value="30" min="0" /></div>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:12px;margin-bottom:10px;font-size:0.84rem;">
            <label><input type="checkbox" id="tpDiag" /> تشمل المختبر التشخيصيّ</label>
            <label><input type="checkbox" id="tpAi" /> تشمل الذكاء الاصطناعيّ</label>
            <label><input type="checkbox" id="tpFree" /> 🎁 باقة مجّانيّة</label>
          </div>
          <div class="ha-field"><label>رصيد أسئلة الذكاء شهريًّا</label><input id="tpQuota" type="number" class="ha-gate-input" value="1000" min="0" /></div>
          <div class="ha-field"><label>الحدّ الأقصى لعدد الطلّاب (0 = بلا حدّ، أو 10 فأكثر)</label><input id="tpMaxStudents" type="number" class="ha-gate-input" value="10" min="0" /></div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="ha-gate-btn" id="tpSaveBtn" style="flex:1;">حفظ الباقة</button>
            <button type="button" class="ha-staff-btn-sm" id="tpCancelEditBtn" style="display:none;">إلغاء التعديل</button>
          </div>
        </div>
        ${pList}
      `;

      bodyEl.querySelectorAll("[data-plan-preset]").forEach((pb) => {
        pb.addEventListener("click", () => {
          const k = pb.getAttribute("data-plan-preset");
          if (k === "basic") {
            document.getElementById("tpTitle").value = "الباقة العاديّة (بدون مختبر أو مساعد)";
            document.getElementById("tpDiag").checked = false;
            document.getElementById("tpAi").checked = false;
            document.getElementById("tpQuota").value = 0;
          } else if (k === "diag") {
            document.getElementById("tpTitle").value = "باقة المختبر التشخيصيّ";
            document.getElementById("tpDiag").checked = true;
            document.getElementById("tpAi").checked = false;
            document.getElementById("tpQuota").value = 0;
          } else if (k === "ai") {
            document.getElementById("tpTitle").value = "باقة الذكاء المحدود";
            document.getElementById("tpDiag").checked = false;
            document.getElementById("tpAi").checked = true;
            document.getElementById("tpQuota").value = 500;
          } else if (k === "vip") {
            document.getElementById("tpTitle").value = "باقة VIP (مختبر تشخيصيّ + ذكاء)";
            document.getElementById("tpDiag").checked = true;
            document.getElementById("tpAi").checked = true;
            document.getElementById("tpQuota").value = 2000;
          }
        });
      });
      const resetPlanForm = () => {
        document.getElementById("tpEditId").value = "";
        document.getElementById("tpFormHeading").textContent = "+ إضافة / تعديل باقة استضافة للأساتذة (قوالب سريعة للباقات الأربع)";
        document.getElementById("tpSaveBtn").textContent = "حفظ الباقة";
        document.getElementById("tpCancelEditBtn").style.display = "none";
        document.getElementById("tpTitle").value = "";
        document.getElementById("tpSyp").value = 0;
        document.getElementById("tpUsd").value = 0;
        document.getElementById("tpDays").value = 30;
        document.getElementById("tpDiag").checked = false;
        document.getElementById("tpAi").checked = false;
        document.getElementById("tpFree").checked = false;
        document.getElementById("tpQuota").value = 1000;
        document.getElementById("tpMaxStudents").value = 10;
      };
      document.getElementById("tpCancelEditBtn").addEventListener("click", resetPlanForm);

      bodyEl.querySelectorAll("[data-edit-tplan]").forEach((b) => {
        b.addEventListener("click", () => {
          const pid = b.getAttribute("data-edit-tplan");
          const p = (d.teacherPlans || []).find((x) => x.id === pid);
          if (!p) return;
          document.getElementById("tpEditId").value = p.id;
          document.getElementById("tpFormHeading").textContent = "✏️ تعديل الباقة: " + p.title;
          document.getElementById("tpSaveBtn").textContent = "💾 حفظ التعديلات على الباقة";
          document.getElementById("tpCancelEditBtn").style.display = "inline-block";
          document.getElementById("tpTitle").value = p.title || "";
          document.getElementById("tpSyp").value = Number(p.price_syp || 0);
          document.getElementById("tpUsd").value = Number(p.price_usd || 0);
          document.getElementById("tpDays").value = Number(p.duration_days || 30);
          document.getElementById("tpDiag").checked = p.allow_diag === 1;
          document.getElementById("tpAi").checked = p.allow_ai === 1;
          document.getElementById("tpFree").checked = p.is_free === 1;
          document.getElementById("tpQuota").value = Number(p.ai_monthly_quota || 0);
          document.getElementById("tpMaxStudents").value = Number(p.max_students || 0);
          document.getElementById("tpTitle").focus();
        });
      });

      document.getElementById("tpSaveBtn").addEventListener("click", async () => {
        const title = document.getElementById("tpTitle").value.trim();
        if (!title) { alert("أدخل اسم الباقة أوّلًا."); return; }
        await fetch(`${WORKER_BASE}/api/staff/teacher-plans/save`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: document.getElementById("tpEditId").value.trim(),
            title,
            priceSyp: Number(document.getElementById("tpSyp").value || 0),
            priceUsd: Number(document.getElementById("tpUsd").value || 0),
            durationDays: Number(document.getElementById("tpDays").value || 30),
            allowDiag: document.getElementById("tpDiag").checked,
            allowAi: document.getElementById("tpAi").checked,
            aiMonthlyQuota: Number(document.getElementById("tpQuota").value || 0),
            maxStudents: Number(document.getElementById("tpMaxStudents").value || 0),
            isFree: document.getElementById("tpFree").checked
          })
        });
        loadStaffDashboard();
      });

      bodyEl.querySelectorAll("[data-del-tplan]").forEach((b) => {
        b.addEventListener("click", async () => {
          if (!confirm("حذف هذه الباقة؟")) return;
          await fetch(`${WORKER_BASE}/api/staff/teacher-plans/delete`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id: b.getAttribute("data-del-tplan") })
          });
          loadStaffDashboard();
        });
      });
      return;
    }

    if (staffCurrentTab === "subreqs") {
      const sReqs = d.subRequests || [];
      bodyEl.innerHTML = sReqs.map((r) => `
        <div class="ha-staff-card">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;">
            <strong>👤 ${escapeHtml(r.student_name)}</strong>
            <span class="${r.status === "approved" ? "ha-free-tag" : (r.status === "rejected" ? "ha-price-tag" : "ha-soon-tag")}">${r.status === "approved" ? "مفعّل" : (r.status === "rejected" ? "مرفوض" : "قيد المراجعة")}</span>
          </div>
          <div style="font-size:0.8rem;color:#5F474C;margin:4px 0;">
            الهاتف: <span dir="ltr">${escapeHtml(r.phone)}</span> ${r.email ? `• البريد: <span dir="ltr">${escapeHtml(r.email)}</span>` : ""}
            <br>المقرّرات: ${escapeHtml(r.course_ids)} • المدّة: ${r.duration_days || 30} يوم • المبلغ: ${fmtNum(r.total_price || 0)} ${escapeHtml(r.currency || "ل.س")}
            ${r.shamcash_ref ? `<br>رقم الإشعار: ${escapeHtml(r.shamcash_ref)}` : ""}
            ${r.generated_code ? `<br>الكود المفعّل: <strong>${escapeHtml(r.generated_code)}</strong>` : ""}
          </div>
          <div>
            ${r.status === "pending" ? `<button type="button" class="ha-staff-btn-sm ok" data-sreq-act="approve" data-sreq-id="${r.id}" data-sreq-days="${r.duration_days || 30}">اعتماد وتوليد كود</button><button type="button" class="ha-staff-btn-sm" data-sreq-act="reject" data-sreq-id="${r.id}">رفض</button>` : ""}
            <button type="button" class="ha-staff-btn-sm del" data-sreq-act="delete" data-sreq-id="${r.id}">حذف</button>
          </div>
        </div>
      `).join("") || `<div style="text-align:center;color:#5F474C;padding:14px;">لا توجد طلبات اشتراك طلّاب حاليًّا.</div>`;

      bodyEl.querySelectorAll("[data-sreq-act]").forEach((b) => {
        b.addEventListener("click", async () => {
          const act = b.getAttribute("data-sreq-act");
          const id = Number(b.getAttribute("data-sreq-id"));
          const payload = { id, action: act };
          if (act === "approve") {
            payload.days = Number(prompt("مدّة الاشتراك بالأيّام (0=مفتوح):", b.getAttribute("data-sreq-days") || "30") || 30);
            payload.maxDevices = Number(prompt("الحدّ الأقصى للأجهزة:", "2") || 2);
          } else if (!confirm("تأكيد الإجراء؟")) return;
          const res = await fetch(`${WORKER_BASE}/api/staff/requests/action`, {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
          });
          const out = await res.json().catch(() => null);
          if (out && out.ok) {
            if (out.code) alert("تمّ تفعيل الطالب وإرسال الكود! الكود: " + out.code);
            loadStaffDashboard();
          } else alert((out && out.error) || "فشل تنفيذ الإجراء.");
        });
      });
      return;
    }

    if (staffCurrentTab === "theme" && d.role === "super_admin") {
      bodyEl.innerHTML = `
        <div class="ha-staff-card">
          <div style="font-weight:800;color:#6B1D2F;margin-bottom:8px;">🎨 تغيير ألوان المنصّة وتطبيقات الأندرويد والآيفون (iOS)</div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px;">
            ${THEME_PRESETS.map((pr) => `<button type="button" class="ha-staff-btn-sm" data-main-preset-p="${pr.p}" data-main-preset-s="${pr.s}" style="border-right:6px solid ${pr.p};">${escapeHtml(pr.name)}</button>`).join("")}
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <div class="ha-field"><label>اللون الأساسيّ</label><input id="mainThemeP" type="color" class="ha-gate-input" style="height:42px;padding:3px;" value="${escapeHtml(d.themePrimary || "#6B1D2F")}" /></div>
            <div class="ha-field"><label>اللون الثانويّ (الذهبيّ/الإطارات)</label><input id="mainThemeS" type="color" class="ha-gate-input" style="height:42px;padding:3px;" value="${escapeHtml(d.themeSecondary || "#B8862D")}" /></div>
          </div>
          <div class="ha-field">
            <label>📲 رابط تحميل تطبيق الأندرويد (APK) للطلّاب</label>
            <input id="mainApkUrlInp" class="ha-gate-input" dir="ltr" value="${escapeHtml(d.apkUrl || currentApkUrl)}" placeholder="https://.../HassanPlatform.apk" />
          </div>
          <div class="ha-staff-card" style="background:#FFFBF4;border:1.5px solid #B8862D;">
            <div style="font-weight:800;color:#4A1220;margin-bottom:6px;">🍎 تطبيق أجهزة الآيفون (iOS)</div>
            <div class="ha-field">
              <label style="cursor:pointer;">
                <input type="checkbox" id="mainIosEnabledCb" ${d.iosAppEnabled !== false ? "checked" : ""} />
                <strong> تفعيل زرّ تحميل تطبيق الآيفون للطلّاب والزوّار</strong> (يمكنك إلغاؤه وتفعيله متى شئت)
              </label>
            </div>
            <div class="ha-field">
              <label>رابط تطبيق آيفون مخصّص (اختياريّ — اتركه فارغًا لإنشاء ملفّ iOS WebClip تلقائيًّا)</label>
              <input id="mainIosUrlInp" class="ha-gate-input" dir="ltr" value="${escapeHtml(d.iosAppUrl || "")}" placeholder="اتركه فارغًا للتوليد التلقائيّ (.mobileconfig)" />
            </div>
            <button type="button" class="ha-staff-btn-sm ok" id="stfCreateIosAppBtn">🍎 إنشاء وتحميل ملفّ تطبيق الآيفون الآن (.mobileconfig)</button>
          </div>
          <div class="ha-field">
            <label>الآية الكريمة / الشارة العلوية (تظهر أعلى المنصّة — قابلة للتغيير متى شئت)</label>
            <input id="mainPricingBadgeInp" class="ha-gate-input" value="${escapeHtml(d.pricingBadge || "﴿وَقُلْ رَبِّ زِدْنِي عِلْمًا﴾")}" />
            <div class="ha-preset-nums">
              <button type="button" class="ha-staff-btn-sm" data-verse-preset="﴿وَقُلْ رَبِّ زِدْنِي عِلْمًا﴾">﴿وَقُلْ رَبِّ زِدْنِي عِلْمًا﴾</button>
              <button type="button" class="ha-staff-btn-sm" data-verse-preset="﴿يَرْفَعِ اللَّهُ الَّذِينَ آمَنُوا مِنكُمْ وَالَّذِينَ أُوتُوا الْعِلْمَ دَرَجَاتٍ﴾">آية رفع العلم</button>
              <button type="button" class="ha-staff-btn-sm" data-verse-preset="﴿اقْرَأْ بِاسْمِ رَبِّكَ الَّذِي خَلَقَ﴾">﴿اقْرَأْ بِاسْمِ رَبِّكَ﴾</button>
            </div>
          </div>
          <div class="ha-field">
            <label>الوصف التعريفيّ أسفل العنوان (منصّة تعليميّة شاملة...)</label>
            <textarea id="mainSubtitleInp" class="ha-textarea">${escapeHtml(d.platformSubtitle || "مِنَصَّةٌ تَعْلِيمِيَّةٌ شَامِلَةٌ — تَجْمَعُ بَيْنَ شُرُوحَاتٍ مَوْثُوقَةٍ، وَاخْتِبَارَاتٍ تَفَاعُلِيَّةٍ بِلَا حَدٍّ، وَمُسَاعِدٍ ذَكِيٍّ لِجَمِيعِ الْمَرَاحِلِ الدِّرَاسِيَّةِ.")}</textarea>
          </div>
          <button type="button" class="ha-gate-btn" id="saveMainThemeBtn">💾 حفظ وتطبيق الألوان وإعدادات التطبيقات فورًا</button>
          <div id="mainThemeMsg" class="ha-gate-msg"></div>
        </div>
      `;
      bodyEl.querySelectorAll("[data-verse-preset]").forEach((vb) => {
        vb.addEventListener("click", () => {
          const inp = document.getElementById("mainPricingBadgeInp");
          if (inp) inp.value = vb.getAttribute("data-verse-preset");
        });
      });
      bodyEl.querySelectorAll("[data-main-preset-p]").forEach((pb) => {
        pb.addEventListener("click", () => {
          const p = pb.getAttribute("data-main-preset-p");
          const s = pb.getAttribute("data-main-preset-s");
          document.getElementById("mainThemeP").value = p;
          document.getElementById("mainThemeS").value = s;
          applyTenantThemeColors(p, s);
        });
      });
      document.getElementById("stfCreateIosAppBtn").addEventListener("click", () => {
        const customU = document.getElementById("mainIosUrlInp").value.trim();
        window.open(customU || `${WORKER_BASE}/api/ios/profile`, "_blank");
      });
      document.getElementById("saveMainThemeBtn").addEventListener("click", async () => {
        const p = document.getElementById("mainThemeP").value;
        const s = document.getElementById("mainThemeS").value;
        const apk = document.getElementById("mainApkUrlInp").value.trim();
        const iosEn = document.getElementById("mainIosEnabledCb").checked;
        const iosU = document.getElementById("mainIosUrlInp").value.trim();
        const msg = document.getElementById("mainThemeMsg");
        msg.className = "ha-gate-msg info"; msg.textContent = "جارٍ الحفظ...";
        const r = await fetch(`${WORKER_BASE}/api/staff/theme/save`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            tenantId: "main", primaryColor: p, secondaryColor: s, apkUrl: apk, iosAppEnabled: iosEn, iosAppUrl: iosU,
            pricingBadge: document.getElementById("mainPricingBadgeInp") ? document.getElementById("mainPricingBadgeInp").value.trim() : "",
            platformSubtitle: document.getElementById("mainSubtitleInp") ? document.getElementById("mainSubtitleInp").value.trim() : ""
          })
        });
        const out = await r.json().catch(() => null);
        if (out && out.ok) {
          applyTenantThemeColors(p, s);
          const pbEl = document.getElementById("pricingBadge");
          const subEl = document.getElementById("siteSubtitle");
          const newPb = document.getElementById("mainPricingBadgeInp") ? document.getElementById("mainPricingBadgeInp").value.trim() : "";
          const newSub = document.getElementById("mainSubtitleInp") ? document.getElementById("mainSubtitleInp").value.trim() : "";
          if (pbEl && newPb) pbEl.textContent = newPb;
          if (subEl && newSub) subEl.textContent = newSub;
          if (apk) currentApkUrl = apk;
          iosAppEnabled = iosEn;
          iosAppUrl = iosU;
          updatePushButtonsUI();
          msg.className = "ha-gate-msg ok"; msg.textContent = "✅ تمّ حفظ وتطبيق الألوان وإعدادات الأندرويد والآيفون بنجاح!";
        } else {
          msg.className = "ha-gate-msg"; msg.textContent = (out && out.error) || "فشل الحفظ.";
        }
      });
      return;
    }

    if (staffCurrentTab === "free" && d.role === "super_admin") {
      const fList = (d.freeContent || []).map((f) => `
        <div class="ha-staff-card">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <strong>${f.category === "blind" ? "🎧" : "🕌"} ${escapeHtml(f.title)}</strong>
            <button type="button" class="ha-staff-btn-sm del" data-del-fcontent="${f.id}">حذف</button>
          </div>
          <div style="font-size:0.78rem;color:#5F474C;">القسم: ${f.category === "blind" ? "القارئ الصوتيّ (مكفوفين)" : ("الدينيّ — " + escapeHtml(f.subcategory || "عامّ"))}</div>
        </div>
      `).join("") || `<div style="text-align:center;color:#5F474C;">لا يوجد محتوى مجّانيّ مضاف بعد.</div>`;

      bodyEl.innerHTML = `
        <div class="ha-staff-card">
          <div style="font-weight:800;color:#6B1D2F;margin-bottom:8px;">+ إضافة محتوى مجّانيّ (دينيّ أو للقارئ الصوتيّ للمكفوفين)</div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <div class="ha-field"><label>القسم</label><select id="fcCat" class="ha-select"><option value="religion">🕌 القسم الدينيّ</option><option value="blind">🎧 ملفّ جاهز للمكفوفين (صوتيّ)</option></select></div>
            <div class="ha-field"><label>التصنيف الدينيّ</label><select id="fcSub" class="ha-select"><option value="فقه">الفقه والتعاليم الدينيّة</option><option value="سيرة">السيرة النبويّة</option><option value="تجويد">التجويد</option><option value="أحاديث">الأحاديث النبويّة</option><option value="تحفيظ">التحفيظ</option><option value="عامّ">عامّ</option></select></div>
          </div>
          <div class="ha-field"><label>العنوان</label><input id="fcTitle" class="ha-gate-input" placeholder="مثال: أحكام النون الساكنة والتنوين" /></div>
          <div class="ha-field"><label>النصّ (يُقرأ صوتيًّا تلقائيًّا للطلبة المكفوفين)</label><textarea id="fcBody" class="ha-textarea" placeholder="اكتب النصّ الدينيّ أو الدرس الصوتيّ هنا..."></textarea></div>
          <div class="ha-field"><label>رابط ملفّ مرفق (اختياريّ)</label><input id="fcUrl" class="ha-gate-input" dir="ltr" placeholder="https://..." /></div>
          <button type="button" class="ha-gate-btn" id="fcSaveBtn">حفظ ونشر في القسم المجّانيّ</button>
        </div>
        ${fList}
      `;

      document.getElementById("fcSaveBtn").addEventListener("click", async () => {
        const title = document.getElementById("fcTitle").value.trim();
        if (!title) { alert("أدخل العنوان أوّلًا."); return; }
        await fetch(`${WORKER_BASE}/api/staff/free-content/save`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            category: document.getElementById("fcCat").value,
            subcategory: document.getElementById("fcSub").value,
            title,
            bodyText: document.getElementById("fcBody").value.trim(),
            fileUrl: document.getElementById("fcUrl").value.trim()
          })
        });
        loadStaffDashboard();
      });

      bodyEl.querySelectorAll("[data-del-fcontent]").forEach((b) => {
        b.addEventListener("click", async () => {
          if (!confirm("حذف هذا المحتوى؟")) return;
          await fetch(`${WORKER_BASE}/api/staff/free-content/delete`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id: Number(b.getAttribute("data-del-fcontent")) })
          });
          loadStaffDashboard();
        });
      });
    }
  }

  staffModal.addEventListener("click", function (e) {
    if (e.target.id === "haStaffCloseBtn" || e.target === staffModal) {
      closeStaffModal();
      return;
    }
    const tab = e.target.closest("[data-stab]");
    if (tab) {
      staffCurrentTab = tab.getAttribute("data-stab");
      staffModal.querySelectorAll("[data-stab]").forEach((b) => b.classList.toggle("active", b === tab));
      renderStaffTab();
    }
  });

  // =====================================================================
  // رافع مرفقات المقرّرات (PDF • صور • ملفّات صوتيّة • تسجيل مباشر • روابط)
  // =====================================================================
  const attachModal = document.createElement("div");
  attachModal.id = "haAttachModal";
  attachModal.className = "hidden";
  attachModal.innerHTML = `
    <div class="ha-diag-box" style="max-width:740px;">
      <div class="ha-diag-head">
        <h3 id="haAttModalTitle">📎 مرفقات وصوتيّات المقرّر</h3>
        <button type="button" class="ha-diag-close" id="haAttCloseBtn">إغلاق ✕</button>
      </div>
      <div class="ha-diag-tabs" id="haAttTabs">
        <button type="button" class="ha-diag-tab active" data-atab="record">🎙️ تسجيل مباشر</button>
        <button type="button" class="ha-diag-tab" data-atab="pdf">📄 PDF</button>
        <button type="button" class="ha-diag-tab" data-atab="image">🖼️ صور</button>
        <button type="button" class="ha-diag-tab" data-atab="video">🎬 فيديو</button>
        <button type="button" class="ha-diag-tab" data-atab="audio">🎧 صوت / رابط</button>
        <button type="button" class="ha-diag-tab" data-atab="code">💻 كود المقرّر</button>
        <button type="button" class="ha-diag-tab" data-atab="profs">👨‍🏫 الدكاترة</button>
      </div>
      <div class="ha-field" id="haAttProfWrap" style="display:none;margin-bottom:8px;">
        <label for="haAttProfSelect">👨‍🏫 ربط المرفق بدكتور / أستاذ محدّد (اختياريّ):</label>
        <select id="haAttProfSelect" class="ha-select"><option value="">— عامّ للمقرّر كاملًا —</option></select>
      </div>
      <div id="haAttFormArea"></div>
      <div class="ha-up-prog-wrap" id="haAttProgWrap"><div class="ha-up-prog-fill" id="haAttProgFill"></div></div>
      <div id="haAttMsg" class="ha-gate-msg"></div>
      <div style="border-top:1px dashed #DFD0BD;margin-top:14px;padding-top:12px;">
        <div style="font-weight:800;color:#4A1220;margin-bottom:8px;">📂 المرفقات المرفوعة حاليًّا في هذا المقرّر:</div>
        <div id="haAttExistingList" style="color:#5F474C;font-size:0.86rem;">جارٍ التحميل...</div>
      </div>
    </div>
  `;

  let attCtx = { courseId: "", courseTitle: "", tab: "record", onChanged: null };
  let recState = {
    recorder: null,
    stream: null,
    chunks: [],
    blob: null,
    blobUrl: "",
    mimeType: "",
    timerId: null,
    elapsedSec: 0,
    paused: false,
    audioCtx: null,
    rafId: null
  };

  function fmtBytes(b) {
    const n = Number(b || 0);
    if (n < 1024) return n + " B";
    if (n < 1024 * 1024) return (n / 1024).toFixed(1) + " KB";
    return (n / (1024 * 1024)).toFixed(2) + " MB";
  }

  function fmtMMSS(sec) {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return String(m).padStart(2, "0") + ":" + String(r).padStart(2, "0");
  }

  function bytesToBase64(u8) {
    let bin = "";
    const step = 8192;
    for (let i = 0; i < u8.length; i += step) {
      bin += String.fromCharCode.apply(null, u8.subarray(i, Math.min(i + step, u8.length)));
    }
    return btoa(bin);
  }

  function compressImageFile(file) {
    return new Promise((resolve) => {
      if (!file || !String(file.type || "").startsWith("image/") || file.type === "image/gif") {
        resolve({ blob: file, mimeType: file.type || "image/jpeg", fileName: file.name || "image.jpg" });
        return;
      }
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        try {
          const maxDim = 1600;
          let w = img.naturalWidth || img.width;
          let h = img.naturalHeight || img.height;
          if (w > maxDim || h > maxDim) {
            if (w >= h) { h = Math.round((h * maxDim) / w); w = maxDim; }
            else { w = Math.round((w * maxDim) / h); h = maxDim; }
          }
          const canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, w, h);
          canvas.toBlob((outBlob) => {
            URL.revokeObjectURL(url);
            if (outBlob && outBlob.size < file.size) {
              const outName = (file.name || "image").replace(/\.[^.]+$/, "") + ".webp";
              resolve({ blob: outBlob, mimeType: outBlob.type || "image/webp", fileName: outName });
            } else {
              resolve({ blob: file, mimeType: file.type || "image/jpeg", fileName: file.name || "image.jpg" });
            }
          }, "image/webp", 0.82);
        } catch (_) {
          URL.revokeObjectURL(url);
          resolve({ blob: file, mimeType: file.type || "image/jpeg", fileName: file.name || "image.jpg" });
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        resolve({ blob: file, mimeType: file.type || "image/jpeg", fileName: file.name || "image.jpg" });
      };
      img.src = url;
    });
  }

  function setAttProgress(pct, msgText, cls) {
    const wrap = document.getElementById("haAttProgWrap");
    const fill = document.getElementById("haAttProgFill");
    const msg = document.getElementById("haAttMsg");
    if (wrap && fill) {
      if (pct == null) { wrap.style.display = "none"; fill.style.width = "0%"; }
      else { wrap.style.display = "block"; fill.style.width = Math.min(100, Math.max(0, pct)) + "%"; }
    }
    if (msg && msgText !== undefined) {
      msg.className = "ha-gate-msg" + (cls ? " " + cls : "");
      msg.textContent = msgText;
    }
  }

  function getSelectedAttProfessorId() {
    const el = document.getElementById("haAttProfSelect");
    return el ? String(el.value || "").trim() : "";
  }
  async function loadAttModalProfessors(courseId) {
    const wrap = document.getElementById("haAttProfWrap");
    const sel = document.getElementById("haAttProfSelect");
    if (!wrap || !sel) return;
    try {
      const r = await fetch(`${WORKER_BASE}/api/course/professors?courseId=${encodeURIComponent(courseId)}&t=${Date.now()}`);
      const d = await r.json().catch(() => null);
      const list = (d && d.ok && d.professors) || [];
      if (list.length) {
        wrap.style.display = "block";
        sel.innerHTML = `<option value="">— عامّ للمقرّر كاملًا —</option>` + list.map((p) => `<option value="${escapeHtml(p.id)}">👨‍🏫 ${escapeHtml(p.professor_name)}</option>`).join("");
      } else {
        wrap.style.display = "none";
        sel.innerHTML = `<option value="">— عامّ للمقرّر كاملًا —</option>`;
      }
    } catch (_) { wrap.style.display = "none"; }
  }
  async function uploadAttachmentBlob({ courseId, title, attType, blob, fileName, mimeType, note }) {
    const MAX_BYTES = 14 * 1024 * 1024;
    if (!blob || !blob.size) throw new Error("الملفّ فارغ.");
    if (blob.size > MAX_BYTES) {
      throw new Error("حجم الملفّ (" + fmtBytes(blob.size) + ") يتجاوز الحدّ الأقصى (14 MB). استخدم تبويب «صوت / رابط» لوضع رابط Google Drive.");
    }
    const CHUNK_RAW = 330 * 1024; // مضاعف للعدد 3 لضبط التشفير base64 بدقّة
    const buf = await blob.arrayBuffer();
    const u8 = new Uint8Array(buf);
    const totalChunks = Math.max(1, Math.ceil(u8.length / CHUNK_RAW));

    setAttProgress(5, `جارٍ رفع «${title}» (الجزء 1 من ${totalChunks})...`, "info");
    const firstB64 = bytesToBase64(u8.subarray(0, Math.min(CHUNK_RAW, u8.length)));
    const initRes = await fetch(`${WORKER_BASE}/api/staff/attachments/init`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        courseId, title, attType,
        mimeType: mimeType || blob.type || "application/octet-stream",
        fileName: fileName || "file",
        sizeBytes: u8.length,
        note: note || "",
        professorId: getSelectedAttProfessorId(),
        chunksCount: totalChunks,
        firstChunk: firstB64
      })
    });
    const initData = await initRes.json().catch(() => null);
    if (!initRes.ok || !initData || !initData.ok) {
      throw new Error((initData && initData.error) || "فشل بدء رفع الملفّ.");
    }

    const attId = initData.id;
    try {
      for (let i = 1; i < totalChunks; i++) {
        const start = i * CHUNK_RAW;
        const end = Math.min(start + CHUNK_RAW, u8.length);
        const pct = Math.round(((i + 0.5) / totalChunks) * 100);
        setAttProgress(pct, `جارٍ رفع «${title}» (${pct}% — الجزء ${i + 1} من ${totalChunks})...`, "info");
        const cRes = await fetch(`${WORKER_BASE}/api/staff/attachments/chunk`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            attachmentId: attId,
            chunkIndex: i,
            chunkData: bytesToBase64(u8.subarray(start, end))
          })
        });
        const cData = await cRes.json().catch(() => null);
        if (!cRes.ok || !cData || !cData.ok) {
          throw new Error((cData && cData.error) || "تعذّر رفع أحد أجزاء الملفّ.");
        }
      }
      setAttProgress(100, `✅ تمّ رفع «${title}» وحفظه في المقرّر بنجاح!`, "ok");
      return attId;
    } catch (err) {
      fetch(`${WORKER_BASE}/api/staff/attachments/delete`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: attId })
      }).catch(() => {});
      throw err;
    }
  }

  function cleanupLiveRecorder(keepBlob) {
    if (recState.timerId) { clearInterval(recState.timerId); recState.timerId = null; }
    if (recState.rafId) { cancelAnimationFrame(recState.rafId); recState.rafId = null; }
    if (recState.audioCtx) { try { recState.audioCtx.close(); } catch (_) {} recState.audioCtx = null; }
    if (recState.recorder && recState.recorder.state !== "inactive") {
      try { recState.recorder.stop(); } catch (_) {}
    }
    if (recState.stream) {
      try { recState.stream.getTracks().forEach((t) => t.stop()); } catch (_) {}
      recState.stream = null;
    }
    recState.recorder = null;
    recState.paused = false;
    if (!keepBlob) {
      if (recState.blobUrl) { try { URL.revokeObjectURL(recState.blobUrl); } catch (_) {} }
      recState.blob = null;
      recState.blobUrl = "";
      recState.chunks = [];
      recState.elapsedSec = 0;
    }
  }

  function getBestAudioMime() {
    if (typeof MediaRecorder === "undefined" || !MediaRecorder.isTypeSupported) return "";
    const prefs = ["audio/webm;codecs=opus", "audio/webm", "audio/ogg;codecs=opus", "audio/mp4"];
    for (const m of prefs) {
      try { if (MediaRecorder.isTypeSupported(m)) return m; } catch (_) {}
    }
    return "";
  }

  function renderAttTab() {
    cleanupLiveRecorder(false);
    setAttProgress(null, "");
    const area = document.getElementById("haAttFormArea");
    if (!area) return;

    if (attCtx.tab === "record") {
      area.innerHTML = `
        <div class="ha-field">
          <label for="haRecTitle">عنوان التسجيل الصوتيّ</label>
          <input id="haRecTitle" class="ha-gate-input" placeholder="مثال: شرح صوتيّ — ملاحظات مهمّة على المقرّر" />
        </div>
        <div class="ha-field">
          <label for="haRecNote">ملاحظة مرافقة للطالب (اختياريّ)</label>
          <input id="haRecNote" class="ha-gate-input" placeholder="مثال: استمع لهذا التوجيه قبل حلّ الاختبار" />
        </div>
        <div class="ha-rec-panel">
          <div style="font-size:0.86rem;color:#F3E7D3;">سجّل صوتك مباشرةً من الميكروفون وارفعه فورًا داخل هذا المقرّر</div>
          <div class="ha-rec-timer"><span class="ha-rec-dot" id="haRecDot"></span><span id="haRecClock">00:00</span></div>
          <div class="ha-rec-meter-wrap"><div class="ha-rec-meter-fill" id="haRecMeter"></div></div>
          <div class="ha-rec-actions">
            <button type="button" class="ha-rec-btn start" id="haRecStartBtn">🔴 بدء التسجيل المباشر</button>
            <button type="button" class="ha-rec-btn pause" id="haRecPauseBtn" disabled>⏸️ إيقاف مؤقّت</button>
            <button type="button" class="ha-rec-btn stop" id="haRecStopBtn" disabled>⏹️ إنهاء التسجيل</button>
          </div>
          <div id="haRecPreviewWrap" style="display:none;margin-top:12px;padding-top:10px;border-top:1px dashed rgba(243,217,155,0.4);">
            <audio id="haRecPreviewAudio" controls style="width:100%;margin-bottom:8px;"></audio>
            <div id="haRecSizeInfo" style="font-size:0.8rem;color:#F3D99B;margin-bottom:8px;"></div>
            <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;">
              <button type="button" class="ha-gate-btn" id="haRecUploadBtn" style="width:auto;padding:9px 18px;">⬆️ رفع ونشر التسجيل في المقرّر</button>
              <button type="button" class="ha-rec-btn stop" id="haRecResetBtn">🔄 إعادة التسجيل</button>
            </div>
          </div>
        </div>
      `;

      const startBtn = document.getElementById("haRecStartBtn");
      const pauseBtn = document.getElementById("haRecPauseBtn");
      const stopBtn = document.getElementById("haRecStopBtn");
      const dot = document.getElementById("haRecDot");
      const clock = document.getElementById("haRecClock");
      const meter = document.getElementById("haRecMeter");
      const prevWrap = document.getElementById("haRecPreviewWrap");
      const prevAudio = document.getElementById("haRecPreviewAudio");
      const sizeInfo = document.getElementById("haRecSizeInfo");

      startBtn.addEventListener("click", async () => {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          setAttProgress(null, "المتصفّح لا يدعم التسجيل المباشر أو يتطلّب رابط HTTPS آمن.", "");
          return;
        }
        try {
          cleanupLiveRecorder(false);
          prevWrap.style.display = "none";
          setAttProgress(null, "يرجى السماح بالوصول إلى الميكروفون...", "info");
          const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
          recState.stream = stream;
          const mime = getBestAudioMime();
          recState.mimeType = mime || "audio/webm";
          const opts = mime ? { mimeType: mime, audioBitsPerSecond: 32000 } : { audioBitsPerSecond: 32000 };
          let mr;
          try { mr = new MediaRecorder(stream, opts); } catch (_) { mr = new MediaRecorder(stream); }
          recState.recorder = mr;
          recState.chunks = [];
          recState.elapsedSec = 0;
          recState.paused = false;

          mr.ondataavailable = (ev) => {
            if (ev.data && ev.data.size > 0) recState.chunks.push(ev.data);
          };
          mr.onstop = () => {
            const finalMime = mr.mimeType || recState.mimeType || "audio/webm";
            recState.mimeType = finalMime;
            recState.blob = new Blob(recState.chunks, { type: finalMime });
            if (recState.blobUrl) URL.revokeObjectURL(recState.blobUrl);
            recState.blobUrl = URL.createObjectURL(recState.blob);
            prevAudio.src = recState.blobUrl;
            sizeInfo.textContent = `المدّة: ${fmtMMSS(recState.elapsedSec)} • الحجم: ${fmtBytes(recState.blob.size)}`;
            prevWrap.style.display = "block";
            dot.classList.remove("live");
            meter.style.width = "4%";
            startBtn.disabled = false;
            pauseBtn.disabled = true;
            stopBtn.disabled = true;
            if (recState.stream) { recState.stream.getTracks().forEach((t) => t.stop()); recState.stream = null; }
            setAttProgress(null, "تمّ التسجيل! يمكنك الاستماع إليه ثمّ الضغط على «رفع ونشر التسجيل».", "ok");
          };

          // مؤشّر مستوى الصوت المباشر
          try {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (AudioCtx) {
              const actx = new AudioCtx();
              recState.audioCtx = actx;
              const src = actx.createMediaStreamSource(stream);
              const an = actx.createAnalyser();
              an.fftSize = 256;
              src.connect(an);
              const dataArr = new Uint8Array(an.frequencyBinCount);
              const tickMeter = () => {
                if (!recState.audioCtx) return;
                if (!recState.paused) {
                  an.getByteTimeDomainData(dataArr);
                  let sum = 0;
                  for (let i = 0; i < dataArr.length; i++) {
                    const v = (dataArr[i] - 128) / 128;
                    sum += v * v;
                  }
                  const rms = Math.sqrt(sum / dataArr.length);
                  meter.style.width = Math.min(100, Math.max(5, Math.round(rms * 380))) + "%";
                }
                recState.rafId = requestAnimationFrame(tickMeter);
              };
              tickMeter();
            }
          } catch (_) {}

          mr.start(1000);
          dot.classList.add("live");
          clock.textContent = "00:00";
          recState.timerId = setInterval(() => {
            if (!recState.paused) {
              recState.elapsedSec++;
              clock.textContent = fmtMMSS(recState.elapsedSec);
            }
          }, 1000);

          startBtn.disabled = true;
          pauseBtn.disabled = false;
          pauseBtn.textContent = "⏸️ إيقاف مؤقّت";
          stopBtn.disabled = false;
          setAttProgress(null, "🔴 جارٍ التسجيل الآن...", "info");
        } catch (err) {
          cleanupLiveRecorder(false);
          setAttProgress(null, "تعذّر تشغيل الميكروفون. تأكّد من منح الإذن للمتصفّح: " + (err.message || ""), "");
        }
      });

      pauseBtn.addEventListener("click", () => {
        if (!recState.recorder) return;
        if (recState.recorder.state === "recording") {
          recState.recorder.pause();
          recState.paused = true;
          dot.classList.remove("live");
          pauseBtn.textContent = "▶️ متابعة التسجيل";
          setAttProgress(null, "التسجيل متوقّف مؤقّتًا...", "info");
        } else if (recState.recorder.state === "paused") {
          recState.recorder.resume();
          recState.paused = false;
          dot.classList.add("live");
          pauseBtn.textContent = "⏸️ إيقاف مؤقّت";
          setAttProgress(null, "🔴 جارٍ متابعة التسجيل...", "info");
        }
      });

      stopBtn.addEventListener("click", () => {
        if (recState.timerId) { clearInterval(recState.timerId); recState.timerId = null; }
        if (recState.rafId) { cancelAnimationFrame(recState.rafId); recState.rafId = null; }
        if (recState.audioCtx) { try { recState.audioCtx.close(); } catch (_) {} recState.audioCtx = null; }
        if (recState.recorder && recState.recorder.state !== "inactive") {
          recState.recorder.stop();
        }
      });

      document.getElementById("haRecResetBtn").addEventListener("click", () => {
        cleanupLiveRecorder(false);
        prevWrap.style.display = "none";
        clock.textContent = "00:00";
        setAttProgress(null, "");
      });

      document.getElementById("haRecUploadBtn").addEventListener("click", async function () {
        if (!recState.blob) return;
        const btn = this;
        const title = document.getElementById("haRecTitle").value.trim() || ("تسجيل صوتيّ — " + fmtMMSS(recState.elapsedSec));
        const note = document.getElementById("haRecNote").value.trim();
        const ext = recState.mimeType.includes("mp4") ? "m4a" : (recState.mimeType.includes("ogg") ? "ogg" : "webm");
        btn.disabled = true;
        try {
          await uploadAttachmentBlob({
            courseId: attCtx.courseId,
            title,
            attType: "recording",
            blob: recState.blob,
            fileName: "recording-" + Date.now() + "." + ext,
            mimeType: recState.mimeType || "audio/webm",
            note
          });
          cleanupLiveRecorder(false);
          prevWrap.style.display = "none";
          document.getElementById("haRecTitle").value = "";
          document.getElementById("haRecNote").value = "";
          clock.textContent = "00:00";
          loadAttExistingList();
          if (typeof attCtx.onChanged === "function") attCtx.onChanged();
        } catch (err) {
          setAttProgress(null, err.message || "فشل رفع التسجيل.", "");
        } finally {
          btn.disabled = false;
        }
      });
      return;
    }

    if (attCtx.tab === "pdf") {
      area.innerHTML = `
        <div class="ha-field">
          <label for="haPdfFile">اختر ملفّ PDF من جهازك (حدّ أقصى 14 MB)</label>
          <input id="haPdfFile" type="file" accept=".pdf,application/pdf" class="ha-gate-input" />
        </div>
        <div class="ha-field">
          <label for="haPdfTitle">عنوان ملفّ PDF</label>
          <input id="haPdfTitle" class="ha-gate-input" placeholder="مثال: ملخّص القواعد + أسئلة دورات PDF" />
        </div>
        <div class="ha-field">
          <label for="haPdfNote">ملاحظة للطالب (اختياريّ)</label>
          <input id="haPdfNote" class="ha-gate-input" placeholder="مثال: يشمل جداول المقارنة كاملةً" />
        </div>
        <button type="button" class="ha-gate-btn" id="haPdfUploadBtn">⬆️ رفع ملفّ PDF إلى المقرّر</button>
      `;
      const fInp = document.getElementById("haPdfFile");
      fInp.addEventListener("change", () => {
        const f = fInp.files && fInp.files[0];
        if (f && !document.getElementById("haPdfTitle").value.trim()) {
          document.getElementById("haPdfTitle").value = f.name.replace(/\.pdf$/i, "");
        }
      });
      document.getElementById("haPdfUploadBtn").addEventListener("click", async function () {
        const f = fInp.files && fInp.files[0];
        if (!f) { setAttProgress(null, "يرجى اختيار ملفّ PDF أوّلًا.", ""); return; }
        const btn = this;
        const title = document.getElementById("haPdfTitle").value.trim() || f.name;
        const note = document.getElementById("haPdfNote").value.trim();
        btn.disabled = true;
        try {
          await uploadAttachmentBlob({
            courseId: attCtx.courseId, title, attType: "pdf",
            blob: f, fileName: f.name, mimeType: "application/pdf", note
          });
          fInp.value = "";
          document.getElementById("haPdfTitle").value = "";
          document.getElementById("haPdfNote").value = "";
          loadAttExistingList();
          if (typeof attCtx.onChanged === "function") attCtx.onChanged();
        } catch (err) {
          setAttProgress(null, err.message || "فشل رفع ملفّ PDF.", "");
        } finally {
          btn.disabled = false;
        }
      });
      return;
    }

    if (attCtx.tab === "image") {
      area.innerHTML = `
        <div class="ha-field">
          <label for="haImgFiles">اختر صورة أو عدّة صور (تُضغط تلقائيًّا لتسريع التصفّح)</label>
          <input id="haImgFiles" type="file" accept="image/*" multiple class="ha-gate-input" />
        </div>
        <div class="ha-field">
          <label for="haImgTitle">عنوان الصورة / المجموعة</label>
          <input id="haImgTitle" class="ha-gate-input" placeholder="مثال: لوحة توضيحيّة / صورة السبّورة" />
        </div>
        <div class="ha-field">
          <label for="haImgNote">ملاحظة للطالب (اختياريّ)</label>
          <input id="haImgNote" class="ha-gate-input" placeholder="مثال: اضغط على الصورة لتكبيرها" />
        </div>
        <button type="button" class="ha-gate-btn" id="haImgUploadBtn">⬆️ رفع الصور إلى المقرّر</button>
      `;
      const fInp = document.getElementById("haImgFiles");
      document.getElementById("haImgUploadBtn").addEventListener("click", async function () {
        const files = Array.from(fInp.files || []);
        if (!files.length) { setAttProgress(null, "يرجى اختيار صورة واحدة على الأقلّ.", ""); return; }
        const btn = this;
        const baseTitle = document.getElementById("haImgTitle").value.trim();
        const note = document.getElementById("haImgNote").value.trim();
        btn.disabled = true;
        try {
          for (let i = 0; i < files.length; i++) {
            const rawF = files[i];
            const t = baseTitle
              ? (files.length > 1 ? `${baseTitle} (${i + 1})` : baseTitle)
              : rawF.name.replace(/\.[^.]+$/, "");
            setAttProgress(5, `جارٍ ضغط وتجهيز الصورة ${i + 1} من ${files.length}...`, "info");
            const comp = await compressImageFile(rawF);
            await uploadAttachmentBlob({
              courseId: attCtx.courseId, title: t, attType: "image",
              blob: comp.blob, fileName: comp.fileName, mimeType: comp.mimeType, note
            });
          }
          fInp.value = "";
          document.getElementById("haImgTitle").value = "";
          document.getElementById("haImgNote").value = "";
          loadAttExistingList();
          if (typeof attCtx.onChanged === "function") attCtx.onChanged();
        } catch (err) {
          setAttProgress(null, err.message || "فشل رفع الصورة.", "");
        } finally {
          btn.disabled = false;
        }
      });
      return;
    }

    if (attCtx.tab === "audio") {
      area.innerHTML = `
        <div class="ha-field">
          <label for="haAudFile">رفع ملفّ صوتيّ جاهز من جهازك (MP3 / M4A / WAV / OGG — حدّ أقصى 14 MB)</label>
          <input id="haAudFile" type="file" accept="audio/*,.mp3,.m4a,.wav,.ogg,.aac,.webm" class="ha-gate-input" />
        </div>
        <div style="text-align:center;font-size:0.8rem;color:#7D5813;font-weight:700;margin:6px 0;">— أو أضف رابطًا خارجيًّا (Google Drive / تيلغرام / يوتيوب) للملفّات الكبيرة —</div>
        <div class="ha-field">
          <label for="haExtUrl">رابط خارجيّ (اختياريّ إذا لم ترفع ملفًّا أعلاه)</label>
          <input id="haExtUrl" type="url" dir="ltr" class="ha-gate-input" placeholder="https://drive.google.com/..." />
        </div>
        <div class="ha-field">
          <label for="haAudTitle">العنوان</label>
          <input id="haAudTitle" class="ha-gate-input" placeholder="مثال: تسجيل الدرس الأوّل الصوتيّ" />
        </div>
        <div class="ha-field">
          <label for="haAudNote">ملاحظة للطالب (اختياريّ)</label>
          <input id="haAudNote" class="ha-gate-input" placeholder="وصف مختصر..." />
        </div>
        <button type="button" class="ha-gate-btn" id="haAudUploadBtn">⬆️ حفظ ونشر في المقرّر</button>
      `;
      const fInp = document.getElementById("haAudFile");
      fInp.addEventListener("change", () => {
        const f = fInp.files && fInp.files[0];
        if (f && !document.getElementById("haAudTitle").value.trim()) {
          document.getElementById("haAudTitle").value = f.name.replace(/\.[^.]+$/, "");
        }
      });
      document.getElementById("haAudUploadBtn").addEventListener("click", async function () {
        const f = fInp.files && fInp.files[0];
        const extUrl = document.getElementById("haExtUrl").value.trim();
        const title = document.getElementById("haAudTitle").value.trim() || (f ? f.name : "");
        const note = document.getElementById("haAudNote").value.trim();
        if (!f && !extUrl) { setAttProgress(null, "يرجى اختيار ملفّ صوتيّ أو إدخال رابط خارجيّ.", ""); return; }
        if (!title) { setAttProgress(null, "يرجى إدخال عنوان المرفق.", ""); return; }
        const btn = this;
        btn.disabled = true;
        try {
          if (f) {
            await uploadAttachmentBlob({
              courseId: attCtx.courseId, title, attType: "audio",
              blob: f, fileName: f.name, mimeType: f.type || "audio/mpeg", note
            });
          } else {
            setAttProgress(50, "جارٍ حفظ الرابط...", "info");
            const r = await fetch(`${WORKER_BASE}/api/staff/attachments/init`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                courseId: attCtx.courseId, title, attType: "link",
                externalUrl: extUrl, note, professorId: getSelectedAttProfessorId(), chunksCount: 0
              })
            });
            const d = await r.json().catch(() => null);
            if (!r.ok || !d || !d.ok) throw new Error((d && d.error) || "فشل حفظ الرابط.");
            setAttProgress(100, "✅ تمّ حفظ الرابط في المقرّر بنجاح!", "ok");
          }
          fInp.value = "";
          document.getElementById("haExtUrl").value = "";
          document.getElementById("haAudTitle").value = "";
          document.getElementById("haAudNote").value = "";
          loadAttExistingList();
          if (typeof attCtx.onChanged === "function") attCtx.onChanged();
        } catch (err) {
          setAttProgress(null, err.message || "فشل الحفظ.", "");
        } finally {
          btn.disabled = false;
        }
      });
      return;
    }

    if (attCtx.tab === "video") {
      area.innerHTML = `
        <div class="ha-field">
          <label for="haVidFile">رفع مقطع فيديو قصير (MP4 / WebM — حدّ أقصى 14 MB)</label>
          <input id="haVidFile" type="file" accept="video/*" class="ha-gate-input" />
        </div>
        <div style="text-align:center;font-size:0.8rem;color:#7D5813;font-weight:700;margin:6px 0;">— أو رابط فيديو (YouTube / Google Drive) للمحاضرات الطويلة —</div>
        <div class="ha-field">
          <label for="haVidUrl">رابط الفيديو (اختياريّ)</label>
          <input id="haVidUrl" type="url" dir="ltr" class="ha-gate-input" placeholder="https://..." />
        </div>
        <div class="ha-field"><label for="haVidTitle">عنوان الفيديو</label><input id="haVidTitle" class="ha-gate-input" placeholder="مثال: المحاضرة الأولى فيديو" /></div>
        <button type="button" class="ha-gate-btn" id="haVidUploadBtn">⬆️ حفظ ونشر الفيديو</button>
      `;
      document.getElementById("haVidUploadBtn").addEventListener("click", async function () {
        const f = document.getElementById("haVidFile").files && document.getElementById("haVidFile").files[0];
        const extUrl = document.getElementById("haVidUrl").value.trim();
        const title = document.getElementById("haVidTitle").value.trim() || (f ? f.name : "فيديو تعليميّ");
        if (!f && !extUrl) { setAttProgress(null, "اختر ملفّ فيديو أو أدخل رابطًا.", ""); return; }
        this.disabled = true;
        try {
          if (f) {
            await uploadAttachmentBlob({ courseId: attCtx.courseId, title, attType: "video", blob: f, fileName: f.name, mimeType: f.type || "video/mp4", note: "" });
          } else {
            const r = await fetch(`${WORKER_BASE}/api/staff/attachments/init`, {
              method: "POST", headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ courseId: attCtx.courseId, title, attType: "video", externalUrl: extUrl, professorId: getSelectedAttProfessorId(), chunksCount: 0 })
            });
            const d = await r.json().catch(() => null);
            if (!r.ok || !d || !d.ok) throw new Error((d && d.error) || "فشل الحفظ.");
            setAttProgress(100, "✅ تمّ نشر الفيديو بنجاح!", "ok");
          }
          loadAttExistingList();
          if (typeof attCtx.onChanged === "function") attCtx.onChanged();
        } catch (err) { setAttProgress(null, err.message || "فشل رفع الفيديو.", ""); }
        finally { this.disabled = false; }
      });
      return;
    }

    if (attCtx.tab === "code") {
      let quickPayload = "";
      area.innerHTML = `
        <div class="ha-field">
          <label>رفع ملفّ كود المقرّر (.js أو .json) مباشرةً لهذا القسم</label>
          <input id="haDirectCodeFile" type="file" accept=".js,.json" class="ha-gate-input" />
        </div>
        <div class="ha-field">
          <label>اسم الدكتور / الأستاذ (اختياريّ — لربط الملفّ بدكتور محدّد)</label>
          <input id="haDirectProfSlug" class="ha-gate-input" placeholder="اتركه فارغًا للمقرّر الأساسيّ، أو اكتب اسم الدكتور" />
        </div>
        <button type="button" class="ha-gate-btn" id="haDirectCodeSaveBtn">⬆️ حفظ وتفعيل الكود في هذا القسم</button>
      `;
      document.getElementById("haDirectCodeFile").addEventListener("change", (e) => {
        const f = e.target.files && e.target.files[0];
        if (!f) return;
        const rd = new FileReader();
        rd.onload = () => {
          try {
            const parsed = parseCourseFileTextStaff(rd.result, f.name);
            quickPayload = JSON.stringify(parsed.obj);
            setAttProgress(null, "✅ الملفّ جاهز للحفظ.", "ok");
          } catch (err) { setAttProgress(null, err.message || "خطأ في الملفّ.", ""); }
        };
        rd.readAsText(f, "UTF-8");
      });
      document.getElementById("haDirectCodeSaveBtn").addEventListener("click", async function () {
        if (!quickPayload) { setAttProgress(null, "اختر ملفّ .js أو .json أوّلًا.", ""); return; }
        this.disabled = true;
        try {
          const profName = document.getElementById("haDirectProfSlug").value.trim();
          let targetCid = attCtx.courseId;
          if (profName) {
            const pr = await fetch(`${WORKER_BASE}/api/staff/professors/save`, {
              method: "POST", headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ courseId: attCtx.courseId, professorName: profName })
            });
            const pd = await pr.json().catch(() => null);
            if (pd && pd.ok && pd.id) targetCid = `${attCtx.courseId}__${pd.id}`;
          }
          const r = await fetch(`${WORKER_BASE}/api/staff/course/save`, {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ courseId: targetCid, payload: quickPayload, title: profName ? `${attCtx.courseTitle} — ${profName}` : attCtx.courseTitle, price: 0, accessMode: "paid", preserveSettings: true })
          });
          const out = await r.json().catch(() => null);
          if (out && out.ok) {
            setAttProgress(100, "✅ تمّ حفظ وتفعيل كود المقرّر بنجاح!", "ok");
            if (typeof attCtx.onChanged === "function") attCtx.onChanged();
          } else setAttProgress(null, (out && out.error) || "فشل الحفظ.", "");
        } finally { this.disabled = false; }
      });
      return;
    }

    if (attCtx.tab === "profs") {
      area.innerHTML = `
        <div class="ha-field">
          <label>إضافة دكتور / أستاذ جديد لهذه المادّة (مثال: د. فلان — الأدب الجاهليّ)</label>
          <div style="display:flex;gap:6px;">
            <input id="haNewProfName" class="ha-gate-input" placeholder="اكتب اسم الدكتور أو الأستاذ..." />
            <button type="button" class="ha-staff-btn-sm ok" id="haAddProfBtn" style="white-space:nowrap;">+ إضافة</button>
          </div>
        </div>
        <div id="haProfListBox" style="font-size:0.84rem;color:#5F474C;">جارٍ تحميل قائمة الدكاترة...</div>
      `;
      const loadProfs = async () => {
        const box = document.getElementById("haProfListBox");
        if (!box) return;
        const r = await fetch(`${WORKER_BASE}/api/course/professors?courseId=${encodeURIComponent(attCtx.courseId)}&t=${Date.now()}`);
        const d = await r.json().catch(() => null);
        const list = (d && d.ok && d.professors) || [];
        box.innerHTML = list.length ? list.map((p) => `
          <div class="ha-staff-card" style="display:flex;justify-content:space-between;align-items:center;padding:8px 10px;">
            <strong>👨‍🏫 ${escapeHtml(p.professor_name)}</strong>
            <button type="button" class="ha-staff-btn-sm del" data-del-prof="${escapeHtml(p.id)}">🗑️ حذف</button>
          </div>
        `).join("") : `<div>لا يوجد دكاترة مضافون لهذه المادّة بعد.</div>`;
        box.querySelectorAll("[data-del-prof]").forEach((b) => {
          b.addEventListener("click", async () => {
            if (!confirm("حذف هذا الدكتور؟")) return;
            await fetch(`${WORKER_BASE}/api/staff/professors/delete`, {
              method: "POST", headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ id: b.getAttribute("data-del-prof") })
            });
            loadProfs();
          });
        });
      };
      loadProfs();
      document.getElementById("haAddProfBtn").addEventListener("click", async () => {
        const name = document.getElementById("haNewProfName").value.trim();
        if (!name) return;
        await fetch(`${WORKER_BASE}/api/staff/professors/save`, {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ courseId: attCtx.courseId, professorName: name })
        });
        document.getElementById("haNewProfName").value = "";
        loadProfs();
      });
    }
  }

  async function loadAttExistingList() {
    const box = document.getElementById("haAttExistingList");
    if (!box || !attCtx.courseId) return;
    box.innerHTML = "جارٍ التحميل...";
    try {
      const res = await fetch(`${WORKER_BASE}/api/course/attachments?courseId=${encodeURIComponent(attCtx.courseId)}&t=${Date.now()}`);
      const data = await res.json().catch(() => null);
      const list = (data && data.ok && Array.isArray(data.attachments)) ? data.attachments : [];
      if (!list.length) {
        box.innerHTML = `<div style="text-align:center;padding:10px;color:#5F474C;">لا توجد مرفقات مرفوعة لهذا المقرّر بعد.</div>`;
        return;
      }
      const iconMap = { pdf: "📄", image: "🖼️", audio: "🎧", recording: "🎙️", video: "🎬", link: "🔗" };
      box.innerHTML = list.map((it) => `
        <div class="ha-staff-card" style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;padding:9px 11px;">
          <div>
            <strong>${iconMap[it.att_type] || "📎"} ${escapeHtml(it.title)}</strong>
            <div style="font-size:0.76rem;color:#5F474C;">
              ${it.size_bytes ? fmtBytes(it.size_bytes) + " • " : ""}${escapeHtml(String(it.created_at || "").slice(0, 10))}
              ${it.note ? " — " + escapeHtml(it.note) : ""}
            </div>
          </div>
          <button type="button" class="ha-staff-btn-sm del" data-del-att="${escapeHtml(it.id)}">🗑️ حذف</button>
        </div>
      `).join("");

      box.querySelectorAll("[data-del-att]").forEach((b) => {
        b.addEventListener("click", async () => {
          if (!confirm("حذف هذا المرفق نهائيًّا من المقرّر؟")) return;
          const r = await fetch(`${WORKER_BASE}/api/staff/attachments/delete`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id: b.getAttribute("data-del-att") })
          });
          const out = await r.json().catch(() => null);
          if (out && out.ok) {
            loadAttExistingList();
            if (typeof attCtx.onChanged === "function") attCtx.onChanged();
          } else {
            alert((out && out.error) || "تعذّر الحذف.");
          }
        });
      });
    } catch (_) {
      box.innerHTML = `<div style="color:#8E1F32;">تعذّر تحميل المرفقات (تأكّد من نشر التحديث الجديد لـ worker.js).</div>`;
    }
  }

  function openAttachmentsUploader(courseId, courseTitle, onChanged) {
    if (!isStaffSession()) {
      alert("هذه الميزة مخصّصة للأستاذ والإدارة فقط.");
      return;
    }
    attCtx = { courseId: String(courseId || "").trim(), courseTitle: String(courseTitle || courseId || "").trim(), tab: "record", onChanged: onChanged || null };
    if (!attachModal.parentNode) document.body.appendChild(attachModal);
    document.getElementById("haAttModalTitle").textContent = "📎 رفع مرفق / تسجيل — " + attCtx.courseTitle;
    attachModal.classList.remove("hidden");
    document.body.style.overflow = "hidden";
    attachModal.querySelectorAll("[data-atab]").forEach((b) => b.classList.toggle("active", b.getAttribute("data-atab") === "record"));
    renderAttTab();
    loadAttExistingList();
    loadAttModalProfessors(attCtx.courseId);
  }

  function closeAttachmentsUploader() {
    cleanupLiveRecorder(false);
    attachModal.classList.add("hidden");
    document.body.style.overflow = "";
  }

  attachModal.addEventListener("click", (e) => {
    if (e.target.id === "haAttCloseBtn" || e.target === attachModal) {
      closeAttachmentsUploader();
      return;
    }
    const tab = e.target.closest("[data-atab]");
    if (tab) {
      attCtx.tab = tab.getAttribute("data-atab");
      attachModal.querySelectorAll("[data-atab]").forEach((b) => b.classList.toggle("active", b === tab));
      renderAttTab();
    }
  });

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

      // الحفاظ على مفتاح المدير العامّ كما أُدخل ليصلح لطلبات /api/staff/*
      const storedCode = data.code === "SUPER-ADMIN" ? rawClean : (data.code || rawClean.toUpperCase());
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
