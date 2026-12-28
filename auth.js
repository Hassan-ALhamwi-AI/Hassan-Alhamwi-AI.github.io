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

  // حقن ترويستَي الكود والجهاز تلقائيًّا مع كلّ طلب للمساعد الذكيّ
  window.fetch = async function (input, init) {
    const urlStr = typeof input === "string" ? input : (input && input.url) || "";
    const isWorkerReq = urlStr.startsWith(WORKER_BASE) && !urlStr.includes("/api/login");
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

  // تسجيل فتح المقرّرات تلقائيًّا في سجلّ لوحة الإدارة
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

  // منع فتح مقرّر غير مشمول في اشتراك الطالب (إن كان الكود مخصّصًا لمواد محدّدة)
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
        alert("هذا المقرّر غير مشمول في كود التفعيل الخاصّ بك حاليًّا.");
      }
    },
    true
  );

  // تنسيقات بوابة الدخول وشريط الطالب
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
      padding: 16px;
      direction: rtl;
      font-family: "Tajawal", Tahoma, Arial, sans-serif;
    }
    #haAuthGate.hidden { display: none; }
    .ha-gate-card {
      width: 100%;
      max-width: 440px;
      background: #FFFDF9;
      border: 2px solid #B8862D;
      border-top: 6px solid #6B1D2F;
      border-radius: 16px;
      padding: 26px 22px;
      box-shadow: 0 14px 36px rgba(74, 18, 32, 0.16);
      text-align: center;
    }
    .ha-gate-avatar {
      width: 112px;
      height: 112px;
      border-radius: 50%;
      object-fit: cover;
      border: 3px solid #B8862D;
      box-shadow: 0 6px 18px rgba(74, 18, 32, 0.16);
      margin: 0 auto 12px;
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
      font-size: 0.82rem;
      font-weight: 700;
      margin-bottom: 10px;
    }
    .ha-gate-title {
      font-family: "Amiri", "Tajawal", serif;
      color: #4A1220;
      font-size: 1.5rem;
      margin-bottom: 6px;
      line-height: 1.5;
    }
    .ha-gate-desc {
      color: #5F474C;
      font-size: 0.93rem;
      margin-bottom: 16px;
      line-height: 1.8;
    }
    .ha-gate-input {
      width: 100%;
      padding: 12px 14px;
      border: 1.5px solid #DFD0BD;
      border-radius: 11px;
      font-family: inherit;
      font-size: 1.08rem;
      font-weight: 700;
      text-align: center;
      direction: ltr;
      letter-spacing: 1px;
      color: #2A191D;
      background: #FFFFFF;
      outline: none;
      margin-bottom: 12px;
      box-sizing: border-box;
    }
    .ha-gate-input:focus {
      border-color: #B8862D;
      box-shadow: 0 0 0 3px rgba(184, 134, 45, 0.18);
    }
    .ha-gate-btn {
      width: 100%;
      appearance: none;
      border: 1px solid #4A1220;
      background: linear-gradient(135deg, #4A1220 0%, #6B1D2F 100%);
      color: #FFFDF9;
      font-family: inherit;
      font-size: 1rem;
      font-weight: 700;
      padding: 11px 16px;
      border-radius: 11px;
      cursor: pointer;
    }
    .ha-gate-btn:disabled { opacity: 0.65; cursor: not-allowed; }
    .ha-gate-msg {
      margin-top: 12px;
      font-size: 0.9rem;
      font-weight: 700;
      min-height: 22px;
      color: #8E1F32;
    }
    .ha-gate-msg.info { color: #7D5813; }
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

  // إنشاء عنصر بوابة الدخول
  const gate = document.createElement("div");
  gate.id = "haAuthGate";
  gate.innerHTML = `
    <div class="ha-gate-card">
      <img src="teacher.webp" alt="الأستاذ حسّان الحموي" class="ha-gate-avatar" />
      <div class="ha-gate-badge">بوابة الدخول المخصّصة للطلبة</div>
      <h2 class="ha-gate-title">مِنَصَّةُ الأستاذِ حسَّان الحموي</h2>
      <p class="ha-gate-desc">أدخل كود التفعيل الشخصيّ الخاصّ بك لفتح المراحل والدروس والاختبارات والمساعد الذكيّ.</p>
      <form id="haGateForm">
        <input id="haCodeInput" class="ha-gate-input" type="text" placeholder="HA-XXXX-XXXX" autocomplete="off" />
        <button id="haGateSubmit" class="ha-gate-btn" type="submit">دخول إلى المنصّة</button>
      </form>
      <div id="haGateMsg" class="ha-gate-msg"></div>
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

    document.getElementById("haGateForm").addEventListener("submit", function (e) {
      e.preventDefault();
      verifyCode(document.getElementById("haCodeInput").value, false);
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
