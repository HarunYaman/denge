// Denge — çevrimdışı önbellek (tool/web_postbuild.py üretir, elle düzenleme)
const CACHE = 'denge-6cffaa249f43';
const SHELL = [
  "./",
  "index.html",
  "flutter_bootstrap.js",
  "main.dart.js",
  "manifest.json",
  "favicon.png",
  "icons/Icon-192.png",
  "icons/apple-touch-icon.png",
  "assets/AssetManifest.bin.json",
  "assets/FontManifest.json",
  "assets/fonts/MaterialIcons-Regular.otf",
  "assets/assets/fonts/NotoSerif-Bold.ttf",
  "assets/assets/fonts/NotoSerif-Regular.ttf",
  "assets/assets/fonts/Roboto-Bold.ttf",
  "assets/assets/fonts/Roboto-Medium.ttf",
  "assets/assets/fonts/Roboto-Regular.ttf"
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('denge-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Sayfa, ilk açılışta (service worker devreye girmeden) yüklediği dosyaları bildirir
self.addEventListener('message', (e) => {
  const d = e.data || {};
  if (d.type !== 'cache' || !Array.isArray(d.urls)) return;
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(d.urls.map((u) =>
    c.match(u).then((hit) => hit || fetch(u).then((res) => { if (res.ok) return c.put(u, res); }).catch(() => {}))
  ))));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Sayfa: önce ağ (güncelleme gelsin), yoksa önbellek
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put('index.html', copy));
        return res;
      }).catch(() => caches.match('index.html'))
    );
    return;
  }

  // Diğer dosyalar: önce önbellek, yoksa ağdan al ve sakla
  e.respondWith(
    caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy));
      }
      return res;
    }))
  );
});
