const CACHE = 'exoplanets-v1'

// app shell: то, что кэшируем сразу при установке
const SHELL = ['/', '/index.html', '/offline.html', '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png', '/api/planets.json']

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then(async (cache) => {
      await cache.addAll(SHELL)

      // JS и CSS при первом заходе загружаются раньше, чем стартует service worker,
      // поэтому находим их в index.html и кэшируем сразу
      const html = await (await fetch('/index.html')).text()
      const assets = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((m) => m[1])
      await cache.addAll(assets)
    })
  )
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  // удаляем старые версии кэша
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
  )
  self.clients.claim()
})

self.addEventListener('fetch', (event) => {
  const request = event.request
  const url = new URL(request.url)

  // работаем только с GET-запросами к нашему сайту (Firebase и т.д. не трогаем)
  if (request.method !== 'GET' || url.origin !== self.location.origin) return

  // страницы: network-first, если сети нет — кэш, а если и там нет — offline.html
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone()
          caches.open(CACHE).then((cache) => cache.put(request, copy))
          return response
        })
        .catch(async () => {
          const cached = await caches.match(request)
          return cached || caches.match('/offline.html')
        })
    )
    return
  }

  // данные API (/api/...): network-first, чтобы данные были свежими, а без сети берём из кэша
  if (url.pathname.startsWith('/api/')) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone()
            caches.open(CACHE).then((cache) => cache.put(request, copy))
          }
          return response
        })
        .catch(() => caches.match(request))
    )
    return
  }

  // js/css/картинки из /assets и иконки: cache-first
  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached
      return fetch(request).then((response) => {
        if (response.ok) {
          const copy = response.clone()
          caches.open(CACHE).then((cache) => cache.put(request, copy))
        }
        return response
      })
    })
  )
})
