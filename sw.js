// Saves every file on the first visit. Online you always get the latest version,
// and with no connection (or a very slow one) the saved copy is used instead.
const CACHE = 'touchline';
const FILES = ['./', 'index.html', 'style.css', 'manifest.json', 'art.js', 'players.js', 'rules.js', 'views.js', 'shots.js', 'stadium3d.js', 'pwa.js', 'cup.js', 'squads.js', 'game.js',
  'saira.woff2', 'saira-condensed-700.woff2', 'saira-condensed-800.woff2', 'icon-192.png', 'icon-512.png', 'crowd.mp3', 'cheer.mp3'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  // Badges never change, so a saved one is shown at once and only fetched the first time
  if (new URL(request.url).pathname.includes('/crests/')) {
    e.respondWith(caches.match(request, { ignoreSearch: true }).then((hit) => hit || fetch(request).then(async (res) => { if (res.ok) (await caches.open(CACHE)).put(request, res.clone()); return res; })));
    return;
  }
  const fresh = fetch(request).then(async (res) => {
    if (res.ok) (await caches.open(CACHE)).put(request, res.clone());
    return res;
  });
  const saved = () => caches.match(request, { ignoreSearch: true });
  const slow = new Promise((go) => setTimeout(go, 4000)).then(saved).then((res) => res || fresh);
  e.waitUntil(fresh.catch(() => {}));
  e.respondWith(Promise.race([fresh, slow]).catch(async () => (await saved()) || Response.error()));
});
