(function () {
  const WORKER_BASE = "https://long-dream-8fc1.hassan23121998.workers.dev";
  const APP_VERSION = "2.1.0";
  const CODE_KEY = "ha_access_code";
  const DEV_KEY = "ha_device_id";
  const DARK_KEY = "HA_DARK_MODE";
  const SEEN_NOTIF_KEY = "HA_SEEN_NOTIF_ID";

  function esc(s) {
    return String(s ?? "").replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
  }

  function getDeviceId() {
    let id = localStorage.getItem(DEV_KEY);
    if (!id) {
      id = "dev-" + Math.random().toString(36).slice(2, 10) + "-" + Date.now().toString(36);
      localStorage.setItem(DEV_KEY, id);
    }
    return id;
  }

  function apiFetch(path, options = {}) {
    const code = localStorage.getItem(CODE_KEY) || "";
    const headers = Object.assign({ "X-Access-Code": code, "X-Device-Id": getDeviceId() }, options.headers || {});
    return fetch(WORKER_BASE + path, Object.assign({}, options, { headers }));
  }

  function injectStyles() {
    if (document.getElementById("ha-feat-css")) return;
    const st = document.createElement("style");
    st.id = "ha-feat-css";
    st.textContent = `
      .haf-dock{position:fixed;bottom:16px;left:16px;z-index:9950;display:flex;flex-direction:column;gap:8px;align-items:flex-start;}
      .haf-fab{border:1px solid rgba(255,255,255,.25);background:#6B1D2F;color:#fff;padding:9px 13px;border-radius:99px;font-weight:800;font-size:.82rem;cursor:pointer;box-shadow:0 4px 14px rgba(74,18,32,.28);display:inline-flex;align-items:center;gap:6px;font-family:inherit;}
      .haf-fab:hover{background:#4A1220;}
      .haf-dot{background:#E53935;color:#fff;border-radius:99px;padding:1px 6px;font-size:.72rem;font-weight:800;}
      .haf-ann{background:#FFF8E1;color:#6D4C00;border-bottom:1px solid #FFE082;padding:7px 14px;text-align:center;font-size:.85rem;font-weight:700;position:relative;z-index:9940;}
      .haf-exp{background:#FFF3CD;color:#856404;border-bottom:1px solid #FFEEBA;padding:7px 14px;text-align:center;font-size:.84rem;font-weight:700;position:relative;z-index:9940;}
      .haf-wm{position:fixed;inset:0;pointer-events:none;z-index:99999;overflow:hidden;opacity:.11;display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(4,1fr);align-items:center;justify-items:center;}
      .haf-wm span{transform:rotate(-24deg);font-size:.92rem;font-weight:800;color:#4A1220;white-space:nowrap;user-select:none;}
      .haf-bg{position:fixed;inset:0;z-index:10050;background:rgba(25,8,14,.66);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:14px;}
      .haf-box{background:#FBF7F0;color:#2B1E21;border:1px solid #DFD0BD;border-radius:16px;width:100%;max-width:580px;max-height:88vh;overflow:auto;padding:16px;box-shadow:0 16px 40px rgba(0,0,0,.3);direction:rtl;font-family:inherit;}
      .haf-hdr{display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #DFD0BD;padding-bottom:10px;margin-bottom:12px;}
      .haf-tabs{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px;}
      .haf-tab{flex:1;min-width:85px;border:1px solid #DFD0BD;background:#fff;color:#4A1220;padding:7px 9px;border-radius:10px;cursor:pointer;font-weight:700;font-size:.8rem;}
      .haf-tab.active{background:#6B1D2F;color:#fff;border-color:#6B1D2F;}
      .haf-card{background:#fff;border:1px solid #DFD0BD;border-radius:12px;padding:11px;margin-bottom:9px;}
      .haf-inp,.haf-txt{width:100%;padding:8px 10px;border:1px solid #DFD0BD;border-radius:9px;font-size:.9rem;margin:4px 0 8px;box-sizing:border-box;background:#fff;color:#2B1E21;}
      .haf-btn{border:none;background:#6B1D2F;color:#fff;padding:8px 13px;border-radius:9px;font-weight:700;font-size:.84rem;cursor:pointer;text-decoration:none;display:inline-block;}
      .haf-btn.ok{background:#1E7E4A;} .haf-btn.del{background:#B4232C;} .haf-btn.sm{padding:5px 9px;font-size:.76rem;}
      body.haf-dark{filter:invert(.92) hue-rotate(180deg);background:#121212!important;}
      body.haf-dark img,body.haf-dark video,body.haf-dark iframe{filter:invert(1) hue-rotate(180deg);}
    `;
    document.head.appendChild(st);
  }

  let SESSION = null;
  let NOTIFS = [];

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
    if (document.getElementById("haf-banners")) return;
    const wrap = document.createElement("div");
    wrap.id = "haf-banners";
    const feats = s.features || {};
    let html = "";
    if (s.announcement) html += `<div class="haf-ann">📢 ${esc(s.announcement)}</div>`;
    if (feats.expiry_banner && s.expiresAt && !s.isGuest) {
      const diff = Math.ceil((new Date(s.expiresAt) - new Date()) / 86400000);
      if (diff >= 0 && diff <= 3) {
        html += `<div class="haf-exp">⏳ ينتهي اشتراكك خلال <strong>${diff}</strong> أيّام — تواصل عبر واتساب للتجديد السريع.</div>`;
      }
    }
    if (html) { wrap.innerHTML = html; document.body.prepend(wrap); }
  }

  function renderDock(s) {
    const old = document.getElementById("haf-dock");
    if (old) old.remove();
    const feats = s.features || {};
    const dock = document.createElement("div");
    dock.id = "haf-dock";
    dock.className = "haf-dock";
    dock.innerHTML = `
      ${feats.notifications !== false ? `<button type="button" class="haf-fab" id="hafNotifBtn">🔔 الإشعارات <span id="hafDot" class="haf-dot" style="display:none;">0</span></button>` : ""}
      ${!s.isGuest && (feats.leaderboard || feats.mistakes_bank || feats.student_notes || feats.ai_essay_grader) ? `<button type="button" class="haf-fab" style="background:#1E7E4A;" id="hafToolsBtn">🎒 أدواتي</button>` : ""}
      ${feats.dark_mode !== false ? `<button type="button" class="haf-fab" style="background:#3B2C30;" id="hafDarkBtn">🌙</button>` : ""}
    `;
    document.body.appendChild(dock);

    if (localStorage.getItem(DARK_KEY) === "1") document.body.classList.add("haf-dark");
    const darkBtn = document.getElementById("hafDarkBtn");
    if (darkBtn) darkBtn.addEventListener("click", () => {
      const on = document.body.classList.toggle("haf-dark");
      localStorage.setItem(DARK_KEY, on ? "1" : "0");
    });

    const nfBtn = document.getElementById("hafNotifBtn");
    if (nfBtn) nfBtn.addEventListener("click", openNotifications);

    const tlBtn = document.getElementById("hafToolsBtn");
    if (tlBtn) tlBtn.addEventListener("click", openStudentTools);
  }

  async function checkNotifications() {
    if (SESSION?.features?.notifications === false) return;
    try {
      const r = await apiFetch("/api/notifications");
      const out = await r.json();
      if (!out || !out.ok) return;
      NOTIFS = out.notifications || [];
      const seen = Number(localStorage.getItem(SEEN_NOTIF_KEY) || 0);
      const unread = NOTIFS.filter((n) => n.id > seen).length;
      const dot = document.getElementById("hafDot");
      if (dot && unread > 0) { dot.textContent = unread; dot.style.display = "inline-block"; }

      if (out.latestVersion && out.latestVersion !== APP_VERSION && !sessionStorage.getItem("HA_UPD_SHOWN")) {
        sessionStorage.setItem("HA_UPD_SHOWN", "1");
        const bg = document.createElement("div");
        bg.className = "haf-bg";
        bg.innerHTML = `<div class="haf-box" style="max-width:390px;text-align:center;">
          <h3 style="margin-top:0;color:#6B1D2F;">🚀 تحديث جديد للتطبيق (${esc(out.latestVersion)})</h3>
          <p style="font-size:.88rem;">يتوفّر إصدار أحدث من التطبيق، حدّث الآن للحصول على أحدث الدروس والميزات.</p>
          ${out.updateUrl ? `<a class="haf-btn ok" style="width:100%;margin-bottom:8px;" target="_blank" href="${esc(out.updateUrl)}">⬇️ تحميل التحديث الآن</a>` : ""}
          <button type="button" class="haf-btn sm" style="width:100%;background:#6C565B;" id="hafClsUpd">لاحقًا</button>
        </div>`;
        document.body.appendChild(bg);
        document.getElementById("hafClsUpd").addEventListener("click", () => bg.remove());
      }
    } catch (_) {}
  }

  function openNotifications() {
    if (NOTIFS.length) localStorage.setItem(SEEN_NOTIF_KEY, String(NOTIFS[0].id));
    const dot = document.getElementById("hafDot");
    if (dot) dot.style.display = "none";
    const bg = document.createElement("div");
    bg.className = "haf-bg";
    bg.innerHTML = `<div class="haf-box">
      <div class="haf-hdr"><strong>🔔 الإشعارات والتحديثات</strong><button type="button" class="haf-btn del sm" id="hafClsNf">إغلاق ×</button></div>
      ${NOTIFS.map((n) => `<div class="haf-card">
        <div style="font-weight:800;color:#4A1220;">${esc(n.title)}</div>
        <div style="font-size:.86rem;margin:4px 0;">${esc(n.body)}</div>
        <div style="font-size:.75rem;color:#6C565B;">${esc(n.created_at)} ${n.link ? `• <a href="${esc(n.link)}" target="_blank">فتح الرابط</a>` : ""}</div>
      </div>`).join("") || `<p style="text-align:center;">لا توجد إشعارات جديدة حاليًّا.</p>`}
    </div>`;
    document.body.appendChild(bg);
    document.getElementById("hafClsNf").addEventListener("click", () => bg.remove());
  }

  function openStudentTools() {
    const f = SESSION?.features || {};
    const bg = document.createElement("div");
    bg.className = "haf-bg";
    bg.innerHTML = `<div class="haf-box">
      <div class="haf-hdr"><strong>🎒 حقيبة أدوات الطالب</strong><button type="button" class="haf-btn del sm" id="hafClsTl">إغلاق ×</button></div>
      <div class="haf-tabs" id="hafTlTabs">
        ${f.leaderboard ? `<button type="button" class="haf-tab active" data-t="lb">🏆 لوحة الشرف</button>` : ""}
        ${f.mistakes_bank ? `<button type="button" class="haf-tab" data-t="mis">❌ أخطائي</button>` : ""}
        ${f.student_notes ? `<button type="button" class="haf-tab" data-t="notes">📝 ملاحظاتي</button>` : ""}
        ${f.ai_essay_grader ? `<button type="button" class="haf-tab" data-t="essay">✍️ المصحّح الذكيّ</button>` : ""}
        ${f.ai_study_plan ? `<button type="button" class="haf-tab" data-t="plan">📅 خطّة المراجعة</button>` : ""}
        <button type="button" class="haf-tab" data-t="info">🆔 أكوادي</button>
      </div>
      <div id="hafTlBody"></div>
    </div>`;
    document.body.appendChild(bg);
    document.getElementById("hafClsTl").addEventListener("click", () => bg.remove());

    async function showTab(t) {
      const b = document.getElementById("hafTlBody");
      b.innerHTML = `<p style="text-align:center;">جارٍ التحميل...</p>`;
      if (t === "lb") {
        const d = await (await apiFetch("/api/student/leaderboard")).json().catch(() => null);
        b.innerHTML = ((d && d.leaders) || []).map((x, i) => `<div class="haf-card" style="display:flex;justify-content:space-between;"><div><strong>#${i + 1} ${esc(x.student_name)}</strong><br><small>🔥 ${x.streak_days || 1} يوم</small></div><strong style="color:#1E7E4A;">⭐ ${x.points || 0}</strong></div>`).join("") || "<p>لا توجد نقاط بعد.</p>";
      } else if (t === "mis") {
        const d = await (await apiFetch("/api/student/mistakes")).json().catch(() => null);
        b.innerHTML = ((d && d.mistakes) || []).map((m) => `<div class="haf-card"><strong>${esc(m.question_text)}</strong><div style="font-size:.83rem;margin:4px 0;"><span style="color:#B4232C;">إجابتك: ${esc(m.student_answer)}</span><br><span style="color:#1E7E4A;">الصحيح: ${esc(m.correct_answer)}</span></div><button type="button" class="haf-btn ok sm" data-dm="${m.id}">✅ أتقنتُه</button></div>`).join("") || "<p>لا توجد أخطاء مسجّلة.</p>";
        b.querySelectorAll("[data-dm]").forEach((btn) => btn.addEventListener("click", async () => {
          await apiFetch("/api/student/mistakes", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ deleteId: Number(btn.getAttribute("data-dm")) }) });
          showTab("mis");
        }));
      } else if (t === "notes") {
        const d = await (await apiFetch("/api/student/notes")).json().catch(() => null);
        b.innerHTML = `<div class="haf-card"><input id="hfNtT" class="haf-inp" placeholder="عنوان الدرس" /><textarea id="hfNtB" class="haf-txt" rows="3" placeholder="ملاحظتك..."></textarea><button type="button" class="haf-btn ok" id="hfNtSv">💾 حفظ</button></div>` +
          ((d && d.notes) || []).map((n) => `<div class="haf-card"><strong>${esc(n.lesson_id)}</strong><div style="font-size:.85rem;white-space:pre-wrap;">${esc(n.note_text)}</div></div>`).join("");
        document.getElementById("hfNtSv").addEventListener("click", async () => {
          await apiFetch("/api/student/notes", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ courseId: "general", lessonId: document.getElementById("hfNtT").value.trim(), noteText: document.getElementById("hfNtB").value.trim() }) });
          showTab("notes");
        });
      } else if (t === "essay") {
        b.innerHTML = `<div class="haf-card"><input id="hfEsQ" class="haf-inp" placeholder="السؤال أو الجملة..." /><textarea id="hfEsA" class="haf-txt" rows="4" placeholder="إجابتك..."></textarea><button type="button" class="haf-btn" id="hfEsGo">✍️ صحّح بالذكاء</button><div id="hfEsOut" style="margin-top:8px;white-space:pre-wrap;font-size:.86rem;"></div></div>`;
        document.getElementById("hfEsGo").addEventListener("click", async () => {
          document.getElementById("hfEsOut").textContent = "جارٍ التصحيح...";
          const d = await (await apiFetch("/api/student/ai/grade-essay", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ question: document.getElementById("hfEsQ").value, answer: document.getElementById("hfEsA").value }) })).json().catch(() => null);
          document.getElementById("hfEsOut").textContent = (d && (d.reply || d.error)) || "تعذّر التصحيح.";
        });
      } else if (t === "plan") {
        b.innerHTML = `<div class="haf-card"><input id="hfPlD" type="date" class="haf-inp" /><input id="hfPlH" type="number" class="haf-inp" value="3" placeholder="ساعات الدراسة يوميًّا" /><input id="hfPlG" class="haf-inp" placeholder="الدروس الصعبة..." /><button type="button" class="haf-btn" id="hfPlGo">📅 ولّد خطّة المراجعة</button><div id="hfPlOut" style="margin-top:8px;white-space:pre-wrap;font-size:.86rem;"></div></div>`;
        document.getElementById("hfPlGo").addEventListener("click", async () => {
          document.getElementById("hfPlOut").textContent = "جارٍ التوليد...";
          const d = await (await apiFetch("/api/student/ai/study-plan", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ examDate: document.getElementById("hfPlD").value, hoursPerDay: Number(document.getElementById("hfPlH").value), gaps: document.getElementById("hfPlG").value, courses: SESSION.allowedCourses }) })).json().catch(() => null);
          document.getElementById("hfPlOut").textContent = (d && (d.reply || d.error)) || "تعذّر التوليد.";
        });
      } else if (t === "info") {
        b.innerHTML = `<div class="haf-card">
          <div><strong>كودك:</strong> <code dir="ltr">${esc(SESSION.code)}</code></div>
          ${SESSION.parentCode ? `<div style="margin-top:6px;"><strong>👨‍👩‍👦 كود وليّ الأمر:</strong> <code dir="ltr">${esc(SESSION.parentCode)}</code></div>` : ""}
          ${SESSION.referralCode ? `<div style="margin-top:6px;"><strong>🎁 كود دعوة صديق (+5 أيّام):</strong> <code dir="ltr">${esc(SESSION.referralCode)}</code></div>` : ""}
        </div>`;
      }
    }

    bg.querySelectorAll("#hafTlTabs .haf-tab").forEach((btn) => btn.addEventListener("click", () => {
      bg.querySelectorAll("#hafTlTabs .haf-tab").forEach((x) => x.classList.remove("active"));
      btn.classList.add("active");
      showTab(btn.getAttribute("data-t"));
    }));
    const first = bg.querySelector("#hafTlTabs .haf-tab");
    if (first) showTab(first.getAttribute("data-t"));
  }

  async function initFeatures() {
    injectStyles();
    const code = localStorage.getItem(CODE_KEY);
    if (!code) return;
    try {
      const res = await fetch(`${WORKER_BASE}/api/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, deviceId: getDeviceId() }),
      });
      const out = await res.json();
      if (!out || !out.ok) return;
      SESSION = out;
      renderBanners(out);
      renderDock(out);
      applyWatermark(out);
      checkNotifications();
    } catch (_) {}
  }

  function bootFeatures() {
    initFeatures();
    const timer = setInterval(() => {
      if (SESSION) { clearInterval(timer); return; }
      if (localStorage.getItem(CODE_KEY)) initFeatures();
    }, 1500);
  }

  if (document.readyState === "complete") {
    setTimeout(bootFeatures, 300);
  } else {
    window.addEventListener("load", () => setTimeout(bootFeatures, 500));
  }
})();
