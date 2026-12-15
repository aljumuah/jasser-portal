/* عامل الخدمة: يحفظ صفحة التطبيق والخطوط في الجوال ليفتح بدون إنترنت.
   لا يحفظ بيانات الطلاب هنا ولا يتدخل في الإرسال إلى الخادم. */
const VER = '1';
const SHELL = 'shell-' + VER, FONTS = 'fonts-v1';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(SHELL).then(c => c.addAll(FILES.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== SHELL && k !== FONTS).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET') return;                                   // الإرسال إلى الخادم لا يمر من هنا
  if (url.origin === location.origin) {                               // صفحة التطبيق: من الجوال فورًا، وتتحدّث من الشبكة في الخلفية
    const key = req.mode === 'navigate' ? './index.html' : req;
    e.respondWith(caches.open(SHELL).then(async c => {
      const hit = await c.match(key, { ignoreSearch: true });
      const net = fetch(req).then(r => { if (r.ok) c.put(key, r.clone()); return r; }).catch(() => null);
      if (hit) { e.waitUntil(net); return hit; }
      return (await net) || new Response('غير متصل', { status: 503 });
    }));
    return;
  }
  if (url.host === 'fonts.googleapis.com' || url.host === 'fonts.gstatic.com') {   // الخط العربي
    e.respondWith(caches.open(FONTS).then(async c => {
      const hit = await c.match(req);
      if (hit) return hit;
      try { const r = await fetch(req); if (r.ok || r.type === 'opaque') c.put(req, r.clone()); return r; } catch (x) { return new Response('', { status: 503 }); }
    }));
  }
});
