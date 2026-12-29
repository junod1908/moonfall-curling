// MOONFALL CURLING offline shell: precache the whole game (no external
// assets exist), then serve cache-first so a reload with no network plays.
const CACHE = 'moonfall-curling-v4'
const ASSETS = [
  './', './index.html', './style.css', './manifest.webmanifest', './icon.svg',
  './src/main.js', './src/hud.js', './src/input.js', './src/physics.js',
  './src/rules.js', './src/ai-skip.js', './src/audio.js',
  './src/data-rinks.js', './src/data-skips.js', './src/data-drills.js',
  './src/render-sheet.js', './src/render-stones.js',
]
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()))
})
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return
  // Navigations network-first so updates land; cache is the offline fallback.
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request).catch(() => caches.match('./index.html', { ignoreSearch: true })))
    return
  }
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then(
      (hit) => hit || fetch(e.request).then((res) => {
        const copy = res.clone()
        caches.open(CACHE).then((c) => c.put(e.request, copy))
        return res
      }),
    ),
  )
})
