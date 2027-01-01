// Bump with the release marker in index.html whenever the shell changes.
const PREFIX = 'moonfall-curling-'
const RELEASE = 'moonfall10'
const CACHE = PREFIX + RELEASE
const ASSETS = [
  './', './index.html', './style.css', './manifest.webmanifest', './icon.svg',
  './src/main.js', './src/hud.js', './src/input.js', './src/physics.js',
  './src/rules.js', './src/ai-skip.js', './src/audio.js',
  './src/data-rinks.js', './src/data-skips.js', './src/data-drills.js',
  './src/render-sheet.js', './src/render-stones.js',
]
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS.map((url) => new Request(url, { cache: 'reload' })))).then(() => self.skipWaiting()))
})
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})
// Use a network document only with its own module graph. During an
// upgrade the previous complete shell can still serve the navigation.
async function navigate(request) {
  try {
    const response = await fetch(request, { cache: 'no-cache' })
    if (response.ok && (await response.clone().text()).includes('data-release="' + RELEASE + '"'))
      return response
  } catch {
    // Offline navigation, including URLs with screenshot parameters.
  }
  const cache = await caches.open(CACHE)
  return cache.match('./index.html')
}
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return
  if (e.request.mode === 'navigate') {
    e.respondWith(navigate(e.request))
  } else {
    e.respondWith(caches.open(CACHE).then(async (cache) =>
      (await cache.match(e.request)) || fetch(e.request)))
  }
})
