/* أثر — Service Worker
   نسخة الكاش: غيّر الرقم (v4, v5…) كل مرة ترفع تحديث كبير. */
const CACHE = 'athar-v17';
const SHELL = ['./', './index.html', './manifest.json', './icon.svg',
  './app-1.js', './app-2.js', './app-3.js', './app-4.js', './app-5.js', './app-6.js', './app-7.js', './app-8.js', './app-9.js', './firebase-config.js'];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => c.addAll(SHELL))
      .catch(() => {})
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;

  let url;
  try { url = new URL(req.url); } catch (err) { return; }

  // أي طلب خارج الموقع (Firebase، الخطوط) يروح للنت مباشرة
  if (url.origin !== location.origin) return;

  // الشبكة أولًا: عشان التحديثات توصلك فورًا، والكاش للعمل أوفلاين
  e.respondWith(
    fetch(req, { cache: 'no-cache' })
      .then(res => {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req).then(hit => hit || caches.match('./index.html')))
  );
});
