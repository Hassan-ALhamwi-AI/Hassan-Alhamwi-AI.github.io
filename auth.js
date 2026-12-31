(function () {
  const WORKER_BASE = "https://long-dream-8fc1.hassan23121998.workers.dev";
  const APP_VERSION = "2.1.0";
  const CODE_KEY = "HA_ACCESS_CODE";
  const DEV_KEY = "HA_DEVICE_ID";
  const DARK_KEY = "HA_DARK_MODE";
  const SEEN_NOTIF_KEY = "HA_SEEN_NOTIF_ID";

  const urlParams = new URLSearchParams(window.location.search);
  const URL_TENANT = (urlParams.get("t") || "main").trim() || "main";

  function getDeviceId() {
    let id = localStorage.getItem(DEV_KEY);
    if (!id) {
      id = "dev-" + Math.random().toString(36).slice(2, 10) + "-" + Date.now().toString(36);
      localStorage.setItem(DEV_KEY, id);
    }
    return id;
  }

  function escapeHtml(s) {
    return String(s ?? "").replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
  }

  function fmtNum(n) {
    return Number(n || 0).toLocaleString("en-US");
  }

  async function apiFetch(path, options = {}) {
    const code = localStorage.getItem(CODE_KEY) || "";
    const headers = Object.assign(
      { "X-Access-Code": code, "X-Device-Id": getDeviceId() },
      options.headers || {}
    );
    const res = await fetch(WORKER_BASE + path, Object.assign({}, options, { headers }));
    return res;
  }

  window.HA_API = { WORKER_BASE, APP_VERSION, apiFetch, getDeviceId, escapeHtml };

  // حقن التنسيقات الأساسيّة (شاملة الوضع الليليّ، الجرس، العلامة المائيّة، واللوحة)
  function injectStyles() {
    if (document.getElementById("ha-auth-styles")) return;
    const style = document.createElement("style");
    style.id = "ha-auth-styles";
    style.textContent = `
      .ha-top-strip{position:sticky;top:0;z-index:9990;background:#4A1220;color:#fff;padding:8px 14px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;font-size:.86rem;box-shadow:0 2px 10px rgba(0,0,0,.15);}
      .ha-top-actions{display:flex;align-items:center;gap:6px;flex-wrap:wrap;}
      .ha-chip-btn{border:1px solid rgba(255,255,255,.28);background:rgba(255,255,255,.12);color:#fff;padding:5px 10px;border-radius:99px;cursor:pointer;font-weight:700;font-size:.8rem;display:inline-flex;align-items:center;gap:4px;}
      .ha-chip-btn:hover{background:rgba(255,255,255,.22);}
      .ha-badge-dot{background:#E53935;color:#fff;border-radius:99px;padding:1px 6px;font-size:.72rem;font-weight:800;}
      .ha-ann-bar{background:#FFF8E1;color:#6D4C00;border-bottom:1px solid #FFE082;padding:7px 14px;text-align:center;font-size:.85rem;font-weight:700;}
      .ha-exp-bar{background:#FFF3CD;color:#856404;border-bottom:1px solid #FFEEBA;padding:8px 14px;display:flex;justify-content:center;align-items:center;gap:10px;flex-wrap:wrap;font-size:.85rem;font-weight:700;}
      .ha-wm-layer{position:fixed;inset:0;pointer-events:none;z-index:99999;overflow:hidden;opacity:.12;display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(4,1fr);align-items:center;justify-items:center;}
      .ha-wm-item{transform:rotate(-24deg);font-size:.95rem;font-weight:800;color:#4A1220;white-space:nowrap;user-select:none;}
      .ha-modal-bg{position:fixed;inset:0;z-index:10000;background:rgba(30,10,16,.68);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:14px;overflow:auto;}
      .ha-modal{background:#FBF7F0;color:#2B1E21;border:1px solid #DFD0BD;border-radius:16px;width:100%;max-width:560px;max-height:90vh;overflow:auto;padding:16px;box-shadow:0 16px 40px rgba(0,0,0,.28);}
      .ha-modal-hdr{display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #DFD0BD;padding-bottom:10px;margin-bottom:12px;}
      .ha-gate-tabs{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px;}
      .ha-gate-tab{flex:1;min-width:90px;border:1px solid #DFD0BD;background:#fff;color:#4A1220;padding:8px 10px;border-radius:10px;cursor:pointer;font-weight:700;font-size:.82rem;}
      .ha-gate-tab.active{background:#6B1D2F;color:#fff;border-color:#6B1D2F;}
      .ha-field{margin-bottom:10px;}
      .ha-field label{display:block;font-size:.82rem;font-weight:700;color:#4A1220;margin-bottom:4px;}
      .ha-gate-input,.ha-select,.ha-textarea{width:100%;padding:9px 11px;border:1px solid #DFD0BD;border-radius:10px;font-size:.92rem;background:#fff;color:#2B1E21;box-sizing:border-box;}
      .ha-gate-btn{width:100%;border:none;background:#6B1D2F;color:#fff;padding:10px 14px;border-radius:10px;font-weight:800;font-size:.92rem;cursor:pointer;text-decoration:none;display:inline-block;text-align:center;}
      .ha-gate-btn.wa-green{background:#1E7E4A;}
      .ha-gate-msg{margin-top:8px;font-size:.84rem;font-weight:700;color:#B4232C;}
      .ha-gate-msg.ok{color:#1E7E4A;} .ha-gate-msg.info{color:#6B1D2F;}
      .ha-staff-card{background:#fff;border:1px solid #DFD0BD;border-radius:12px;padding:12px;margin-bottom:10px;}
      .ha-staff-btn-sm{border:1px solid #DFD0BD;background:#FBF7F0;color:#4A1220;padding:5px 9px;border-radius:8px;font-size:.78rem;font-weight:700;cursor:pointer;margin:2px;}
      .ha-staff-btn-sm.ok{background:#1E7E4A;color:#fff;border-color:#1E7E4A;}
      .ha-staff-btn-sm.del{background:#B4232C;color:#fff;border-color:#B4232C;}
      body.ha-dark{background:#181416!important;color:#F3ECEF!important;}
      body.ha-dark .ha-modal,body.ha-dark .ha-staff-card{background:#241D20!important;color:#F3ECEF!important;border-color:#3D3036!important;}
      body.ha-dark .ha-gate-input,body.ha-dark .ha-select,body.ha-dark .ha-textarea{background:#181416!important;color:#F3ECEF!important;border-color:#3D3036!important;}
    `;
    document.head.appendChild(style);
  }

  let SESSION = null;
  let PRICING = null;
  let NOTIFS = [];

  async function loadPricing() {
    try {
      const r = await fetch(`${WORKER_BASE}/api/pricing?tenant=${encodeURIComponent(URL_TENANT)}`);
      const d = await r.json();
      if (d && d.ok) {
        PRICING = d;
        window.HA_PRICING = d;
        if (d.tenant) applyTenantBranding(d.tenant);
      }
    } catch (_) {}
  }

  function applyTenantBranding(t) {
    if (!t) return;
    if (t.platformTitle) document.title = t.platformTitle;
    const h1 = document.querySelector("header h1, .brand-title, h1");
    if (h1 && t.platformTitle) h1.textContent = t.platformTitle;
  }

  function applyWatermark(session) {
    const old = document.getElementById("ha-wm-layer");
    if (old) old.remove();
    const feats = session?.features || {};
    if (!session || session.isGuest || !(session.allowWatermark || feats.watermark)) return;
    const layer = document.createElement("div");
    layer.id = "ha-wm-layer";
    layer.className = "ha-wm-layer";
    const label = `${session.studentName || ""} • ${session.code || ""}`;
    layer.innerHTML = Array.from({ length: 12 }, () => `<div class="ha-wm-item">${escapeHtml(label)}</div>`).join("");
    document.body.appendChild(layer);
  }

  function renderTopBar(session) {
    const old = document.getElementById("ha-top-wrapper");
    if (old) old.remove();
    const wrap = document.createElement("div");
    wrap.id = "ha-top-wrapper";

    const feats = session.features || {};
    const isStaff = ["super_admin", "supervisor", "teacher"].includes(session.role);
    const streakHtml = feats.streak && session.stats && !session.isGuest
      ? `<span class="ha-chip-btn" title="سلسلة الالتزام اليوميّ">🔥 ${session.stats.streak_days || 1} يوم • ⭐ ${session.stats.points || 0}</span>`
      : "";

    let expBar = "";
    if (feats.expiry_banner && session.expiresAt && !session.isGuest) {
      const diffDays = Math.ceil((new Date(session.expiresAt) - new Date()) / 86400000);
      if (diffDays >= 0 && diffDays <= 3) {
        const wa = (PRICING?.whatsappSubs || "+963953801873").replace(/[^0-9]/g, "");
        expBar = `<div class="ha-exp-bar">⏳ ينتهي اشتراكك خلال <strong>${diffDays}</strong> أيّام! <a class="ha-staff-btn-sm ok" style="text-decoration:none;" target="_blank" href="https://wa.me/${wa}?text=${encodeURIComponent("أرغب بتجديد اشتراكي للكود: " + session.code)}">تجديد الآن</a></div>`;
      }
    }

    const annText = session.announcement || PRICING?.announcement || "";
    const annBar = annText ? `<div class="ha-ann-bar">📢 ${escapeHtml(annText)}</div>` : "";

    wrap.innerHTML = `
      <div class="ha-top-strip">
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <strong>${escapeHtml(session.studentName)}</strong>
          ${streakHtml}
        </div>
        <div class="ha-top-actions">
          ${feats.notifications !== false ? `<button type="button" class="ha-chip-btn" id="haNotifBtn">🔔 <span id="haNotifDot" class="ha-badge-dot" style="display:none;">0</span></button>` : ""}
          ${!session.isGuest && feats.leaderboard ? `<button type="button" class="ha-chip-btn" id="haToolsBtn">🎒 أدواتي</button>` : ""}
          ${feats.dark_mode ? `<button type="button" class="ha-chip-btn" id="haDarkBtn" title="الوضع الليليّ">🌙</button>` : ""}
          ${isStaff ? `<button type="button" class="ha-chip-btn" style="background:#1E7E4A;border-color:#1E7E4A;" id="haStaffBtn">⚙️ لوحة التحكّم</button>` : ""}
          <button type="button" class="ha-chip-btn" id="haLogoutBtn">خروج</button>
        </div>
      </div>
      ${expBar}
      ${annBar}
    `;
    document.body.prepend(wrap);

    if (localStorage.getItem(DARK_KEY) === "1") document.body.classList.add("ha-dark");
    const darkBtn = document.getElementById("haDarkBtn");
    if (darkBtn) darkBtn.addEventListener("click", () => {
      const on = document.body.classList.toggle("ha-dark");
      localStorage.setItem(DARK_KEY, on ? "1" : "0");
    });

    document.getElementById("haLogoutBtn").addEventListener("click", () => {
      if (confirm("تسجيل الخروج من المنصّة؟")) {
        localStorage.removeItem(CODE_KEY);
        location.reload();
      }
    });

    const notifBtn = document.getElementById("haNotifBtn");
    if (notifBtn) notifBtn.addEventListener("click", openNotificationsModal);

    const toolsBtn = document.getElementById("haToolsBtn");
    if (toolsBtn) toolsBtn.addEventListener("click", () => window.HA_OPEN_STUDENT_TOOLS && window.HA_OPEN_STUDENT_TOOLS(SESSION));

    const staffBtn = document.getElementById("haStaffBtn");
    if (staffBtn) staffBtn.addEventListener("click", () => window.HA_OPEN_STAFF && window.HA_OPEN_STAFF(SESSION));
  }

  // جلب الإشعارات وفحص تحديث التطبيق
  async function checkNotificationsAndUpdates() {
    if (SESSION?.features?.notifications === false) return;
    try {
      const res = await apiFetch("/api/notifications");
      const out = await res.json();
      if (!out || !out.ok) return;
      NOTIFS = out.notifications || [];
      const lastSeen = Number(localStorage.getItem(SEEN_NOTIF_KEY) || 0);
      const unread = NOTIFS.filter((n) => n.id > lastSeen).length;
      const dot = document.getElementById("haNotifDot");
      if (dot && unread > 0) { dot.textContent = unread; dot.style.display = "inline-block"; }

      // تنبيه تحديث التطبيق إذا كان الإصدار أحدث
      if (out.latestVersion && out.latestVersion !== APP_VERSION && !sessionStorage.getItem("HA_UPD_SHOWN")) {
        sessionStorage.setItem("HA_UPD_SHOWN", "1");
        showUpdatePopup(out.latestVersion, out.updateUrl);
      }
    } catch (_) {}
  }

  function showUpdatePopup(ver, url) {
    const bg = document.createElement("div");
    bg.className = "ha-modal-bg";
    bg.innerHTML = `
      <div class="ha-modal" style="max-width:400px;text-align:center;">
        <h3 style="margin-top:0;color:#6B1D2F;">🚀 يتوفّر تحديث جديد للتطبيق (${escapeHtml(ver)})</h3>
        <p style="font-size:.9rem;color:#5F474C;">قم بالتحديث الآن للحصول على أحدث الدروس والميزات وتحسينات الأداء.</p>
        ${url ? `<a href="${escapeHtml(url)}" target="_blank" rel="noopener" class="ha-gate-btn wa-green" style="margin-bottom:8px;">⬇️ تحميل التحديث الآن</a>` : ""}
        <button type="button" class="ha-staff-btn-sm" style="width:100%;" id="haCloseUpd">لاحقًا</button>
      </div>`;
    document.body.appendChild(bg);
    document.getElementById("haCloseUpd").addEventListener("click", () => bg.remove());
  }

  function openNotificationsModal() {
    if (NOTIFS.length) localStorage.setItem(SEEN_NOTIF_KEY, String(NOTIFS[0].id));
    const dot = document.getElementById("haNotifDot");
    if (dot) dot.style.display = "none";
    const bg = document.createElement("div");
    bg.className = "ha-modal-bg";
    bg.innerHTML = `
      <div class="ha-modal">
        <div class="ha-modal-hdr"><strong>🔔 الإشعارات والتحديثات</strong><button type="button" class="ha-staff-btn-sm del" id="haCloseNf">إغلاق ×</button></div>
        ${NOTIFS.map((n) => `
          <div class="ha-staff-card">
            <div style="font-weight:800;color:#4A1220;">${escapeHtml(n.title)}</div>
            <div style="font-size:.86rem;margin:4px 0;">${escapeHtml(n.body)}</div>
            <div style="font-size:.75rem;color:#6C565B;">${escapeHtml(n.created_at)} ${n.link ? `• <a href="${escapeHtml(n.link)}" target="_blank">فتح الرابط</a>` : ""}</div>
          </div>`).join("") || `<p style="text-align:center;color:#6C565B;">لا توجد إشعارات جديدة حاليًّا.</p>`}
      </div>`;
    document.body.appendChild(bg);
    document.getElementById("haCloseNf").addEventListener("click", () => bg.remove());
  }

  // بوابة وليّ الأمر (PAR-)
  async function showParentPortal() {
    const res = await apiFetch("/api/parent/report");
    const d = await res.json().catch(() => null);
    if (!d || !d.ok) return;
    const bg = document.createElement("div");
    bg.className = "ha-modal-bg";
    bg.innerHTML = `
      <div class="ha-modal">
        <div class="ha-modal-hdr"><strong>👨‍👩‍👦 بوابة متابعة وليّ الأمر</strong><button type="button" class="ha-staff-btn-sm del" onclick="localStorage.removeItem('${CODE_KEY}');location.reload();">خروج</button></div>
        <div class="ha-staff-card">
          <strong>${escapeHtml(d.studentName)}</strong>
          <div style="margin-top:6px;font-size:.88rem;">
            ⭐ النقاط: <strong>${d.stats.points || 0}</strong> • 🔥 الالتزام: <strong>${d.stats.streak_days || 0} يوم</strong><br>
            📚 الدروس المنجزة: <strong>${d.stats.lessons_done || 0}</strong> • 📝 الاختبارات: <strong>${d.stats.quizzes_done || 0}</strong>
          </div>
        </div>
        <div style="font-weight:800;margin:8px 0;">نتائج المختبر التشخيصيّ الأخيرة:</div>
        ${(d.diags || []).map((x) => `<div class="ha-staff-card" style="font-size:.84rem;"><strong>${escapeHtml(x.lesson_title)}</strong><br>واثق: ${x.confident_count} • متردّد: ${x.hesitant_count} • فجوة: ${x.gap_count}</div>`).join("") || "<p>لا توجد نتائج تشخيصيّة بعد.</p>"}
      </div>`;
    document.body.appendChild(bg);
  }

  // نافذة الدخول والتسجيل والاشتراك (مع الكوبون والإحالة)
  function showLoginGate(errorMsg = "") {
    const old = document.getElementById("ha-gate-overlay");
    if (old) old.remove();
    const tName = PRICING?.tenant?.platformTitle || "منصّة الأستاذ حسّان الحموي التعليميّة";
    const bg = document.createElement("div");
    bg.id = "ha-gate-overlay";
    bg.className = "ha-modal-bg";
    bg.innerHTML = `
      <div class="ha-modal">
        <h3 style="margin:0 0 10px;text-align:center;color:#4A1220;">${escapeHtml(tName)}</h3>
        <div class="ha-gate-tabs">
          <button type="button" class="ha-gate-tab active" data-gt="login">🔑 دخول بكود</button>
          <button type="button" class="ha-gate-tab" data-gt="sub">💳 اشتراك</button>
          <button type="button" class="ha-gate-tab" data-gt="vis">👀 زائر</button>
          <button type="button" class="ha-gate-tab" data-gt="tch">👨‍🏫 أستاذ</button>
        </div>
        <div id="haGateBody"></div>
      </div>`;
    document.body.appendChild(bg);

    function renderGateTab(tab) {
      const body = document.getElementById("haGateBody");
      if (tab === "login") {
        body.innerHTML = `
          <div class="ha-field"><label>أدخل كود التفعيل (طالب / وليّ أمر / أستاذ / مدير)</label><input id="haCodeInp" class="ha-gate-input" dir="ltr" placeholder="HA-XXXX-XXXX" /></div>
          <button type="button" class="ha-gate-btn" id="haLoginSubmit">دخول إلى المنصّة</button>
          <div id="haGateMsg" class="ha-gate-msg">${escapeHtml(errorMsg)}</div>`;
        document.getElementById("haLoginSubmit").addEventListener("click", async () => {
          const code = document.getElementById("haCodeInp").value.trim();
          const msg = document.getElementById("haGateMsg");
          if (!code) { msg.textContent = "أدخل الكود أوّلًا."; return; }
          msg.className = "ha-gate-msg info"; msg.textContent = "جارٍ التحقّق...";
          const ok = await attemptLogin(code);
          if (!ok.ok) { msg.className = "ha-gate-msg"; msg.textContent = ok.error || "كود غير صحيح."; }
          else bg.remove();
        });
      } else if (tab === "sub") {
        const courses = PRICING?.courses || [];
        let discountPct = 0;
        body.innerHTML = `
          <div class="ha-field"><label>الاسم الكامل</label><input id="subName" class="ha-gate-input" /></div>
          <div class="ha-field"><label>رقم الواتساب</label><input id="subPhone" class="ha-gate-input" dir="ltr" /></div>
          <div class="ha-field"><label>البريد الإلكترونيّ (اختياريّ)</label><input id="subEmail" class="ha-gate-input" dir="ltr" /></div>
          <div class="ha-field"><label>اختر المقرّرات:</label>
            <div style="max-height:130px;overflow:auto;border:1px solid #DFD0BD;border-radius:10px;padding:8px;background:#fff;">
              ${courses.map((c) => `<label style="display:flex;justify-content:space-between;padding:4px 0;font-size:.84rem;"><span><input type="checkbox" class="sub-c-cb" value="${escapeHtml(c.course_id)}" data-p="${c.price||0}" /> ${escapeHtml(c.title)}</span><strong>${fmtNum(c.price)} ل.س</strong></label>`).join("") || "لا توجد مقرّرات مدفوعة حاليًّا."}
            </div>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <div class="ha-field"><label>كوبون خصم (اختياريّ)</label><input id="subCoupon" class="ha-gate-input" dir="ltr" placeholder="BAC2026" /></div>
            <div class="ha-field"><label>كود دعوة صديق (اختياريّ)</label><input id="subRef" class="ha-gate-input" dir="ltr" placeholder="REF-XXXXX" /></div>
          </div>
          <div id="subTotalBox" style="font-weight:800;color:#1E7E4A;margin-bottom:8px;">المجموع: 0 ل.س</div>
          <button type="button" class="ha-gate-btn wa-green" id="subSendBtn">إرسال طلب الاشتراك</button>
          <div id="subMsg" class="ha-gate-msg"></div>`;
        const calcTotal = () => {
          let sum = 0;
          body.querySelectorAll(".sub-c-cb:checked").forEach((cb) => { sum += Number(cb.getAttribute("data-p") || 0); });
          const finalSum = Math.round(sum * (1 - discountPct / 100));
          document.getElementById("subTotalBox").textContent = `المجموع: ${fmtNum(finalSum)} ل.س` + (discountPct ? ` (بعد خصم ${discountPct}%)` : "");
          return finalSum;
        };
        body.querySelectorAll(".sub-c-cb").forEach((cb) => cb.addEventListener("change", calcTotal));
        document.getElementById("subCoupon").addEventListener("blur", async (e) => {
          const code = e.target.value.trim(); if (!code) { discountPct = 0; calcTotal(); return; }
          const r = await fetch(`${WORKER_BASE}/api/coupon/check?code=${encodeURIComponent(code)}`);
          const d = await r.json().catch(() => null);
          discountPct = d && d.ok ? d.discountPct : 0;
          calcTotal();
        });
        document.getElementById("subSendBtn").addEventListener("click", async () => {
          const picked = Array.from(body.querySelectorAll(".sub-c-cb:checked")).map((cb) => cb.value);
          const msg = document.getElementById("subMsg");
          const r = await fetch(`${WORKER_BASE}/api/subscribe`, {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              studentName: document.getElementById("subName").value.trim(),
              phone: document.getElementById("subPhone").value.trim(),
              email: document.getElementById("subEmail").value.trim(),
              tenantId: URL_TENANT, courseIds: picked.join(","), totalPrice: calcTotal(),
              couponCode: document.getElementById("subCoupon").value.trim(),
              referralCode: document.getElementById("subRef").value.trim(),
            }),
          });
          const out = await r.json().catch(() => null);
          msg.className = out && out.ok ? "ha-gate-msg ok" : "ha-gate-msg";
          msg.textContent = (out && (out.message || out.error)) || "تعذّر الإرسال.";
        });
      } else if (tab === "vis") {
        body.innerHTML = `
          <div class="ha-field"><label>الاسم</label><input id="vName" class="ha-gate-input" /></div>
          <div class="ha-field"><label>الهاتف</label><input id="vPhone" class="ha-gate-input" dir="ltr" /></div>
          <div class="ha-field"><label>البريد الإلكترونيّ (لإرسال الكود)</label><input id="vEmail" class="ha-gate-input" dir="ltr" /></div>
          <button type="button" class="ha-gate-btn" id="vBtn">إرسال كود الزائر</button>
          <div id="vMsg" class="ha-gate-msg"></div>`;
        document.getElementById("vBtn").addEventListener("click", async () => {
          const r = await fetch(`${WORKER_BASE}/api/visitor/register`, {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ studentName: document.getElementById("vName").value, phone: document.getElementById("vPhone").value, email: document.getElementById("vEmail").value }),
          });
          const out = await r.json().catch(() => null);
          const msg = document.getElementById("vMsg");
          msg.className = out && out.ok ? "ha-gate-msg ok" : "ha-gate-msg";
          msg.textContent = (out && (out.message || out.error)) || "فشل التسجيل.";
        });
      } else if (tab === "tch") {
        body.innerHTML = `
          <div class="ha-field"><label>الاسم الكامل</label><input id="tName" class="ha-gate-input" /></div>
          <div class="ha-field"><label>رقم الواتساب</label><input id="tPhone" class="ha-gate-input" dir="ltr" /></div>
          <div class="ha-field"><label>البريد الإلكترونيّ</label><input id="tEmail" class="ha-gate-input" dir="ltr" /></div>
          <div class="ha-field"><label>التخصّص</label><input id="tSpec" class="ha-gate-input" /></div>
          <div class="ha-field"><label>نبذة وسيرة ذاتيّة</label><textarea id="tCv" class="ha-textarea" rows="3"></textarea></div>
          <button type="button" class="ha-gate-btn" id="tBtn">تقديم طلب استضافة منصّة</button>
          <div id="tMsg" class="ha-gate-msg"></div>`;
        document.getElementById("tBtn").addEventListener("click", async () => {
          const r = await fetch(`${WORKER_BASE}/api/teacher/apply`, {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ fullName: document.getElementById("tName").value, phone: document.getElementById("tPhone").value, email: document.getElementById("tEmail").value, specialty: document.getElementById("tSpec").value, cvText: document.getElementById("tCv").value }),
          });
          const out = await r.json().catch(() => null);
          const msg = document.getElementById("tMsg");
          msg.className = out && out.ok ? "ha-gate-msg ok" : "ha-gate-msg";
          msg.textContent = (out && (out.message || out.error)) || "فشل التقديم.";
        });
      }
    }

    bg.querySelectorAll(".ha-gate-tab").forEach((b) => b.addEventListener("click", () => {
      bg.querySelectorAll(".ha-gate-tab").forEach((x) => x.classList.remove("active"));
      b.classList.add("active");
      renderGateTab(b.getAttribute("data-gt"));
    }));
    renderGateTab("login");
  }

  async function attemptLogin(code) {
    const res = await fetch(`${WORKER_BASE}/api/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code, deviceId: getDeviceId() }),
    });
    const out = await res.json().catch(() => ({ ok: false, error: "خطأ في الاتصال بالخادم." }));
    if (out && out.ok) {
      localStorage.setItem(CODE_KEY, code);
      SESSION = out;
      window.HA_SESSION = out;
      if (out.tenant) applyTenantBranding(out.tenant);
      renderTopBar(out);
      applyWatermark(out);
      if (out.isParent) showParentPortal();
      else checkNotificationsAndUpdates();
    }
    return out;
  }

  window.addEventListener("DOMContentLoaded", async () => {
    injectStyles();
    await loadPricing();
    const saved = localStorage.getItem(CODE_KEY);
    if (saved) {
      const res = await attemptLogin(saved);
      if (!res.ok) showLoginGate(res.error || "");
    } else {
      showLoginGate("");
    }
  });
})();
(function () {
  const { apiFetch, escapeHtml } = window.HA_API;

  // ============================================================
  // 1) حقيبة أدوات الطالب (لوحة الشرف + أخطائي + ملاحظاتي + المصحّح الذكيّ + خطّة المراجعة + كود الدعوة ووليّ الأمر)
  // ============================================================
  window.HA_OPEN_STUDENT_TOOLS = function (session) {
    const old = document.getElementById("ha-tools-modal");
    if (old) old.remove();
    const feats = session.features || {};
    const bg = document.createElement("div");
    bg.id = "ha-tools-modal";
    bg.className = "ha-modal-bg";
    bg.innerHTML = `
      <div class="ha-modal" style="max-width:640px;">
        <div class="ha-modal-hdr">
          <strong>🎒 حقيبة أدوات الطالب</strong>
          <button type="button" class="ha-staff-btn-sm del" id="haCloseTools">إغلاق ×</button>
        </div>
        <div class="ha-gate-tabs" id="haToolsTabs">
          ${feats.leaderboard ? `<button type="button" class="ha-gate-tab active" data-st="lb">🏆 لوحة الشرف</button>` : ""}
          ${feats.mistakes_bank ? `<button type="button" class="ha-gate-tab" data-st="mis">❌ أخطائي</button>` : ""}
          ${feats.student_notes ? `<button type="button" class="ha-gate-tab" data-st="notes">📝 ملاحظاتي</button>` : ""}
          ${feats.ai_essay_grader ? `<button type="button" class="ha-gate-tab" data-st="essay">✍️ المصحّح الذكيّ</button>` : ""}
          ${feats.ai_study_plan ? `<button type="button" class="ha-gate-tab" data-st="plan">📅 خطّة المراجعة</button>` : ""}
          <button type="button" class="ha-gate-tab" data-st="info">🆔 أكوادي</button>
        </div>
        <div id="haToolsBody"></div>
      </div>`;
    document.body.appendChild(bg);
    document.getElementById("haCloseTools").addEventListener("click", () => bg.remove());

    async function renderTool(tab) {
      const body = document.getElementById("haToolsBody");
      body.innerHTML = `<div style="text-align:center;padding:18px;color:#6C565B;">جارٍ التحميل...</div>`;

      if (tab === "lb") {
        const res = await apiFetch("/api/student/leaderboard");
        const d = await res.json().catch(() => null);
        const list = (d && d.leaders) || [];
        body.innerHTML = list.map((x, i) => `
          <div class="ha-staff-card" style="display:flex;justify-content:space-between;align-items:center;">
            <div><strong>#${i + 1} ${escapeHtml(x.student_name)}</strong><br><small>🔥 ${x.streak_days || 1} يوم • 📝 ${x.quizzes_done || 0} اختبار</small></div>
            <strong style="color:#1E7E4A;font-size:1rem;">⭐ ${x.points || 0}</strong>
          </div>`).join("") || `<p style="text-align:center;">لا توجد نقاط مسجّلة بعد.</p>`;
      } else if (tab === "mis") {
        const res = await apiFetch("/api/student/mistakes");
        const d = await res.json().catch(() => null);
        const list = (d && d.mistakes) || [];
        body.innerHTML = list.map((m) => `
          <div class="ha-staff-card">
            <div style="font-weight:800;color:#4A1220;">${escapeHtml(m.question_text)}</div>
            <div style="font-size:.84rem;margin:6px 0;">
              <span style="color:#B4232C;">إجابتك: ${escapeHtml(m.student_answer || "—")}</span><br>
              <span style="color:#1E7E4A;"><strong>الصحيح:</strong> ${escapeHtml(m.correct_answer)}</span>
            </div>
            <button type="button" class="ha-staff-btn-sm ok" data-del-mis="${m.id}">✅ أتقنتُه (حذف)</button>
          </div>`).join("") || `<p style="text-align:center;">بنك أخطائك فارغ — أحسنت!</p>`;
        body.querySelectorAll("[data-del-mis]").forEach((b) => b.addEventListener("click", async () => {
          await apiFetch("/api/student/mistakes", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ deleteId: Number(b.getAttribute("data-del-mis")) }) });
          renderTool("mis");
        }));
      } else if (tab === "notes") {
        const res = await apiFetch("/api/student/notes");
        const d = await res.json().catch(() => null);
        const list = (d && d.notes) || [];
        body.innerHTML = `
          <div class="ha-staff-card">
            <div class="ha-field"><label>عنوان الدرس / المقرّر</label><input id="ntTitle" class="ha-gate-input" placeholder="مثال: النحو - الحال" /></div>
            <div class="ha-field"><label>ملاحظتك الشخصيّة</label><textarea id="ntText" class="ha-textarea" rows="3"></textarea></div>
            <button type="button" class="ha-gate-btn" id="ntSaveBtn">💾 حفظ الملاحظة</button>
          </div>
          ${list.map((n) => `<div class="ha-staff-card"><strong>${escapeHtml(n.lesson_id)}</strong><div style="font-size:.86rem;margin-top:4px;white-space:pre-wrap;">${escapeHtml(n.note_text)}</div></div>`).join("")}`;
        document.getElementById("ntSaveBtn").addEventListener("click", async () => {
          const title = document.getElementById("ntTitle").value.trim(), txt = document.getElementById("ntText").value.trim();
          if (!title || !txt) return alert("اكتب العنوان والملاحظة.");
          await apiFetch("/api/student/notes", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ courseId: "general", lessonId: title, noteText: txt }) });
          renderTool("notes");
        });
      } else if (tab === "essay") {
        body.innerHTML = `
          <div class="ha-staff-card">
            <div class="ha-field"><label>السؤال أو الجملة المطلوب إعرابها</label><input id="esQ" class="ha-gate-input" placeholder="مثال: أعرب: جاء الطالبُ مسرعًا" /></div>
            <div class="ha-field"><label>إجابتك</label><textarea id="esA" class="ha-textarea" rows="4" placeholder="اكتب إجابتك هنا..."></textarea></div>
            <button type="button" class="ha-gate-btn" id="esBtn">✍️ صحّح إجابتي بالذكاء الاصطناعيّ</button>
            <div id="esOut" style="margin-top:10px;font-size:.88rem;white-space:pre-wrap;"></div>
          </div>`;
        document.getElementById("esBtn").addEventListener("click", async () => {
          const out = document.getElementById("esOut");
          out.textContent = "جارٍ التصحيح...";
          const r = await apiFetch("/api/student/ai/grade-essay", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ question: document.getElementById("esQ").value, answer: document.getElementById("esA").value }) });
          const d = await r.json().catch(() => null);
          out.textContent = (d && (d.reply || d.error)) || "تعذّر التصحيح.";
        });
      } else if (tab === "plan") {
        body.innerHTML = `
          <div class="ha-staff-card">
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
              <div class="ha-field"><label>تاريخ الامتحان</label><input id="plDate" type="date" class="ha-gate-input" /></div>
              <div class="ha-field"><label>ساعات الدراسة يوميًّا</label><input id="plHrs" type="number" class="ha-gate-input" value="3" min="1" max="14" /></div>
            </div>
            <div class="ha-field"><label>نقاط الضعف أو الدروس الصعبة</label><input id="plGaps" class="ha-gate-input" placeholder="مثال: النواسخ، المشتقّات..." /></div>
            <button type="button" class="ha-gate-btn" id="plBtn">📅 ولّد خطّة مراجعتي</button>
            <div id="plOut" style="margin-top:10px;font-size:.88rem;white-space:pre-wrap;"></div>
          </div>`;
        document.getElementById("plBtn").addEventListener("click", async () => {
          const out = document.getElementById("plOut");
          out.textContent = "جارٍ بناء خطّتك الشخصيّة...";
          const r = await apiFetch("/api/student/ai/study-plan", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ examDate: document.getElementById("plDate").value, hoursPerDay: Number(document.getElementById("plHrs").value), gaps: document.getElementById("plGaps").value, courses: session.allowedCourses }) });
          const d = await r.json().catch(() => null);
          out.textContent = (d && (d.reply || d.error)) || "تعذّر التوليد.";
        });
      } else if (tab === "info") {
        body.innerHTML = `
          <div class="ha-staff-card">
            <div><strong>كود الطالب:</strong> <code dir="ltr">${escapeHtml(session.code)}</code></div>
            ${session.parentCode ? `<div style="margin-top:6px;"><strong>👨‍👩‍👦 كود متابعة وليّ الأمر:</strong> <code dir="ltr">${escapeHtml(session.parentCode)}</code><br><small>يمكن لوليّ أمرك الدخول به لمتابعة تقدّمك دون استهلاك أجهزتك.</small></div>` : ""}
            ${session.referralCode ? `<div style="margin-top:8px;"><strong>🎁 كود دعوة الأصدقاء:</strong> <code dir="ltr">${escapeHtml(session.referralCode)}</code><br><small>عند اشتراك صديقك بهذا الكود تحصل تلقائيًّا على +5 أيّام مجانيّة!</small></div>` : ""}
          </div>`;
      }
    }

    bg.querySelectorAll("#haToolsTabs .ha-gate-tab").forEach((b) => b.addEventListener("click", () => {
      bg.querySelectorAll("#haToolsTabs .ha-gate-tab").forEach((x) => x.classList.remove("active"));
      b.classList.add("active");
      renderTool(b.getAttribute("data-st"));
    }));
    const firstTab = bg.querySelector("#haToolsTabs .ha-gate-tab");
    if (firstTab) renderTool(firstTab.getAttribute("data-st"));
  };

  // ============================================================
  // 2) لوحة التحكّم الشاملة على الهاتف (المدير العامّ + المشرفون + الأساتذة)
  // ============================================================
  window.HA_OPEN_STAFF = async function () {
    const old = document.getElementById("ha-staff-modal");
    if (old) old.remove();
    const bg = document.createElement("div");
    bg.id = "ha-staff-modal";
    bg.className = "ha-modal-bg";
    bg.innerHTML = `
      <div class="ha-modal" style="max-width:720px;">
        <div class="ha-modal-hdr">
          <strong id="stfTitle">⚙️ لوحة التحكّم</strong>
          <button type="button" class="ha-staff-btn-sm del" id="stfClose">إغلاق ×</button>
        </div>
        <div class="ha-gate-tabs" id="stfTabs"></div>
        <div id="stfBody"><div style="text-align:center;padding:20px;">جارٍ تحميل لوحة التحكّم...</div></div>
      </div>`;
    document.body.appendChild(bg);
    document.getElementById("stfClose").addEventListener("click", () => bg.remove());

    let DATA = null;
    let CUR_TAB = "codes";

    async function loadDashboard() {
      const res = await apiFetch("/api/staff/dashboard");
      const out = await res.json().catch(() => null);
      if (!out || !out.ok) {
        document.getElementById("stfBody").innerHTML = `<div class="ha-gate-msg">${escapeHtml((out && out.error) || "تعذّر التحميل.")}</div>`;
        return;
      }
      DATA = out;
      document.getElementById("stfTitle").textContent = `⚙️ لوحة التحكّم — ${out.staffName}`;

      const tabs = [
        { id: "codes", label: `🔑 الأكواد (${(out.codes || []).length})` },
        { id: "courses", label: `📚 المقرّرات (${(out.courses || []).length})` },
        { id: "builder", label: "✨ منشئ دروس واختبارات" },
        { id: "requests", label: `📩 الطلبات (${(out.requests || []).filter((r) => r.status === "pending").length})` },
        { id: "qa", label: `💬 الأسئلة (${(out.questions || []).filter((q) => !q.answer).length})` },
        { id: "notifs", label: "🔔 إشعار" },
        { id: "profile", label: "🎨 الهويّة والماليّة" },
      ];
      if (out.role === "super_admin") {
        tabs.push({ id: "tenants", label: `🏫 الأساتذة (${(out.tenants || []).length})` });
        tabs.push({ id: "tapps", label: `👨‍🏫 طلبات (${(out.teacherApps || []).filter((a) => a.status === "pending").length})` });
      }

      const tabsEl = document.getElementById("stfTabs");
      tabsEl.innerHTML = tabs.map((t) => `<button type="button" class="ha-gate-tab${t.id === CUR_TAB ? " active" : ""}" data-tb="${t.id}">${t.label}</button>`).join("");
      tabsEl.querySelectorAll(".ha-gate-tab").forEach((b) => b.addEventListener("click", () => {
        CUR_TAB = b.getAttribute("data-tb");
        tabsEl.querySelectorAll(".ha-gate-tab").forEach((x) => x.classList.remove("active"));
        b.classList.add("active");
        renderTab();
      }));
      renderTab();
    }

    function renderTab() {
      const body = document.getElementById("stfBody");
      const d = DATA;

      // 1. تبويب الأكواد (مع مربّعات اختيار المقرّرات والصفوف + تعديل وتمديد وتصفير وحذف)
      if (CUR_TAB === "codes") {
        const courses = d.courses || [];
        body.innerHTML = `
          <div class="ha-staff-card">
            <div style="font-weight:800;color:#4A1220;margin-bottom:8px;">➕ إنشاء كود جديد</div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
              <div class="ha-field"><label>الاسم</label><input id="ncName" class="ha-gate-input" placeholder="اسم الطالب أو المشرف" /></div>
              <div class="ha-field"><label>الشعبة / المجموعة (اختياريّ)</label><input id="ncGroup" class="ha-gate-input" placeholder="مثال: شعبة المكثّفة" /></div>
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;">
              <div class="ha-field"><label>الأيّام (0=مفتوح)</label><input id="ncDays" type="number" class="ha-gate-input" value="30" /></div>
              <div class="ha-field"><label>الأجهزة</label><input id="ncDev" type="number" class="ha-gate-input" value="2" /></div>
              <div class="ha-field"><label>ذكاء يوميّ</label><input id="ncAi" type="number" class="ha-gate-input" value="0" /></div>
            </div>
            ${d.role === "super_admin" ? `<div class="ha-field"><label>الدور</label><select id="ncRole" class="ha-select"><option value="student">طالب</option><option value="supervisor">مشرف</option><option value="teacher">أستاذ</option></select></div>` : ""}
            <div class="ha-field"><label>اختر المقرّرات المسموحة:</label>
              <div style="max-height:110px;overflow:auto;border:1px solid #DFD0BD;border-radius:8px;padding:6px;background:#FDFBF8;">
                <label style="display:block;font-size:.82rem;"><input type="checkbox" class="nc-c-cb" value="all" checked /> <strong>كلّ المقرّرات (all)</strong></label>
                ${courses.map((c) => `<label style="display:block;font-size:.82rem;"><input type="checkbox" class="nc-c-cb" value="${escapeHtml(c.course_id)}" /> ${escapeHtml(c.title)}</label>`).join("")}
              </div>
            </div>
            <button type="button" class="ha-gate-btn ok" id="ncBtn">توليد الكود</button>
            <div id="ncMsg" class="ha-gate-msg"></div>
          </div>
          ${(d.codes || []).map((c) => `
            <div class="ha-staff-card">
              <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;">
                <div><strong>${escapeHtml(c.student_name)}</strong> <code dir="ltr">${escapeHtml(c.code)}</code> ${c.group_name ? `<span style="font-size:.75rem;background:#F7EBEE;padding:2px 6px;border-radius:6px;">${escapeHtml(c.group_name)}</span>` : ""}</div>
                <span style="font-size:.76rem;font-weight:800;color:${c.active ? "#1E7E4A" : "#B4232C"};">${c.active ? "مفعّل" : "موقوف"}</span>
              </div>
              <div style="font-size:.78rem;color:#6C565B;margin:4px 0;">النطاق: ${escapeHtml(c.allowed_courses)} • الانتهاء: ${c.expires_at ? escapeHtml(c.expires_at.slice(0, 10)) : "مفتوح"} ${c.parent_code ? `• وليّ أمر: <code>${escapeHtml(c.parent_code)}</code>` : ""}</div>
              <div>
                <button type="button" class="ha-staff-btn-sm ${c.active ? "del" : "ok"}" data-ctog="${escapeHtml(c.code)}" data-act="${c.active ? 0 : 1}">${c.active ? "إيقاف" : "تفعيل"}</button>
                <button type="button" class="ha-staff-btn-sm" data-cexp="${escapeHtml(c.code)}">📅 تمديد</button>
                <button type="button" class="ha-staff-btn-sm" data-crst="${escapeHtml(c.code)}">🔄 تصفير أجهزة</button>
                <button type="button" class="ha-staff-btn-sm del" data-cdel="${escapeHtml(c.code)}">🗑️ حذف</button>
              </div>
            </div>`).join("")}`;

        document.getElementById("ncBtn").addEventListener("click", async () => {
          const picked = Array.from(body.querySelectorAll(".nc-c-cb:checked")).map((cb) => cb.value);
          const allowedCourses = picked.includes("all") || !picked.length ? "all" : picked.join(",");
          const r = await apiFetch("/api/staff/code/create", {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              studentName: document.getElementById("ncName").value.trim(),
              groupName: document.getElementById("ncGroup").value.trim(),
              days: Number(document.getElementById("ncDays").value || 0),
              maxDevices: Number(document.getElementById("ncDev").value || 2),
              dailyAiLimit: Number(document.getElementById("ncAi").value || 0),
              role: document.getElementById("ncRole") ? document.getElementById("ncRole").value : "student",
              allowedCourses,
            }),
          });
          const out = await r.json().catch(() => null);
          const msg = document.getElementById("ncMsg");
          if (out && out.ok) { msg.className = "ha-gate-msg ok"; msg.textContent = `✅ الكود: ${out.code}` + (out.parentCode ? ` | وليّ الأمر: ${out.parentCode}` : ""); loadDashboard(); }
          else { msg.className = "ha-gate-msg"; msg.textContent = (out && out.error) || "فشل الإنشاء."; }
        });

        body.querySelectorAll("[data-ctog]").forEach((b) => b.addEventListener("click", async () => {
          await apiFetch("/api/staff/code/toggle", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: b.getAttribute("data-ctog"), active: b.getAttribute("data-act") === "1" }) });
          loadDashboard();
        }));
        body.querySelectorAll("[data-cexp]").forEach((b) => b.addEventListener("click", async () => {
          const days = prompt("عدد الأيّام الجديدة من اليوم (0=مفتوح):", "30"); if (days === null) return;
          await apiFetch("/api/staff/code/update", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: b.getAttribute("data-cexp"), action: "expiry", days: Number(days) }) });
          loadDashboard();
        }));
        body.querySelectorAll("[data-crst]").forEach((b) => b.addEventListener("click", async () => {
          if (!confirm("تصفير أجهزة هذا الكود؟")) return;
          await apiFetch("/api/staff/code/update", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: b.getAttribute("data-crst"), action: "reset_devices" }) });
          alert("تمّ تصفير الأجهزة.");
        }));
        body.querySelectorAll("[data-cdel]").forEach((b) => b.addEventListener("click", async () => {
          if (!confirm("حذف هذا الكود نهائيًّا؟")) return;
          await apiFetch("/api/staff/code/update", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: b.getAttribute("data-cdel"), action: "delete" }) });
          loadDashboard();
        }));
        return;
      }

      // 2. تبويب المقرّرات (تعديل مباشر + حذف)
      if (CUR_TAB === "courses") {
        body.innerHTML = (d.courses || []).map((c) => `
          <div class="ha-staff-card">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
              <strong>${escapeHtml(c.title)}</strong>
              <div>
                <button type="button" class="ha-staff-btn-sm ok" data-ced="${escapeHtml(c.course_id)}">✏️ تعديل مباشر</button>
                <button type="button" class="ha-staff-btn-sm del" data-cdl="${escapeHtml(c.course_id)}">🗑️</button>
              </div>
            </div>
            <div style="font-size:.78rem;color:#6C565B;">المعرّف: ${escapeHtml(c.course_id)} • السعر: ${c.price} ل.س • الإتاحة: ${escapeHtml(c.access_mode)}</div>
          </div>`).join("") || "<p style='text-align:center;'>لا توجد مقرّرات بعد.</p>";

        body.querySelectorAll("[data-cdl]").forEach((b) => b.addEventListener("click", async () => {
          if (!confirm("حذف هذا المقرّر نهائيًّا؟")) return;
          await apiFetch("/api/staff/course/delete", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ courseId: b.getAttribute("data-cdl") }) });
          loadDashboard();
        }));
        body.querySelectorAll("[data-ced]").forEach((b) => b.addEventListener("click", async () => {
          const cid = b.getAttribute("data-ced");
          const r = await apiFetch(`/api/staff/course/get?id=${encodeURIComponent(cid)}`);
          const out = await r.json().catch(() => null);
          if (!out || !out.ok) return alert((out && out.error) || "فشل الجلب.");
          body.innerHTML = `
            <div class="ha-staff-card">
              <div class="ha-field"><label>اسم المقرّر</label><input id="edT" class="ha-gate-input" value="${escapeHtml(out.title)}" /></div>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                <div class="ha-field"><label>السعر (ل.س)</label><input id="edP" type="number" class="ha-gate-input" value="${out.price || 0}" /></div>
                <div class="ha-field"><label>الإتاحة</label><select id="edM" class="ha-select"><option value="paid"${out.accessMode === "paid" ? " selected" : ""}>باشتراك</option><option value="free_activated"${out.accessMode === "free_activated" ? " selected" : ""}>مجانيّ للمشتركين</option><option value="free_all"${out.accessMode === "free_all" ? " selected" : ""}>مجانيّ للجميع</option></select></div>
              </div>
              <div class="ha-field"><label>محتوى المقرّر (JSON)</label><textarea id="edJ" class="ha-textarea" dir="ltr" rows="10">${escapeHtml(out.payload)}</textarea></div>
              <button type="button" class="ha-gate-btn ok" id="edSv">💾 حفظ التعديلات</button>
              <button type="button" class="ha-staff-btn-sm" style="width:100%;margin-top:6px;" id="edBk">رجوع</button>
            </div>`;
          document.getElementById("edBk").addEventListener("click", renderTab);
          document.getElementById("edSv").addEventListener("click", async () => {
            const raw = document.getElementById("edJ").value.trim();
            try { JSON.parse(raw); } catch (e) { return alert("خطأ JSON: " + e.message); }
            const sv = await apiFetch("/api/staff/course/save", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ courseId: cid, tenantId: out.tenantId, title: document.getElementById("edT").value.trim(), price: Number(document.getElementById("edP").value || 0), accessMode: document.getElementById("edM").value, payload: raw }) });
            const svOut = await sv.json().catch(() => null);
            if (svOut && svOut.ok) { alert("✅ تمّ الحفظ."); loadDashboard(); } else alert((svOut && svOut.error) || "فشل الحفظ.");
          });
        }));
        return;
      }

      // 3. منشئ الدروس والاختبارات المرئيّ (بدون JSON) + مولّد الاختبارات بالذكاء الاصطناعيّ
      if (CUR_TAB === "builder") {
        let generatedQs = [];
        body.innerHTML = `
          <div class="ha-staff-card">
            <div style="font-weight:800;color:#4A1220;margin-bottom:8px;">✨ منشئ مقرّر / درس مرئيّ (مع فيديو وPDF ومولّد أسئلة بالذكاء)</div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
              <div class="ha-field"><label>معرّف المقرّر (إنكليزيّ)</label><input id="blId" class="ha-gate-input" dir="ltr" placeholder="g12s-arab-1" /></div>
              <div class="ha-field"><label>عنوان المقرّر</label><input id="blTitle" class="ha-gate-input" placeholder="العربيّة - البكالوريا" /></div>
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
              <div class="ha-field"><label>السعر (ل.س)</label><input id="blPrice" type="number" class="ha-gate-input" value="50000" /></div>
              <div class="ha-field"><label>تاريخ إتاحة الدرس (اختياريّ)</label><input id="blDate" type="date" class="ha-gate-input" /></div>
            </div>
            <div class="ha-field"><label>عنوان الدرس الأوّل</label><input id="blLTitle" class="ha-gate-input" placeholder="الدرس الأوّل: ..." /></div>
            <div class="ha-field"><label>رابط فيديو يوتيوب / درايف (اختياريّ)</label><input id="blVid" class="ha-gate-input" dir="ltr" placeholder="https://youtube.com/..." /></div>
            <div class="ha-field"><label>رابط ملفّ PDF أو صوتيّ (اختياريّ)</label><input id="blPdf" class="ha-gate-input" dir="ltr" placeholder="https://drive.google.com/..." /></div>
            <div class="ha-field"><label>نصّ وشرح الدرس</label><textarea id="blText" class="ha-textarea" rows="5" placeholder="اكتب أو الصق شرح الدرس هنا..."></textarea></div>
            <button type="button" class="ha-staff-btn-sm ok" id="blGenAi" style="width:100%;padding:9px;">🤖 ولّد 5 أسئلة اختبار تلقائيًّا من نصّ الدرس بالذكاء</button>
            <div id="blQsBox" style="margin:8px 0;font-size:.82rem;color:#1E7E4A;"></div>
            <button type="button" class="ha-gate-btn" id="blSave">💾 نشر وحفظ المقرّر فورًا</button>
          </div>`;

        document.getElementById("blGenAi").addEventListener("click", async () => {
          const box = document.getElementById("blQsBox");
          box.textContent = "جارٍ توليد الأسئلة عبر Gemini...";
          const r = await apiFetch("/api/staff/ai/generate-quiz", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ lessonText: document.getElementById("blText").value, count: 5 }) });
          const out = await r.json().catch(() => null);
          if (out && out.ok && Array.isArray(out.questions)) {
            generatedQs = out.questions;
            box.textContent = `✅ تمّ توليد ${generatedQs.length} أسئلة بنجاح وستُحفظ تلقائيًّا مع الدرس!`;
          } else box.textContent = (out && out.error) || "فشل التوليد.";
        });

        document.getElementById("blSave").addEventListener("click", async () => {
          const cid = document.getElementById("blId").value.trim(), title = document.getElementById("blTitle").value.trim();
          if (!cid || !title) return alert("أدخل المعرّف والعنوان.");
          const payloadObj = {
            id: cid, title, shortTitle: title,
            units: [{
              title: "الوحدة الأولى",
              lessons: [{
                title: document.getElementById("blLTitle").value.trim() || title,
                unlockDate: document.getElementById("blDate").value || "",
                videoUrl: document.getElementById("blVid").value.trim(),
                pdfUrl: document.getElementById("blPdf").value.trim(),
                content: document.getElementById("blText").value.trim(),
              }],
            }],
            questions: generatedQs,
          };
          const sv = await apiFetch("/api/staff/course/save", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ courseId: cid, title, price: Number(document.getElementById("blPrice").value || 0), accessMode: "paid", payload: JSON.stringify(payloadObj) }) });
          const svOut = await sv.json().catch(() => null);
          if (svOut && svOut.ok) { alert("✅ تمّ نشر المقرّر بنجاح!"); loadDashboard(); } else alert((svOut && svOut.error) || "فشل النشر.");
        });
        return;
      }

      // 4. طلبات الاشتراك
      if (CUR_TAB === "requests") {
        body.innerHTML = (d.requests || []).map((r) => `
          <div class="ha-staff-card">
            <div style="display:flex;justify-content:space-between;"><strong>${escapeHtml(r.student_name)}</strong><span>${escapeHtml(r.status)}</span></div>
            <div style="font-size:.8rem;color:#6C565B;margin:4px 0;">هاتف: ${escapeHtml(r.phone)} • ${r.total_price} ${escapeHtml(r.currency || "ل.س")} • ${escapeHtml(r.course_ids)}</div>
            <div>
              ${r.status === "pending" ? `<button type="button" class="ha-staff-btn-sm ok" data-rq="approve" data-id="${r.id}" data-days="${r.duration_days || 30}">اعتماد</button><button type="button" class="ha-staff-btn-sm" data-rq="reject" data-id="${r.id}">رفض</button>` : ""}
              <button type="button" class="ha-staff-btn-sm del" data-rq="delete" data-id="${r.id}">حذف</button>
            </div>
          </div>`).join("") || "<p style='text-align:center;'>لا توجد طلبات.</p>";
        body.querySelectorAll("[data-rq]").forEach((b) => b.addEventListener("click", async () => {
          const act = b.getAttribute("data-rq"), id = Number(b.getAttribute("data-id")), payload = { id, action: act };
          if (act === "approve") { const days = prompt("الأيّام:", b.getAttribute("data-days")); if (days === null) return; payload.days = Number(days); }
          const r = await apiFetch("/api/staff/requests/action", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
          const out = await r.json().catch(() => null);
          if (out && out.ok) { if (out.code) alert("الكود: " + out.code + "\nوليّ الأمر: " + (out.parentCode || "")); loadDashboard(); }
        }));
        return;
      }

      // 5. صندوق أسئلة الطلّاب
      if (CUR_TAB === "qa") {
        body.innerHTML = (d.questions || []).map((q) => `
          <div class="ha-staff-card">
            <strong>${escapeHtml(q.student_name)}</strong> <small>(${escapeHtml(q.lesson_title || q.course_id)})</small>
            <div style="margin:6px 0;font-size:.88rem;">❓ ${escapeHtml(q.question)}</div>
            ${q.answer ? `<div style="color:#1E7E4A;font-size:.84rem;">✅ ${escapeHtml(q.answer)}</div>` : `<button type="button" class="ha-staff-btn-sm ok" data-ans="${q.id}">💬 إجابة</button>`}
          </div>`).join("") || "<p style='text-align:center;'>لا توجد أسئلة من الطلّاب بعد.</p>";
        body.querySelectorAll("[data-ans]").forEach((b) => b.addEventListener("click", async () => {
          const ans = prompt("اكتب إجابتك للطالب:"); if (!ans) return;
          await apiFetch("/api/staff/qa/answer", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: Number(b.getAttribute("data-ans")), answer: ans, isPublic: true }) });
          loadDashboard();
        }));
        return;
      }

      // 6. إرسال إشعار فوريّ للطلّاب
      if (CUR_TAB === "notifs") {
        body.innerHTML = `
          <div class="ha-staff-card">
            <div class="ha-field"><label>عنوان الإشعار</label><input id="snTitle" class="ha-gate-input" placeholder="مثال: تمّ رفع درس جديد!" /></div>
            <div class="ha-field"><label>نصّ الإشعار</label><textarea id="snBody" class="ha-textarea" rows="3"></textarea></div>
            <button type="button" class="ha-gate-btn ok" id="snSend">🚀 إرسال الإشعار لطلّاب منصّتي</button>
          </div>`;
        document.getElementById("snSend").addEventListener("click", async () => {
          const r = await apiFetch("/api/staff/notifications/send", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title: document.getElementById("snTitle").value, body: document.getElementById("snBody").value }) });
          const out = await r.json().catch(() => null);
          if (out && out.ok) alert("✅ تمّ إرسال الإشعار بنجاح."); else alert((out && out.error) || "فشل الإرسال.");
        });
        return;
      }

      // 7. الهويّة + العلامة المائيّة + السجلّ الماليّ + رادار الخاملين
      if (CUR_TAB === "profile") {
        const t = d.tenant || {};
        const fin = d.finance || {};
        body.innerHTML = `
          <div class="ha-staff-card">
            <strong>💰 الملخّص الماليّ:</strong> ${fin.approvedCount || 0} اشتراك معتمد • <strong>${Number(fin.totalSalesSyp || 0).toLocaleString()} ل.س</strong> ${fin.totalSalesUsd ? `• ${fin.totalSalesUsd} $` : ""}
            ${d.tenantId !== "main" ? `<div style="margin-top:6px;font-size:.82rem;">🔗 رابط منصّتك الخاصّ: <code dir="ltr">${location.origin}/?t=${escapeHtml(d.tenantId)}</code></div>` : ""}
          </div>
          <div class="ha-staff-card">
            ${d.tenantId !== "main" ? `<div class="ha-field"><label>اسم منصّتك</label><input id="pfTitle" class="ha-gate-input" value="${escapeHtml(t.platform_title || "")}" /></div><div class="ha-field"><label>رقم واتسابك</label><input id="pfWa" class="ha-gate-input" dir="ltr" value="${escapeHtml(t.whatsapp || "")}" /></div>` : ""}
            <div class="ha-field"><label>📢 شريط الإعلانات أعلى المنصّة</label><input id="pfAnn" class="ha-gate-input" value="${escapeHtml(t.announcement || "")}" placeholder="اتركه فارغًا لإخفائه..." /></div>
            <label style="display:flex;align-items:center;gap:8px;margin:8px 0;font-weight:700;"><input id="pfWm" type="checkbox" ${t.allow_watermark ? "checked" : ""} /> تفعيل العلامة المائيّة (اسم وكود الطالب فوق الدروس)</label>
            <button type="button" class="ha-gate-btn ok" id="pfSave">💾 حفظ الإعدادات</button>
          </div>
          <div class="ha-staff-card">
            <strong>📡 رادار الطلّاب الخاملين (لم يدخلوا منذ 5 أيّام):</strong>
            ${(d.inactiveStudents || []).map((s) => `<div style="font-size:.82rem;padding:4px 0;border-bottom:1px solid #EFE5D8;">${escapeHtml(s.student_name)} (<code>${escapeHtml(s.code)}</code>)</div>`).join("") || "<p style='font-size:.82rem;'>جميع طلّابك نشيطون!</p>"}
          </div>`;
        document.getElementById("pfSave").addEventListener("click", async () => {
          await apiFetch("/api/staff/tenant/profile", {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              platformTitle: document.getElementById("pfTitle") ? document.getElementById("pfTitle").value : "",
              whatsapp: document.getElementById("pfWa") ? document.getElementById("pfWa").value : "",
              announcement: document.getElementById("pfAnn").value,
              allowWatermark: document.getElementById("pfWm").checked,
            }),
          });
          alert("✅ تمّ الحفظ.");
        });
        return;
      }

      // 8. مراقبة منصّات الأساتذة (للمدير العامّ)
      if (CUR_TAB === "tenants") {
        body.innerHTML = (d.tenants || []).map((t) => `
          <div class="ha-staff-card">
            <div style="display:flex;justify-content:space-between;"><strong>${escapeHtml(t.platform_title)}</strong><span>${t.active ? "مفعّلة" : "موقوفة"}</span></div>
            <div style="font-size:.8rem;color:#6C565B;margin:4px 0;">${escapeHtml(t.teacher_name)} • 📚 ${t.courses_count || 0} مقرّر • 👥 ${t.students_count || 0} طالب</div>
            <div>
              <a class="ha-staff-btn-sm" style="text-decoration:none;" target="_blank" href="${location.origin}/?t=${encodeURIComponent(t.tenant_id)}">👁️ تصفّح</a>
              <button type="button" class="ha-staff-btn-sm ${t.active ? "del" : "ok"}" data-ttog="${escapeHtml(t.tenant_id)}" data-act="${t.active ? 0 : 1}">${t.active ? "إيقاف" : "تفعيل"}</button>
              <button type="button" class="ha-staff-btn-sm del" data-tdel="${escapeHtml(t.tenant_id)}">🗑️ حذف</button>
            </div>
          </div>`).join("") || "<p style='text-align:center;'>لا توجد منصّات أساتذة بعد.</p>";
        body.querySelectorAll("[data-ttog]").forEach((b) => b.addEventListener("click", async () => {
          await apiFetch("/api/staff/tenants/toggle", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ tenantId: b.getAttribute("data-ttog"), active: b.getAttribute("data-act") === "1" }) });
          loadDashboard();
        }));
        body.querySelectorAll("[data-tdel]").forEach((b) => b.addEventListener("click", async () => {
          if (!confirm("حذف منصّة هذا الأستاذ نهائيًّا؟")) return;
          await apiFetch("/api/staff/tenants/delete", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ tenantId: b.getAttribute("data-tdel") }) });
          loadDashboard();
        }));
        return;
      }

      // 9. طلبات استضافة الأساتذة (للمدير العامّ)
      if (CUR_TAB === "tapps") {
        body.innerHTML = (d.teacherApps || []).map((a) => `
          <div class="ha-staff-card">
            <strong>${escapeHtml(a.full_name)}</strong> (${escapeHtml(a.specialty)}) — <span>${escapeHtml(a.status)}</span>
            <div style="font-size:.8rem;color:#6C565B;margin:4px 0;">هاتف: ${escapeHtml(a.phone)}<br>${escapeHtml(a.cv_text)}</div>
            ${a.status === "pending" ? `<button type="button" class="ha-staff-btn-sm ok" data-ta="approve" data-id="${a.id}">اعتماد وإنشاء منصّة</button><button type="button" class="ha-staff-btn-sm del" data-ta="reject" data-id="${a.id}">رفض</button>` : ""}
          </div>`).join("") || "<p style='text-align:center;'>لا توجد طلبات أساتذة.</p>";
        body.querySelectorAll("[data-ta]").forEach((b) => b.addEventListener("click", async () => {
          const act = b.getAttribute("data-ta"), id = Number(b.getAttribute("data-id"));
          const r = await apiFetch("/api/staff/teacher/action", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, action: act, allowDiag: true, allowAi: true, days: 30 }) });
          const out = await r.json().catch(() => null);
          if (out && out.ok) { if (out.code) alert(`تمّ إنشاء المنصّة!\nكود الأستاذ: ${out.code}\nالرابط: ${location.origin}/?t=${out.tenantId}`); loadDashboard(); }
        }));
      }
    }

    loadDashboard();
  };
})();
