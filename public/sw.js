const CACHE_NAME = 'dealpilot-cache-v1'
const ASSETS_TO_CACHE = [
  '/',
  '/manifest.json',
  '/favicon.ico',
  '/window.svg'
]

// Install Service Worker
self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS_TO_CACHE)
    }).then(() => self.skipWaiting())
  )
})

// Activate Service Worker
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key)
          }
        })
      )
    }).then(() => self.clients.claim())
  )
})

// Fetch interceptor with Network-First strategy for pages, and Cache-First for static assets
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url)
  
  // Cache-First strategy for static files (images, css, javascript, fonts)
  if (
    e.request.destination === 'image' ||
    e.request.destination === 'style' ||
    e.request.destination === 'script' ||
    e.request.destination === 'font' ||
    url.pathname.endsWith('.svg') ||
    url.pathname.endsWith('.json')
  ) {
    e.respondWith(
      caches.match(e.request).then((cachedResponse) => {
        if (cachedResponse) return cachedResponse
        
        return fetch(e.request).then((networkResponse) => {
          if (!networkResponse || networkResponse.status !== 200) return networkResponse
          
          const responseToCache = networkResponse.clone()
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(e.request, responseToCache)
          })
          
          return networkResponse
        }).catch(() => new Response('Offline static resource request failed'))
      })
    )
  } else {
    // Network-First strategy for pages and API requests to ensure real-time deals
    e.respondWith(
      fetch(e.request)
        .then((networkResponse) => {
          // If we got a valid response, cache it for offline fallback
          if (networkResponse && networkResponse.status === 200 && e.request.method === 'GET') {
            const responseToCache = networkResponse.clone()
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(e.request, responseToCache)
            })
          }
          return networkResponse
        })
        .catch(() => {
          // Offline fallback
          return caches.match(e.request).then((cachedResponse) => {
            if (cachedResponse) return cachedResponse
            // Return a simple friendly offline message
            return caches.match('/')
          })
        })
    )
  }
})
