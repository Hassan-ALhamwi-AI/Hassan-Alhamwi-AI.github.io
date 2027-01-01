(function () {
  "use strict";

  const WORKER_BASE = (
    (window.PLATFORM_CATALOG && window.PLATFORM_CATALOG.workerUrl) ||
    "https://long-dream-8fc1.hassan23121998.workers.dev"
  ).replace(/\/+$/, "");
  const APP_VERSION = "2.1.0";
  const CODE_KEY = "ha_access_code";
  const DEV_KEY = "ha_device_id";
  const DARK_KEY = "HA_DARK_MODE";

  function safeGet(store, key, fb = "") {
    try { return store.getItem(key) || fb; } catch (_) { return fb; }
  }
  function safeSet(store, key, val) {
    try { store.setItem(key, String(val)); } catch (_) {}
  }

  function esc(s) {
    return String(s ?? "").replace(/[&<>"']/g, (m) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[m]));
  }

  function fmtDaysAr(n) {
    const d = Math.max(0, Math.floor(Number(n) || 0));
    if (d === 0) return "اليوم";
    if (d === 1) return "يوم واحد";
    if (d === 2) return "يومَين";
    if (d >= 3 && d <= 10) return `${d} أيّام`;
    return `${d} يومًا`;
  }

  function getDeviceId() {
    let id = safeGet(localStorage, DEV_KEY, "");
    if (!id) {
      id = (window.crypto && crypto.randomUUID)
        ? crypto.randomUUID()
        : "dev-" + Math.random().toString(36).slice(2, 10) + "-" + Date.now().toString(36);
      safeSet(localStorage, DEV_KEY, id);
    }
    return id;
  }

  function apiFetch(path, options = {}) {
    const code = safeGet(localStorage, CODE_KEY, "");
    const headers = Object.assign({ "X-Access-Code": code, "X-Device-Id": getDeviceId() }, options.headers || {});
    return fetch(WORKER_BASE + path, Object.assign({ cache: "no-store" }, options, { headers }));
  }

  function showToast(msg, type = "ok") {
    const old = document.getElementById("haf-toast");
    if (old) old.remove();
    const t = document.createElement("div");
    t.id = "haf-toast";
    t.className = "haf-toast " + type;
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(() => {
      t.classList.add("hide");
      setTimeout(() => { if (t.parentNode) t.remove(); }, 300);
    }, 2600);
  }

  function makeModalClosable(bg) {
    const close = () => {
      if (bg && bg.parentNode) bg.remove();
      document.removeEventListener("keydown", onKey);
    };
    const onKey = (e) => {
      if (e.key === "Escape") close();
    };
    bg.addEventListener("click", (e) => { if (e.target === bg) close(); });
    document.addEventListener("keydown", onKey);
    return close;
  }

  function injectStyles() {
    if (document.getElementById("ha-feat-css")) return;
    const st = document.createElement("style");
    st.id = "ha-feat-css";
    st.textContent = `
      @keyframes hafFadeIn { from { opacity: 0; } to { opacity: 1; } }
      @keyframes hafSlideUp { from { opacity: 0; transform: translateY(16px) scale(.98); } to { opacity: 1; transform: translateY(0) scale(1); } }

      .haf-dock{position:fixed;bottom:84px;left:16px;z-index:9950;display:flex;flex-direction:column;gap:8px;align-items:flex-start;}
      .haf-fab{border:1px solid rgba(255,255,255,.28);background:linear-gradient(135deg,var(--burgundy, #6B1D2F),var(--burgundy-dark, #4A1220));color:#fff;padding:9px 14px;border-radius:99px;font-weight:800;font-size:.82rem;cursor:pointer;box-shadow:0 6px 18px rgba(74,18,32,.3);display:inline-flex;align-items:center;gap:7px;font-family:inherit;transition:transform .2s ease,box-shadow .2s ease,filter .2s ease;}
      .haf-fab:hover{transform:translateY(-2px);box-shadow:0 8px 22px rgba(74,18,32,.38);filter:brightness(1.06);}
      .haf-fab:active{transform:translateY(0) scale(.97);}
      .haf-fab.tools{background:linear-gradient(135deg,#1E7E4A,#145A34);}
      .haf-fab.dark{background:linear-gradient(135deg,#3B2C30,#24191C);padding:9px 12px;}

      .haf-ann{background:linear-gradient(90deg,#FFF8E1,#FFF3CD);color:#6D4C00;border-bottom:1px solid #FFE082;padding:8px 14px;text-align:center;font-size:.86rem;font-weight:700;position:relative;z-index:9940;}
      .haf-exp{background:#FFF3CD;color:#856404;border-bottom:1px solid #FFEEBA;padding:8px 14px;text-align:center;font-size:.84rem;font-weight:700;position:relative;z-index:9940;}
      .haf-wm{position:fixed;inset:0;pointer-events:none;z-index:99999;overflow:hidden;opacity:.11;display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(4,1fr);align-items:center;justify-items:center;}
      .haf-wm span{transform:rotate(-24deg);font-size:.92rem;font-weight:800;color:var(--burgundy-dark, #4A1220);white-space:nowrap;user-select:none;}

      .haf-bg{position:fixed;inset:0;z-index:10050;background:rgba(25,8,14,.62);backdrop-filter:blur(5px);display:flex;align-items:center;justify-content:center;padding:14px;animation:hafFadeIn .2s ease;}
      .haf-box{background:var(--card-bg, #FBF7F0);color:var(--ink, #2B1E21);border:1px solid var(--border, #DFD0BD);border-radius:18px;width:100%;max-width:600px;max-height:88vh;overflow:auto;padding:18px;box-shadow:0 20px 48px rgba(0,0,0,.32);direction:rtl;font-family:inherit;animation:hafSlideUp .24s ease;}
      .haf-hdr{display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid var(--border, #E6D9C7);padding-bottom:12px;margin-bottom:14px;}
      .haf-hdr strong{font-size:1.02rem;color:var(--burgundy, #6B1D2F);}

      .haf-tabs{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:14px;}
      .haf-tab{flex:1;min-width:92px;border:1px solid var(--border, #DFD0BD);background:var(--card-bg, #fff);color:var(--ink, #4A1220);padding:8px 10px;border-radius:11px;cursor:pointer;font-weight:700;font-size:.8rem;transition:all .18s ease;}
      .haf-tab:hover{border-color:var(--gold, #B8862D);}
      .haf-tab.active{background:linear-gradient(135deg,var(--burgundy, #6B1D2F),var(--burgundy-dark, #4A1220));color:#fff;border-color:var(--burgundy, #6B1D2F);box-shadow:0 4px 12px rgba(107,29,47,.25);}

      .haf-card{background:var(--beige-surface, #fff);border:1px solid var(--border, #E6D9C7);border-radius:13px;padding:12px 14px;margin-bottom:10px;box-shadow:0 2px 8px rgba(74,18,32,.04);transition:border-color .2s ease;}
      .haf-card:hover{border-color:#C9B090;}
      .haf-inp,.haf-txt{width:100%;padding:9px 11px;border:1px solid var(--border, #DFD0BD);border-radius:10px;font-size:.9rem;margin:4px 0 9px;box-sizing:border-box;background:var(--card-bg, #FFFDF9);color:var(--ink, #2B1E21);font-family:inherit;transition:border-color .2s,box-shadow .2s;}
      .haf-inp:focus,.haf-txt:focus{outline:none;border-color:var(--gold, #B8862D);box-shadow:0 0 0 3px rgba(184,134,45,.15);}

      .haf-btn{border:none;background:var(--burgundy, #6B1D2F);color:#fff;padding:8px 14px;border-radius:10px;font-weight:700;font-size:.84rem;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center;justify-content:center;gap:6px;font-family:inherit;transition:transform .15s,opacity .15s,background .15s;}
      .haf-btn:hover{opacity:.93;transform:translateY(-1px);}
      .haf-btn:disabled{opacity:.55;cursor:not-allowed;transform:none;}
      .haf-btn.ok{background:#1E7E4A;} .haf-btn.del{background:#B4232C;} .haf-btn.sec{background:var(--beige-surface, #EDE2D3);color:var(--ink, #2B1E21);} .haf-btn.sm{padding:5px 10px;font-size:.76rem;}

      .haf-out{margin-top:10px;white-space:pre-wrap;font-size:.87rem;line-height:1.75;background:var(--card-bg, #FBF7F0);border:1px solid var(--border, #E6D9C7);border-radius:10px;padding:10px 12px;display:none;}
      .haf-out.show{display:block;}
      .haf-empty{text-align:center;color:var(--muted, #6C565B);padding:20px 10px;font-size:.88rem;}
      .haf-code-row{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 0;border-bottom:1px dashed var(--border, #EADECF);}
      .haf-code-row:last-child{border-bottom:none;}

      .haf-toast{position:fixed;bottom:24px;right:20px;z-index:10100;background:#1E7E4A;color:#fff;padding:10px 16px;border-radius:12px;font-weight:700;font-size:.84rem;box-shadow:0 8px 24px rgba(0,0,0,.25);direction:rtl;animation:hafSlideUp .22s ease;transition:opacity .25s ease,transform .25s ease;}
      .haf-toast.err{background:#B4232C;}
      .haf-toast.hide{opacity:0;transform:translateY(8px);}

      /* وضع ليليّ بمتغيّرات CSS دون استخدام filter:invert حتّى لا تنكسر النوافذ الثابتة (position:fixed) */
      body.haf-dark {
        --beige-bg: #151113;
        --beige-surface: #221B1E;
        --card-bg: #1D1619;
        --ink: #F5ECE4;
        --muted: #CBB9B0;
        --border: #3E2E34;
        --burgundy-soft: #2E1921;
        --gold-soft: #2D2416;
        background-color: #151113 !important;
        color: #F5ECE4 !important;
      }
      body.haf-dark #haAuthGate {
        background: #151113 !important;
      }
      body.haf-dark .course-card.soon,
      body.haf-dark .course-card.elective,
      body.haf-dark .uni-semester-block,
      body.haf-dark .example-box,
      body.haf-dark .app-card,
      body.haf-dark .att-card,
      body.haf-dark .chat-box,
      body.haf-dark .msg.model,
      body.haf-dark .option-btn,
      body.haf-dark .chip,
      body.haf-dark .search-input,
      body.haf-dark .axis-select,
      body.haf-dark .chat-input,
      body.haf-dark .elective-branch-item,
      body.haf-dark .table-wrap,
      body.haf-dark .lesson-diag-box,
      body.haf-dark .diag-stat-card,
      body.haf-dark .ha-diag-box,
      body.haf-dark .ha-staff-card,
      body.haf-dark .ha-gate-card,
      body.haf-dark .ha-gate-platforms-bar,
      body.haf-dark .ha-box-list,
      body.haf-dark .ha-sub-item,
      body.haf-dark .ha-limit-banner,
      body.haf-dark .ha-chip-wrap,
      body.haf-dark .ha-chip,
      body.haf-dark #haHostedTenantBox,
      body.haf-dark #haHostedCardsGrid > div > div {
        background: #221B1E !important;
        color: #F5ECE4 !important;
        border-color: #3E2E34 !important;
      }
      body.haf-dark .section-title,
      body.haf-dark .stage-header h3,
      body.haf-dark .lesson-title,
      body.haf-dark .course-card h4,
      body.haf-dark .example-sentence,
      body.haf-dark .uni-semester-title,
      body.haf-dark .att-title,
      body.haf-dark .lesson-diag-title,
      body.haf-dark .haf-hdr strong,
      body.haf-dark .ha-gate-title,
      body.haf-dark .ha-field label,
      body.haf-dark .ha-gate-platforms-bar label,
      body.haf-dark .ha-sub-item-left {
        color: #F3D99B !important;
      }
      body.haf-dark .ha-gate-desc,
      body.haf-dark .ha-gate-tabs {
        color: #CBB9B0 !important;
      }
      body.haf-dark .ha-gate-tabs {
        background: #151113 !important;
        border-color: #3E2E34 !important;
      }
      body.haf-dark .teacher-note,
      body.haf-dark .ai-notice,
      body.haf-dark .ha-total-bar,
      body.haf-dark .ha-qr-box {
        background: #2D2416 !important;
        color: #F9EBCE !important;
        border-color: #6B5326 !important;
      }
      body.haf-dark .ha-gate-input,
      body.haf-dark .ha-select,
      body.haf-dark .ha-textarea {
        background: #151113 !important;
        color: #F5ECE4 !important;
        border-color: #3E2E34 !important;
      }
    `;
    document.head.appendChild(st);
  }

  let SESSION = null;

  function clearFeaturesUI() {
    ["haf-dock", "haf-banners", "haf-wm"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.remove();
    });
  }

  function applyWatermark(s) {
    const old = document.getElementById("haf-wm");
    if (old) old.remove();
    const feats = s?.features || {};
    if (!s || s.isGuest || !(s.allowWatermark || feats.watermark)) return;
    const wm = document.createElement("div");
    wm.id = "haf-wm";
    wm.className = "haf-wm";
    const lbl = `${s.studentName || ""} • ${s.code || ""}`;
    wm.innerHTML = Array.from({ length: 12 }, () => `<span>${esc(lbl)}</span>`).join("");
    document.body.appendChild(wm);
  }

  function renderBanners(s) {
    const old = document.getElementById("haf-banners");
    if (old) old.remove();
    const wrap = document.createElement("div");
    wrap.id = "haf-banners";
    const feats = s.features || {};
    let html = "";
    if (s.announcement) html += `<div class="haf-ann">📢 ${esc(s.announcement)}</div>`;
    if (feats.expiry_banner && s.expiresAt && !s.isGuest) {
      const diff = Math.ceil((new Date(s.expiresAt) - new Date()) / 86400000);
      if (diff >= 0 && diff <= 3) {
        const expPhrase = diff === 0
          ? "ينتهي اشتراكك <strong>اليوم</strong>"
          : `ينتهي اشتراكك خلال <strong>${esc(fmtDaysAr(diff))}</strong>`;
        html += `<div class="haf-exp">⏳ ${expPhrase} — تواصل عبر واتساب للتجديد السريع.</div>`;
      }
    }
    if (html) { wrap.innerHTML = html; document.body.prepend(wrap); }
  }

  function renderDock(s) {
    const old = document.getElementById("haf-dock");
    if (old) old.remove();
    const feats = s.features || {};
    const isDark = safeGet(localStorage, DARK_KEY, "0") === "1";
    document.body.classList.toggle("haf-dark", isDark);

    const hasTools = !s.isGuest && (feats.leaderboard || feats.mistakes_bank || feats.student_notes || feats.ai_essay_grader || feats.ai_study_plan);
    const dock = document.createElement("div");
    dock.id = "haf-dock";
    dock.className = "haf-dock";
    dock.innerHTML = `
      ${hasTools ? `<button type="button" class="haf-fab tools" id="hafToolsBtn" title="حقيبة أدوات الطالب">🎒 أدواتي</button>` : ""}
      ${feats.dark_mode !== false ? `<button type="button" class="haf-fab dark" id="hafDarkBtn" title="تبديل الوضع الليليّ">${isDark ? "☀️" : "🌙"}</button>` : ""}
    `;
    document.body.appendChild(dock);

    const darkBtn = document.getElementById("hafDarkBtn");
    if (darkBtn) darkBtn.addEventListener("click", () => {
      const on = document.body.classList.toggle("haf-dark");
      safeSet(localStorage, DARK_KEY, on ? "1" : "0");
      darkBtn.textContent = on ? "☀️" : "🌙";
    });

    const tlBtn = document.getElementById("hafToolsBtn");
    if (tlBtn) tlBtn.addEventListener("click", openStudentTools);
  }

  function handleUpdatePayload(out) {
    if (safeGet(sessionStorage, "HA_UPD_SHOWN", "")) return;
    if (out && out.ok && out.latestVersion && out.latestVersion !== APP_VERSION) {
      safeSet(sessionStorage, "HA_UPD_SHOWN", "1");
      const bg = document.createElement("div");
      bg.className = "haf-bg";
      bg.innerHTML = `<div class="haf-box" style="max-width:400px;text-align:center;">
        <h3 style="margin-top:0;color:var(--burgundy, #6B1D2F);">🚀 تحديث جديد للتطبيق (${esc(out.latestVersion)})</h3>
        <p style="font-size:.88rem;line-height:1.6;">يتوفّر إصدار أحدث من التطبيق، حدّث الآن للحصول على أحدث الدروس والميزات.</p>
        ${out.updateUrl ? `<a class="haf-btn ok" style="width:100%;margin-bottom:8px;" target="_blank" rel="noopener" href="${esc(out.updateUrl)}">⬇️ تحميل التحديث الآن</a>` : ""}
        <button type="button" class="haf-btn sec sm" style="width:100%;" id="hafClsUpd">لاحقًا</button>
      </div>`;
      document.body.appendChild(bg);
      const closeModal = makeModalClosable(bg);
      document.getElementById("hafClsUpd").addEventListener("click", closeModal);
    }
  }

  window.addEventListener("ha:notifications", (e) => {
    if (e && e.detail) handleUpdatePayload(e.detail);
  });

  function checkAppUpdate() {
    if (safeGet(sessionStorage, "HA_UPD_SHOWN", "")) return;
    if (window.haLastNotifPayload) {
      handleUpdatePayload(window.haLastNotifPayload);
    }
  }

  function openStudentTools() {
    const f = SESSION?.features || {};
    const canUseAi = !SESSION?.isGuest && Number(SESSION?.dailyAiLimit || 0) > 0 && (!SESSION?.tenant || SESSION.tenant.allowAi);
    const bg = document.createElement("div");
    bg.className = "haf-bg";
    bg.innerHTML = `<div class="haf-box">
      <div class="haf-hdr"><strong>🎒 حقيبة أدوات الطالب</strong><button type="button" class="haf-btn del sm" id="hafClsTl">إغلاق ×</button></div>
      <div class="haf-tabs" id="hafTlTabs">
        ${f.leaderboard ? `<button type="button" class="haf-tab" data-t="lb">🏆 لوحة الشرف</button>` : ""}
        ${f.mistakes_bank ? `<button type="button" class="haf-tab" data-t="mis">❌ أخطائي</button>` : ""}
        ${f.student_notes ? `<button type="button" class="haf-tab" data-t="notes">📝 ملاحظاتي</button>` : ""}
        ${f.ai_essay_grader && canUseAi ? `<button type="button" class="haf-tab" data-t="essay">✍️ المصحّح الذكيّ</button>` : ""}
        ${f.ai_study_plan && canUseAi ? `<button type="button" class="haf-tab" data-t="plan">📅 خطّة المراجعة</button>` : ""}
        <button type="button" class="haf-tab" data-t="info">🆔 أكوادي</button>
      </div>
      <div id="hafTlBody"></div>
    </div>`;
    document.body.appendChild(bg);
    const closeModal = makeModalClosable(bg);
    document.getElementById("hafClsTl").addEventListener("click", closeModal);

    let activeTab = "";

    async function showTab(t) {
      activeTab = t;
      const b = document.getElementById("hafTlBody");
      if (!b) return;
      b.innerHTML = `<div class="haf-empty">جارٍ التحميل...</div>`;

      if (t === "lb") {
        try {
          const r = await apiFetch("/api/student/leaderboard");
          const d = await r.json().catch(() => null);
          if (!document.body.contains(bg) || activeTab !== t) return;
          const list = (d && d.leaders) || [];
          b.innerHTML = list.length ? list.map((x, i) => {
            const medal = i === 0 ? "🥇" : (i === 1 ? "🥈" : (i === 2 ? "🥉" : `#${i + 1}`));
            return `<div class="haf-card" style="display:flex;justify-content:space-between;align-items:center;">
              <div><strong>${medal} ${esc(x.student_name)}</strong><br><small style="color:var(--muted);">🔥 سلسلة ${esc(fmtDaysAr(x.streak_days || 1))}</small></div>
              <strong style="color:#1E7E4A;font-size:.95rem;">⭐ ${x.points || 0}</strong>
            </div>`;
          }).join("") : `<div class="haf-empty">لا توجد نقاط مسجّلة بعد؛ أكمل أيّ اختبار تشخيصيّ لتتصدّر اللوحة!</div>`;
        } catch (_) {
          if (document.body.contains(bg) && activeTab === t) b.innerHTML = `<div class="haf-empty">تعذّر تحميل لوحة الشرف. تحقّق من اتصالك بالإنترنت.</div>`;
        }
      } else if (t === "mis") {
        try {
          const r = await apiFetch("/api/student/mistakes");
          const d = await r.json().catch(() => null);
          if (!document.body.contains(bg) || activeTab !== t) return;
          const list = (d && d.mistakes) || [];
          b.innerHTML = list.length ? list.map((m) => `<div class="haf-card">
            <div style="font-weight:800;">${esc(m.question_text)}</div>
            <div style="font-size:.84rem;margin:6px 0;line-height:1.6;">
              <span style="color:#E53935;">✖ إجابتك: ${esc(m.student_answer)}</span><br>
              <span style="color:#1E7E4A;">✔ الصحيح: ${esc(m.correct_answer)}</span>
            </div>
            <button type="button" class="haf-btn ok sm" data-dm="${m.id}">✅ أتقنتُه</button>
          </div>`).join("") : `<div class="haf-empty">سجلّك نظيف! لا توجد أخطاء مسجّلة.</div>`;
          b.querySelectorAll("[data-dm]").forEach((btn) => btn.addEventListener("click", async () => {
            btn.disabled = true;
            try {
              const res = await apiFetch("/api/student/mistakes", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ deleteId: Number(btn.getAttribute("data-dm")) }) });
              if (!res.ok) throw new Error();
              showToast("أحسنت! تمّت إزالة الخطأ بعد إتقانه.");
              showTab("mis");
            } catch (_) {
              btn.disabled = false;
              showToast("تعذّر تحديث السجلّ.", "err");
            }
          }));
        } catch (_) {
          if (document.body.contains(bg) && activeTab === t) b.innerHTML = `<div class="haf-empty">تعذّر تحميل سجلّ الأخطاء.</div>`;
        }
      } else if (t === "notes") {
        try {
          const r = await apiFetch("/api/student/notes");
          const d = await r.json().catch(() => null);
          if (!document.body.contains(bg) || activeTab !== t) return;
          const list = (d && d.notes) || [];
          b.innerHTML = `<div class="haf-card">
            <input id="hfNtT" class="haf-inp" placeholder="عنوان الدرس أو الموضوع..." />
            <textarea id="hfNtB" class="haf-txt" rows="3" placeholder="اكتب ملاحظتك أو خلاصتك هنا..."></textarea>
            <button type="button" class="haf-btn ok" id="hfNtSv">💾 حفظ الملاحظة</button>
          </div>` + (list.length ? list.map((n) => `<div class="haf-card">
            <div style="font-weight:800;margin-bottom:4px;">📌 ${esc(n.lesson_id)}</div>
            <div style="font-size:.86rem;white-space:pre-wrap;line-height:1.65;">${esc(n.note_text)}</div>
          </div>`).join("") : `<div class="haf-empty">لم تحفظ أيّ ملاحظات بعد.</div>`);

          document.getElementById("hfNtSv").addEventListener("click", async (e) => {
            const btn = e.currentTarget;
            const noteText = document.getElementById("hfNtB").value.trim();
            const lessonId = document.getElementById("hfNtT").value.trim() || "ملاحظة عامّة";
            if (!noteText) { showToast("اكتب ملاحظتك أوّلًا.", "err"); return; }
            btn.disabled = true; btn.textContent = "جارٍ الحفظ...";
            try {
              const res = await apiFetch("/api/student/notes", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ courseId: "general", lessonId, noteText }) });
              const out = await res.json().catch(() => null);
              if (out && out.ok) { showToast("تمّ حفظ الملاحظة بنجاح."); showTab("notes"); }
              else { btn.disabled = false; btn.textContent = "💾 حفظ الملاحظة"; showToast((out && out.error) || "تعذّر الحفظ.", "err"); }
            } catch (_) {
              btn.disabled = false; btn.textContent = "💾 حفظ الملاحظة";
              showToast("تعذّر الاتصال بالخادم.", "err");
            }
          });
        } catch (_) {
          if (document.body.contains(bg) && activeTab === t) b.innerHTML = `<div class="haf-empty">تعذّر تحميل الملاحظات.</div>`;
        }
      } else if (t === "essay") {
        b.innerHTML = `<div class="haf-card">
          <div style="font-size:.8rem;color:var(--muted);margin-bottom:6px;">🤖 المتبقّي من أسئلة الذكاء اليوم: <strong id="hfEsRem">${esc(SESSION?.aiRemaining ?? 0)}</strong></div>
          <input id="hfEsQ" class="haf-inp" placeholder="اكتب السؤال أو الجملة المطلوب إعرابها..." />
          <textarea id="hfEsA" class="haf-txt" rows="4" placeholder="اكتب إجابتك هنا ليصحّحها الذكاء..."></textarea>
          <button type="button" class="haf-btn" id="hfEsGo">✍️ صحّح بالذكاء</button>
          <div id="hfEsOut" class="haf-out"></div>
        </div>`;
        document.getElementById("hfEsGo").addEventListener("click", async (e) => {
          const btn = e.currentTarget;
          const outEl = document.getElementById("hfEsOut");
          const q = document.getElementById("hfEsQ").value.trim();
          const a = document.getElementById("hfEsA").value.trim();
          if (!q || !a) { showToast("أدخل السؤال وإجابتك أوّلًا.", "err"); return; }
          btn.disabled = true; btn.textContent = "جارٍ التصحيح...";
          outEl.className = "haf-out show"; outEl.textContent = "⏳ جارٍ تحليل إجابتك وتصحيحها...";
          try {
            const res = await apiFetch("/api/student/ai/grade-essay", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ question: q, answer: a }) });
            const d = await res.json().catch(() => null);
            if (d && typeof d.aiRemaining === "number") {
              if (typeof window.haSetAiRemaining === "function") window.haSetAiRemaining(d.aiRemaining);
              const remEl = document.getElementById("hfEsRem");
              if (remEl) remEl.textContent = String(d.aiRemaining);
            }
            outEl.textContent = (d && (d.reply || d.error)) || "تعذّر التصحيح حاليًّا.";
          } catch (_) {
            outEl.textContent = "تعذّر الاتصال بالخادم. تحقّق من اتصالك بالإنترنت وحاول مجدّدًا.";
          } finally {
            btn.disabled = false; btn.textContent = "✍️ صحّح بالذكاء";
          }
        });
      } else if (t === "plan") {
        b.innerHTML = `<div class="haf-card">
          <div style="font-size:.8rem;color:var(--muted);margin-bottom:6px;">🤖 المتبقّي من أسئلة الذكاء اليوم: <strong id="hfPlRem">${esc(SESSION?.aiRemaining ?? 0)}</strong></div>
          <label style="font-size:.8rem;font-weight:700;">تاريخ الامتحان:</label>
          <input id="hfPlD" type="date" class="haf-inp" />
          <label style="font-size:.8rem;font-weight:700;">ساعات الدراسة يوميًّا:</label>
          <input id="hfPlH" type="number" min="1" max="16" class="haf-inp" value="3" />
          <label style="font-size:.8rem;font-weight:700;">الدروس الصعبة التي تحتاج تركيزًا:</label>
          <input id="hfPlG" class="haf-inp" placeholder="مثال: الإعراب، العروض، البلاغة..." />
          <button type="button" class="haf-btn" id="hfPlGo">📅 ولّد خطّة المراجعة</button>
          <div id="hfPlOut" class="haf-out"></div>
        </div>`;
        document.getElementById("hfPlGo").addEventListener("click", async (e) => {
          const btn = e.currentTarget;
          const outEl = document.getElementById("hfPlOut");
          btn.disabled = true; btn.textContent = "جارٍ التوليد...";
          outEl.className = "haf-out show"; outEl.textContent = "⏳ جارٍ تصميم خطّة مراجعة مخصّصة لك...";
          try {
            const res = await apiFetch("/api/student/ai/study-plan", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ examDate: document.getElementById("hfPlD").value, hoursPerDay: Number(document.getElementById("hfPlH").value || 3), gaps: document.getElementById("hfPlG").value, courses: SESSION.allowedCourses }) });
            const d = await res.json().catch(() => null);
            if (d && typeof d.aiRemaining === "number") {
              if (typeof window.haSetAiRemaining === "function") window.haSetAiRemaining(d.aiRemaining);
              const remEl = document.getElementById("hfPlRem");
              if (remEl) remEl.textContent = String(d.aiRemaining);
            }
            outEl.textContent = (d && (d.reply || d.error)) || "تعذّر التوليد حاليًّا.";
          } catch (_) {
            outEl.textContent = "تعذّر الاتصال بالخادم. تحقّق من اتصالك بالإنترنت وحاول مجدّدًا.";
          } finally {
            btn.disabled = false; btn.textContent = "📅 ولّد خطّة المراجعة";
          }
        });
      } else if (t === "info") {
        b.innerHTML = `<div class="haf-card">
          <div class="haf-code-row">
            <div><strong>🆔 كودك:</strong> <code dir="ltr">${esc(SESSION.code)}</code></div>
            <button type="button" class="haf-btn sec sm" data-copy="${esc(SESSION.code)}">نسخ</button>
          </div>
          <div class="haf-code-row">
            <div><strong>🤖 المتبقّي من أسئلة الذكاء اليوم:</strong> <strong>${esc(SESSION.aiRemaining ?? 0)}</strong></div>
          </div>
          <div class="haf-code-row">
            <div><strong>⏳ تاريخ الانتهاء:</strong> <strong>${esc(SESSION.expiresAt ? String(SESSION.expiresAt).slice(0, 10) : "مفتوح")}</strong></div>
          </div>
          ${SESSION.parentCode ? `<div class="haf-code-row">
            <div><strong>👨‍👩‍👦 كود وليّ الأمر:</strong> <code dir="ltr">${esc(SESSION.parentCode)}</code></div>
            <button type="button" class="haf-btn sec sm" data-copy="${esc(SESSION.parentCode)}">نسخ</button>
          </div>` : ""}
          ${SESSION.referralCode ? `<div class="haf-code-row">
            <div><strong>🎁 كود دعوة صديق (+5 أيّام):</strong> <code dir="ltr">${esc(SESSION.referralCode)}</code></div>
            <button type="button" class="haf-btn sec sm" data-copy="${esc(SESSION.referralCode)}">نسخ</button>
          </div>` : ""}
        </div>`;
        b.querySelectorAll("[data-copy]").forEach((btn) => btn.addEventListener("click", async () => {
          try { await navigator.clipboard.writeText(btn.getAttribute("data-copy")); showToast("تمّ نسخ الكود بنجاح."); }
          catch (_) { showToast("تعذّر النسخ التلقائيّ.", "err"); }
        }));
      }
    }

    bg.querySelectorAll("#hafTlTabs .haf-tab").forEach((btn) => btn.addEventListener("click", () => {
      bg.querySelectorAll("#hafTlTabs .haf-tab").forEach((x) => x.classList.remove("active"));
      btn.classList.add("active");
      showTab(btn.getAttribute("data-t"));
    }));
    const first = bg.querySelector("#hafTlTabs .haf-tab");
    if (first) {
      first.classList.add("active");
      showTab(first.getAttribute("data-t"));
    }
  }

  function applySession(s) {
    injectStyles();
    SESSION = s || null;
    if (!SESSION || !SESSION.ok) {
      clearFeaturesUI();
      return;
    }
    renderBanners(SESSION);
    renderDock(SESSION);
    applyWatermark(SESSION);
    checkAppUpdate();
  }

  window.addEventListener("ha:session", (e) => applySession(e.detail));

  if (typeof window.haGetSession === "function" && window.haGetSession()) {
    applySession(window.haGetSession());
  } else {
    injectStyles();
    if (safeGet(localStorage, DARK_KEY, "0") === "1") document.body.classList.add("haf-dark");
  }
})();
