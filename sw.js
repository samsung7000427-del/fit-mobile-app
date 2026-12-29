// เก็บไฟล์แอพไว้ในเครื่องเพื่อเปิดแบบออฟไลน์  V เปลี่ยนเองทุกครั้งที่สร้างชุดใหม่
const V = 'fit-2026.12.29-4c3b';
const FILES = ['./', 'index.html', 'figure.js', 'exercises.js', 'logic.js', 'body.js', 'app.js', 'pwa.js', 'fonts.css', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'fonts/ibm-plex-sans-thai-thai-400-normal.woff2', 'fonts/ibm-plex-sans-thai-latin-400-normal.woff2', 'fonts/ibm-plex-sans-thai-thai-500-normal.woff2', 'fonts/ibm-plex-sans-thai-latin-500-normal.woff2', 'fonts/ibm-plex-sans-thai-thai-600-normal.woff2', 'fonts/ibm-plex-sans-thai-latin-600-normal.woff2', 'fonts/ibm-plex-sans-thai-thai-700-normal.woff2', 'fonts/ibm-plex-sans-thai-latin-700-normal.woff2', 'fonts/prompt-thai-500-normal.woff2', 'fonts/prompt-latin-500-normal.woff2', 'fonts/prompt-thai-600-normal.woff2', 'fonts/prompt-latin-600-normal.woff2', 'fonts/prompt-thai-700-normal.woff2', 'fonts/prompt-latin-700-normal.woff2'];
// ต่อท้ายด้วยเวอร์ชันเพื่อไม่ให้ได้ไฟล์เก่าที่ค้างในเซิร์ฟเวอร์กลาง  ถ้าไฟล์ใดโหลดไม่ได้ จะใช้เวอร์ชันเดิมต่อ
self.addEventListener('install', e => e.waitUntil((async () => {
  const got = await Promise.all(FILES.map(async f => { const r = await fetch(f + '?v=' + V, { cache: 'reload' }); if (!r.ok) throw new Error(f); return [f, r]; }));
  const c = await caches.open(V); await Promise.all(got.map(([f, r]) => c.put(f, r))); await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('fit-') && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => { if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return; e.respondWith(caches.match(e.request, { ignoreSearch: true, cacheName: V }).then(r => r || fetch(e.request))); });
