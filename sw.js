/*
 * Service Worker — منصّة الأستاذ حسّان الحموي التعليميّة الذكيّة
 * يدعم: تثبيت التطبيق (PWA / APK-TWA) + الإشعارات الفوريّة في الخلفيّة (Web Push)
 */
const SW_VERSION = "ha-pwa-v5";
const CACHE_NAME = "ha-static-v5";
const META_CACHE = "ha-sw-meta-v1";
const WORKER_BASE = "https://long-dream-8fc1.hassan23121998.workers.dev";

const PRECACHE_URLS = [
  "/",
  "/manifest.json",
  "/teacher.webp"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS).catch(() => {}))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((k) => k !== CACHE_NAME && k !== META_CACHE)
          .map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

// استقبال رسائل الصفحة (حفظ معرّف منصّة الأستاذ أو إرسال إشعار محليّ)
self.addEventListener("message", (event) => {
  const data = event.data || {};
  if (data.type === "SET_TENANT" && data.tenantId) {
    event.waitUntil(
      caches.open(META_CACHE).then((c) => c.put("/_ha_tenant", new Response(String(data.tenantId))))
    );
  }
  if (data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

// استراتيجية Network-First لضمان وصول التحديثات دائمًا مع دعم العمل السريع للتطبيق
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // لا نخزّن طلبات API الخادم الخلفيّ مؤقّتًا
  if (url.origin !== self.location.origin) return;

  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put("/", clone)).catch(() => {});
          return res;
        })
        .catch(() => caches.match("/") || caches.match(req))
    );
    return;
  }

  // للأصول الثابتة (صور / خطوط / manifest): الشبكة أوّلًا ثمّ الكاش
  if (/\.(webp|png|jpg|jpeg|svg|css|json)$/i.test(url.pathname)) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, clone)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match(req))
    );
  }
});

async function getStoredTenantId() {
  try {
    const cache = await caches.open(META_CACHE);
    const res = await cache.match("/_ha_tenant");
    if (res) {
      const txt = (await res.text()).trim();
      if (txt) return txt;
    }
  } catch (_) {}
  return "main";
}

// استقبال الإشعارات الفوريّة في الخلفيّة حتّى لو كان التطبيق مغلقًا تمامًا
self.addEventListener("push", (event) => {
  event.waitUntil((async () => {
    let title = "مِنَصَّةُ الأستاذِ حسَّان الحموي";
    let body = "لديك إشعار جديد في المنصّة. اضغط للفتح.";
    let url = "/";
    let tag = "ha-push-" + Date.now();

    // 1) محاولة قراءة الحمولة إن وُجدت
    if (event.data) {
      try {
        const j = event.data.json();
        if (j && j.title) title = String(j.title);
        if (j && j.body) body = String(j.body);
        if (j && j.link) url = String(j.link);
        if (j && j.id) tag = "ha-notif-" + j.id;
      } catch (_) {
        try {
          const t = event.data.text();
          if (t) body = t;
        } catch (_) {}
      }
    } else {
      // 2) جلب أحدث إشعار مباشرةً من الخادم (Tickle Push الموثوق لكلّ المتصفّحات)
      try {
        const tenantId = await getStoredTenantId();
        const res = await fetch(`${WORKER_BASE}/api/push/latest?tenant=${encodeURIComponent(tenantId)}&t=${Date.now()}`, {
          cache: "no-store"
        });
        if (res.ok) {
          const data = await res.json();
          if (data && data.ok && data.notification) {
            const n = data.notification;
            if (n.title) title = String(n.title);
            if (n.body) body = String(n.body);
            if (n.link) url = String(n.link);
            if (n.id) tag = "ha-notif-" + n.id;
          }
        }
      } catch (_) {}
    }

    await self.registration.showNotification(title, {
      body,
      icon: "/teacher.webp",
      badge: "/teacher.webp",
      dir: "rtl",
      lang: "ar",
      vibrate: [200, 100, 200],
      tag,
      renotify: true,
      requireInteraction: false,
      data: { url }
    });
  })());
});

// عند نقر الطالب على الإشعار في شريط الهاتف
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || "/";

  event.waitUntil((async () => {
    const allClients = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const client of allClients) {
      if (client.url.startsWith(self.location.origin) && "focus" in client) {
        await client.focus();
        if (targetUrl && targetUrl !== "/" && targetUrl.startsWith("http")) {
          try { client.navigate(targetUrl); } catch (_) {}
        }
        return;
      }
    }
    if (self.clients.openWindow) {
      await self.clients.openWindow(targetUrl);
    }
  })());
});
