/*
 * لوحة التحكّم المدمجة + رافع المرفقات ومسجّل الصوت المباشر (staff-panel.js)
 * تُحمَّل تلقائيًّا عند الطلب (Lazy Loading) للمدير العامّ والأساتذة والمشرفين فقط لتسريع المنصّة على الطلّاب.
 */
(function () {
  "use strict";

  const ctx = window.__HA_STAFF_CTX__;
  if (!ctx) {
    console.error("staff-panel.js requires auth.js to load first.");
    return;
  }

  const {
    WORKER_BASE,
    THEME_PRESETS,
    KNOWN_COURSE_CATALOG,
    parseSelectedSubjects,
    escapeHtml,
    fmtNum,
    isStaffSession,
    applyTenantBranding,
    applyTenantThemeColors
  } = ctx;

  if (!document.getElementById("haStaffPanelCss")) {
    const st = document.createElement("style");
    st.id = "haStaffPanelCss";
    st.textContent = `
      #haStaffModal {
        position: fixed; inset: 0; z-index: 10000; background: rgba(42, 25, 29, 0.65);
        display: flex; align-items: center; justify-content: center; padding: 12px;
        direction: rtl; font-family: "Tajawal", Tahoma, Arial, sans-serif;
      }
      #haStaffModal.hidden { display: none; }
      #haAttachModal {
        position: fixed; inset: 0; z-index: 10002; background: rgba(42, 25, 29, 0.72);
        display: flex; align-items: center; justify-content: center; padding: 12px;
        direction: rtl; font-family: "Tajawal", Tahoma, Arial, sans-serif;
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
      .ha-limit-banner {
        background: #FFFBF4; border: 1.5px solid #DFC38A; border-right: 4px solid #6B1D2F;
        border-radius: 10px; padding: 9px 11px; margin-bottom: 10px; font-size: 0.82rem; color: #4A1220;
        display: flex; flex-wrap: wrap; gap: 8px; justify-content: space-between; align-items: center;
      }
      .ha-preset-nums { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 5px; }
    `;
    document.head.appendChild(st);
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

  function extractJsonObjectSafe(src, startIdx) {
    let depth = 0, inStr = false, escCh = false;
    for (let i = startIdx; i < src.length; i++) {
      const ch = src.charAt(i);
      if (inStr) {
        if (escCh) escCh = false;
        else if (ch === "\\") escCh = true;
        else if (ch === "\"") inStr = false;
      } else {
        if (ch === "\"") inStr = true;
        else if (ch === "{") depth++;
        else if (ch === "}") {
          depth--;
          if (depth === 0) return src.slice(startIdx, i + 1);
        }
      }
    }
    return "";
  }

  function parseCourseFileTextStaff(rawText, fileName) {
    const trimmed = String(rawText || "").replace(/^\uFEFF/, "").trim();
    if (!trimmed) throw new Error("الملفّ فارغ.");
    const fallbackId = String(fileName || "").replace(/\.(js|json)$/i, "").trim();
    if (trimmed.charAt(0) === "{") {
      const obj = JSON.parse(trimmed);
      return { courseId: obj.id || fallbackId, obj };
    }
    const keyMatch = trimmed.match(/PLATFORM_COURSES\s*\[\s*["']([^"']+)["']\s*\]\s*=\s*\{/);
    const detectedId = keyMatch ? keyMatch[1] : "";
    const braceIdx = keyMatch ? (keyMatch.index + keyMatch[0].length - 1) : trimmed.indexOf("{");
    if (braceIdx === -1) throw new Error("صيغة الملفّ غير مدعومة؛ يرجى رفع ملفّ JSON قياسيّ.");
    const jsonSlice = extractJsonObjectSafe(trimmed, braceIdx);
    if (!jsonSlice) throw new Error("تعذّر استخراج بيانات JSON من الملفّ.");
    try {
      const parsed = JSON.parse(jsonSlice);
      return { courseId: parsed.id || detectedId || fallbackId, obj: parsed };
    } catch (_) {
      throw new Error("لأسباب أمنيّة يُقبل ملفّ JSON القياسيّ فقط (مفاتيح مزدوجة الاقتباس دون تنفيذ شيفرة JS).");
    }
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
          msg.textContent = ps.queued ? `✅ تمّ نشر الإشعار وجدولة البثّ بالخلفيّة إلى ${ps.total} جهاز مشترك!` : `✅ تمّ نشر الإشعار وإرساله فوريًّا إلى ${ps.sent} جهازًا (من أصل ${ps.total} مشترك)!`;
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
          ctx.updateActiveTenant(t.tenant_id, updatedTenant);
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
            ${(a.has_cv_pdf || a.cv_pdf_base64) ? `<button type="button" class="ha-staff-btn-sm" data-dl-cv="${a.id}" data-cv-name="${escapeHtml(a.cv_pdf_name || "cv.pdf")}">📄 تحميل السيرة PDF</button>` : ""}
            ${(a.has_payment_proof || a.payment_proof_base64) ? `<button type="button" class="ha-staff-btn-sm" data-view-proof="${a.id}">🧾 معاينة الوصل</button>` : ""}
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

      bodyEl.querySelectorAll("[data-dl-cv]").forEach((b) => {
        b.addEventListener("click", async () => {
          const id = Number(b.getAttribute("data-dl-cv"));
          const fn = b.getAttribute("data-cv-name") || "cv.pdf";
          const origTxt = b.textContent;
          b.disabled = true; b.textContent = "⏳ جارٍ التحميل...";
          try {
            const r = await fetch(`${WORKER_BASE}/api/staff/teacher/attachment?id=${id}&kind=cv`);
            const out = await r.json().catch(() => null);
            if (!r.ok || !out || !out.ok || !out.data) throw new Error((out && out.error) || "تعذّر جلب الملفّ.");
            const aEl = document.createElement("a");
            aEl.href = out.data;
            aEl.download = out.fileName || fn;
            document.body.appendChild(aEl);
            aEl.click();
            aEl.remove();
          } catch (err) {
            alert(err.message || "تعذّر تحميل السيرة الذاتيّة.");
          } finally {
            b.disabled = false; b.textContent = origTxt;
          }
        });
      });

      bodyEl.querySelectorAll("[data-view-proof]").forEach((b) => {
        b.addEventListener("click", async () => {
          const id = Number(b.getAttribute("data-view-proof"));
          const origTxt = b.textContent;
          b.disabled = true; b.textContent = "⏳ جارٍ التحميل...";
          try {
            const r = await fetch(`${WORKER_BASE}/api/staff/teacher/attachment?id=${id}&kind=proof`);
            const out = await r.json().catch(() => null);
            if (!r.ok || !out || !out.ok || !out.data) throw new Error((out && out.error) || "تعذّر جلب الوصل.");
            const ov = document.createElement("div");
            ov.style.cssText = "position:fixed;inset:0;z-index:10095;background:rgba(24,14,17,0.88);display:flex;flex-direction:column;align-items:center;justify-content:center;padding:16px;cursor:zoom-out;";
            const im = document.createElement("img");
            im.src = out.data;
            im.alt = "إشعار الدفع";
            im.style.cssText = "max-width:95vw;max-height:84vh;border-radius:12px;background:#fff;padding:6px;";
            const cap = document.createElement("div");
            cap.textContent = "إشعار الدفع (اضغط في أيّ مكان للإغلاق)";
            cap.style.cssText = "color:#FFF6E6;margin-top:10px;font-weight:700;font-size:0.9rem;";
            ov.appendChild(im);
            ov.appendChild(cap);
            ov.addEventListener("click", () => ov.remove());
            document.body.appendChild(ov);
          } catch (err) {
            alert(err.message || "تعذّر معاينة الوصل.");
          } finally {
            b.disabled = false; b.textContent = origTxt;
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
            <input id="mainApkUrlInp" class="ha-gate-input" dir="ltr" value="${escapeHtml(d.apkUrl || ctx.getAppSettings().apkUrl)}" placeholder="https://.../HassanPlatform.apk" />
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
          ctx.setAppSettings({ apkUrl: apk, iosEnabled: iosEn, iosUrl: iosU });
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


  window.__HA_STAFF_PANEL__ = {
    ready: true,
    openStaffModal,
    openAttachmentsUploader,
  };
})();
