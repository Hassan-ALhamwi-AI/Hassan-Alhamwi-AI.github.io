/*
 * بوابة الحماية والتحقّق من أكواد التفعيل وتسجيل الدخول (auth.js)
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

  const COUNTRY_CODES = [
    { code: "+963", label: "🇸🇾 سوريا (+963)" },
    { code: "+961", label: "🇱🇧 لبنان (+961)" },
    { code: "+962", label: "🇯🇴 الأردن (+962)" },
    { code: "+966", label: "🇸🇦 السعوديّة (+966)" },
    { code: "+971", label: "🇦🇪 الإمارات (+971)" },
    { code: "+965", label: "🇰🇼 الكويت (+965)" },
    { code: "+974", label: "🇶🇦 قطر (+974)" },
    { code: "+964", label: "🇮🇶 العراق (+964)" },
    { code: "+20",  label: "🇪🇬 مصر (+20)" },
    { code: "+90",  label: "🇹🇷 تركيا (+90)" },
    { code: "+49",  label: "🇩🇪 ألمانيا (+49)" },
    { code: "+46",  label: "🇸🇪 السويد (+46)" },
    { code: "+31",  label: "🇳🇱 هولندا (+31)" },
    { code: "+1",   label: "🇺🇸 أمريكا/كندا (+1)" }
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

  // حقن ترويستَي الكود والجهاز تلقائيًّا مع الطلبات المحميّة فقط
  window.fetch = async function (input, init) {
    const urlStr = typeof input === "string" ? input : (input && input.url) || "";
    const isPublicEndpoint =
      urlStr.includes("/api/login") ||
      urlStr.includes("/api/visitor/register") ||
      urlStr.includes("/api/subscribe") ||
      urlStr.includes("/api/pricing");
    const isWorkerReq = urlStr.startsWith(WORKER_BASE) && !isPublicEndpoint;

    if (isWorkerReq) {
      init = Object.assign({}, init);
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

  // تسجيل فتح المقرّرات تلقائيًّا في سجلّ لوحة الإدارة
  function logCourseOpen(courseId) {
    if (!courseId || !activeSession || courseId === lastLoggedCourse) return;
    lastLoggedCourse = courseId;
    origFetch(`${WORKER_BASE}/api/log`, {
      method: "POST",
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
      if (decodeURIComponent(k || "") === "course") {
        return decodeURIComponent(v || "");
      }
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

  // منع فتح مقرّر غير مشمول في اشتراك الطالب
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

  // تنسيقات بوابة الدخول الخارجيّة وشريط الطالب
  const style = document.createElement("style");
  style.textContent = `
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
      max-width: 470px;
      max-height: 95vh;
      overflow-y: auto;
      background: #FFFDF9;
      border: 2px solid #B8862D;
      border-top: 6px solid #6B1D2F;
      border-radius: 16px;
      padding: 22px 20px;
      box-shadow: 0 14px 36px rgba(74, 18, 32, 0.16);
      text-align: center;
    }
    .ha-gate-avatar {
      width: 92px;
      height: 92px;
      border-radius: 50%;
      object-fit: cover;
      border: 3px solid #B8862D;
      box-shadow: 0 6px 18px rgba(74, 18, 32, 0.16);
      margin: 0 auto 10px;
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
      font-size: 0.8rem;
      font-weight: 700;
      margin-bottom: 8px;
    }
    .ha-gate-title {
      font-family: "Amiri", "Tajawal", serif;
      color: #4A1220;
      font-size: 1.42rem;
      margin-bottom: 6px;
      line-height: 1.45;
    }
    .ha-gate-tabs {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 6px;
      margin: 12px 0 14px;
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
      transition: all 0.18s;
    }
    .ha-gate-tab.active {
      background: #6B1D2F;
      color: #FFFDF9;
      box-shadow: 0 2px 8px rgba(74, 18, 32, 0.22);
    }
    .ha-gate-pane { display: none; text-align: right; }
    .ha-gate-pane.active { display: block; }
    .ha-gate-desc {
      color: #5F474C;
      font-size: 0.89rem;
      margin-bottom: 12px;
      line-height: 1.7;
      text-align: center;
    }
    .ha-field { margin-bottom: 10px; }
    .ha-field label {
      display: block;
      font-size: 0.82rem;
      font-weight: 700;
      color: #4A1220;
      margin-bottom: 4px;
    }
    .ha-gate-input, .ha-select {
      width: 100%;
      padding: 10px 12px;
      border: 1.5px solid #DFD0BD;
      border-radius: 10px;
      font-family: inherit;
      font-size: 0.94rem;
      color: #2A191D;
      background: #FFFFFF;
      outline: none;
      box-sizing: border-box;
    }
    .ha-gate-input.code-box {
      font-size: 1.06rem;
      font-weight: 700;
      text-align: center;
      direction: ltr;
      letter-spacing: 1px;
      margin-bottom: 10px;
    }
    .ha-gate-input:focus, .ha-select:focus {
      border-color: #B8862D;
      box-shadow: 0 0 0 3px rgba(184, 134, 45, 0.18);
    }
    .ha-phone-row { display: flex; gap: 6px; direction: ltr; }
    .ha-phone-row .ha-select { width: 136px; flex-shrink: 0; font-size: 0.84rem; padding: 9px 6px; }
    .ha-gate-btn {
      width: 100%;
      appearance: none;
      border: 1px solid #4A1220;
      background: linear-gradient(135deg, #4A1220 0%, #6B1D2F 100%);
      color: #FFFDF9;
      font-family: inherit;
      font-size: 0.96rem;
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
    .ha-gate-btn.wa-green {
      background: #165E3B;
      border-color: #10472C;
      margin-top: 8px;
      font-size: 0.88rem;
    }
    .ha-gate-msg {
      margin-top: 10px;
      font-size: 0.87rem;
      font-weight: 700;
      min-height: 20px;
      text-align: center;
      color: #8E1F32;
    }
    .ha-gate-msg.info { color: #7D5813; }
    .ha-gate-msg.ok { color: #165E3B; }
    .ha-gate-footer {
      margin-top: 14px;
      padding-top: 12px;
      border-top: 1px dashed #DFD0BD;
      text-align: center;
    }
    .ha-direct-wa {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      color: #165E3B;
      background: #E7F5ED;
      border: 1px solid #89C8A6;
      padding: 6px 14px;
      border-radius: 999px;
      font-size: 0.84rem;
      font-weight: 700;
      text-decoration: none;
    }
    .ha-student-bar {
      display: inline-flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: center;
      gap: 8px;
      margin-top: 10px;
      padding: 5px 12px;
      border-radius: 10px;
      background: rgba(255, 253, 249, 0.12);
      border: 1px solid rgba(223, 195, 138, 0.45);
      color: #FFF6E6;
      font-size: 0.86rem;
    }
    .ha-logout-btn {
      appearance: none;
      border: 1px solid #DFC38A;
      background: rgba(74, 18, 32, 0.6);
      color: #FFF6E6;
      font-family: inherit;
      font-size: 0.8rem;
      font-weight: 700;
      padding: 3px 10px;
      border-radius: 8px;
      cursor: pointer;
    }
    .ha-logout-btn:hover { background: rgba(184, 134, 45, 0.35); }
  `;
  document.head.appendChild(style);

  const countryOptsHtml = COUNTRY_CODES.map((c) => `<option value="${c.code}">${c.label}</option>`).join("");

  // إنشاء عنصر بوابة الدخول الخارجيّة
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
            <input id="haVisName" class="ha-gate-input" required placeholder="مثال: أحمد محمّد العلي" />
          </div>
          <div class="ha-field">
            <label for="haVisPhone">رقم الهاتف (اختر الدولة أوّلًا)</label>
            <div class="ha-phone-row">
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

      <!-- 3. طلب اشتراك وإرسال الوصل -->
      <div class="ha-gate-pane" id="haPane-subscribe">
        <p class="ha-gate-desc">ثبّت طلبك وأرسل وصل الدفع عبر واتساب الاشتراكات، ليصلك كود التفعيل تلقائيًّا إلى بريدك.</p>
        <form id="haGateSubForm">
          <div class="ha-field">
            <label for="haSubName">اسم الطالب الثلاثيّ</label>
            <input id="haSubName" class="ha-gate-input" required placeholder="مثال: أحمد محمّد العلي" />
          </div>
          <div class="ha-field">
            <label for="haSubPhone">رقم الهاتف (اختر الدولة أوّلًا)</label>
            <div class="ha-phone-row">
              <select id="haSubCountry" class="ha-select">${countryOptsHtml}</select>
              <input id="haSubPhone" class="ha-gate-input" type="tel" required placeholder="9XXXXXXXX" />
            </div>
          </div>
          <div class="ha-field">
            <label for="haSubEmail">البريد الإلكترونيّ (ليصلك الكود عليه)</label>
            <input id="haSubEmail" class="ha-gate-input" type="email" required placeholder="example@gmail.com" dir="ltr" />
          </div>
          <div class="ha-field">
            <label for="haSubCourses">الصفّ أو المقرّرات المطلوبة</label>
            <input id="haSubCourses" class="ha-gate-input" required placeholder="مثال: البكالوريا العلميّ أو irab-level1" />
          </div>
          <div class="ha-field">
            <label for="haSubRef">رقم عمليّة شام كاش (اختياريّ)</label>
            <input id="haSubRef" class="ha-gate-input" placeholder="أو أرسل صورة الوصل على واتساب" />
          </div>
          <button id="haSubBtn" class="ha-gate-btn" type="submit">تثبيت طلب الاشتراك</button>
          <a href="https://wa.me/963953801873" target="_blank" rel="noopener" class="ha-gate-btn wa-green">
            📲 إرسال الوصل عبر واتساب الاشتراكات (+963953801873)
          </a>
        </form>
        <div id="haSubMsg" class="ha-gate-msg"></div>
      </div>

      <div class="ha-gate-footer">
        <a href="https://wa.me/963994083796" target="_blank" rel="noopener" class="ha-direct-wa">
          💬 تواصل مباشر مع الأستاذ حسّان (+963994083796)
        </a>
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
    bar.innerHTML = `
      <span>👤 ${escapeHtml(session.studentName)}</span>
      <span>•</span>
      <span>المتبقي للمساعد الذكي اليوم: <strong>${escapeHtml(session.aiRemaining)}</strong></span>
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
    if (!clean) {
      showGate("يرجى كتابة كود التفعيل أوّلًا.");
      return;
    }

    if (btn) { btn.disabled = true; btn.textContent = "جارٍ التحقّق..."; }
    if (msgEl) {
      msgEl.className = "ha-gate-msg info";
      msgEl.textContent = isAuto ? "جارٍ استعادة جلستك..." : "جارٍ التحقّق من كود التفعيل...";
    }

    try {
      const res = await origFetch(`${WORKER_BASE}/api/login`, {
        method: "POST",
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

  function initGate() {
    document.body.appendChild(gate);
    document.body.style.overflow = "hidden";

    // التبديل بين تبويبات البوابة الخارجيّة
    gate.querySelectorAll(".ha-gate-tab").forEach((tabBtn) => {
      tabBtn.addEventListener("click", function () {
        const target = tabBtn.dataset.pane;
        gate.querySelectorAll(".ha-gate-tab").forEach((b) => b.classList.toggle("active", b === tabBtn));
        gate.querySelectorAll(".ha-gate-pane").forEach((p) => p.classList.toggle("active", p.id === `haPane-${target}`));
      });
    });

    // 1. نموذج الدخول بالكود
    document.getElementById("haGateForm").addEventListener("submit", function (e) {
      e.preventDefault();
      verifyCode(document.getElementById("haCodeInput").value, false);
    });

    // 2. نموذج طلب كود زائر بالبريد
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

    // 3. نموذج طلب الاشتراك المدفوع
    document.getElementById("haGateSubForm").addEventListener("submit", async function (e) {
      e.preventDefault();
      const btn = document.getElementById("haSubBtn");
      const msg = document.getElementById("haSubMsg");
      const phone = document.getElementById("haSubCountry").value + document.getElementById("haSubPhone").value.trim().replace(/^0+/, "");
      btn.disabled = true;
      btn.textContent = "جارٍ التثبيت...";
      msg.className = "ha-gate-msg info";
      msg.textContent = "جارٍ حفظ طلب الاشتراك...";
      try {
        const res = await origFetch(`${WORKER_BASE}/api/subscribe`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            studentName: document.getElementById("haSubName").value.trim(),
            phone,
            email: document.getElementById("haSubEmail").value.trim(),
            courseIds: document.getElementById("haSubCourses").value.trim(),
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
