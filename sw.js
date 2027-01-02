/*
 * Service Worker — منصّة الأستاذ حسّان الحموي التعليميّة الذكيّة
 * استراتيجيّة: Network-First لملفّات التطبيق (تحديث فوريّ بلا تعليق كاش)، Cache-First للصور والخطوط، ودعم Web Push
 */
const CACHE_VERSION = "ha-platform-v20270102-18";
const APP_CACHE = `${CACHE_VERSION}-app`;
const MEDIA_CACHE = `${CACHE_VERSION}-media`;
const WORKER_BASE = "https://long-dream-8fc1.hassan23121998.workers.dev";

let currentTenantId = "main";

const PRECACHE_URLS = [
  "/",
  "/index.html",
  "/teacher.webp",
  "/manifest.json"
];

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(APP_CACHE).then((cache) =>
      Promise.allSettled(PRECACHE_URLS.map((u) => cache.add(u)))
    )
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k !== APP_CACHE && k !== MEDIA_CACHE)
          .map((k) => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("message", (event) => {
  const data = event.data || {};
  if (data.type === "SET_TENANT" && data.tenantId) {
    currentTenantId = String(data.tenantId).trim() || "main";
  } else if (data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

function isMediaOrFont(url) {
  return /\.(?:webp|png|jpg|jpeg|gif|svg|ico|woff2?|ttf|otf)$/i.test(url.pathname) ||
    url.hostname === "fonts.gstatic.com" ||
    url.hostname === "fonts.googleapis.com";
}

function isAppCode(url, req) {
  return req.mode === "navigate" ||
    /\.(?:html|js|css|json)$/i.test(url.pathname) ||
    url.pathname === "/";
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);

  // لا تخزّن أيّ استجابة من الخادم (Worker APIs) في الكاش إطلاقًا
  if (url.origin === WORKER_BASE || url.pathname.startsWith("/api/")) {
    return;
  }

  // ملفّات التطبيق (HTML / JS / CSS): الشبكة أوّلًا ليظهر كلّ تحديث فورًا
  if (url.origin === self.location.origin && isAppCode(url, req)) {
    event.respondWith(
      fetch(req, { cache: "no-cache" })
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(APP_CACHE).then((c) => c.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match(req).then((hit) => hit || caches.match("/index.html")))
    );
    return;
  }

  // الصور والخطوط: الكاش أوّلًا لتسريع الفتح على الشبكات البطيئة
  if (isMediaOrFont(url)) {
    event.respondWith(
      caches.match(req).then((cached) => {
        if (cached) return cached;
        return fetch(req).then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(MEDIA_CACHE).then((c) => c.put(req, copy)).catch(() => {});
          }
          return res;
        });
      })
    );
  }
});

// استقبال إشعارات الدفع الفوريّة (Web Push)
self.addEventListener("push", (event) => {
  event.waitUntil(
    (async () => {
      let title = "إشعار جديد من المنصّة";
      let body = "اضغط للاطّلاع على آخر التحديثات والدروس.";
      let link = "/";
      try {
        const res = await fetch(`${WORKER_BASE}/api/push/latest?tenant=${encodeURIComponent(currentTenantId)}`, { cache: "no-store" });
        const data = await res.json().catch(() => null);
        if (data && data.ok && data.notification) {
          title = data.notification.title || title;
          body = data.notification.body || body;
          if (data.notification.link) link = data.notification.link;
        }
      } catch (_) {}

      await self.registration.showNotification(title, {
        body,
        icon: "/teacher.webp",
        badge: "/teacher.webp",
        dir: "rtl",
        lang: "ar",
        data: { url: link }
      });
    })()
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || "/";
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      for (const client of list) {
        if ("focus" in client) {
          if (targetUrl && targetUrl !== "/" && "navigate" in client) client.navigate(targetUrl);
          return client.focus();
        }
      }
      return self.clients.openWindow(targetUrl);
    })
  );
});
