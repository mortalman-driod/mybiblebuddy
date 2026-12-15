const SHELL_CACHE = 'bible-buddy-shell-v8';
const BIBLE_CACHE = 'bible-buddy-bible-v8';
const AUDIO_CACHE = 'bible-buddy-audio-v8';

const PRECACHE_URLS = [
  '/',
  '/bible',
  '/library',
  '/devotional',
  '/notes',
  '/chat',
  '/meditate',
  '/alarms',
  '/settings',
  '/offline',
  '/pdf.worker.min.mjs',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/icon-192.svg',
  '/icons/icon-512.svg',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then((cache) => {
      return cache.addAll(PRECACHE_URLS).catch(() => undefined);
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter(
            (key) =>
              key !== SHELL_CACHE && key !== BIBLE_CACHE && key !== AUDIO_CACHE
          )
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

async function handleRangeRequest(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cachedResponse = await cache.match(request.url);
  if (!cachedResponse) {
    return fetch(request);
  }

  const rangeHeader = request.headers.get('range');
  if (!rangeHeader) {
    return cachedResponse;
  }

  const arrayBuffer = await cachedResponse.arrayBuffer();
  const bytes = /^bytes=(\d+)-(\d+)?$/i.exec(rangeHeader);
  if (!bytes) {
    return new Response(null, {
      status: 416,
      statusText: 'Range Not Satisfiable',
      headers: { 'Content-Range': `bytes */${arrayBuffer.byteLength}` },
    });
  }

  const start = Number(bytes[1]);
  const end = bytes[2] ? Number(bytes[2]) : arrayBuffer.byteLength - 1;
  const sliced = arrayBuffer.slice(start, end + 1);

  return new Response(sliced, {
    status: 206,
    statusText: 'Partial Content',
    headers: {
      'Content-Type': cachedResponse.headers.get('Content-Type') || 'audio/mpeg',
      'Content-Length': String(sliced.byteLength),
      'Content-Range': `bytes ${start}-${end}/${arrayBuffer.byteLength}`,
      'Accept-Ranges': 'bytes',
    },
  });
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Never intercept Next.js HMR / dev chunks or API routes
  if (
    url.pathname.startsWith('/api/') ||
    url.pathname.startsWith('/_next/webpack-hmr')
  ) {
    return;
  }

  if (url.pathname.startsWith('/audio/') || request.headers.has('range')) {
    event.respondWith(handleRangeRequest(request, AUDIO_CACHE));
    return;
  }

  // Network-first for all requests so updates to books-data, bible, and UI show immediately
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok && url.origin === self.location.origin) {
          const clone = response.clone();
          const targetCache = url.pathname.startsWith('/bible/')
            ? BIBLE_CACHE
            : SHELL_CACHE;
          caches.open(targetCache).then((cache) => cache.put(request, clone));
        }
        return response;
      })
      .catch(async () => {
        const cached = await caches.match(request);
        if (cached) return cached;
        if (request.mode === 'navigate') {
          if (url.pathname.startsWith('/read/')) {
            const shellCache = await caches.open(SHELL_CACHE);
            const keys = await shellCache.keys();
            const readShell = keys.find((k) => {
              try {
                return new URL(k.url).pathname.startsWith('/read/');
              } catch {
                return false;
              }
            });
            if (readShell) {
              const readMatch = await shellCache.match(readShell);
              if (readMatch) return readMatch;
            }
          }
          const offlineFallback = await caches.match('/offline');
          if (offlineFallback) return offlineFallback;
        }
        return new Response('Offline', { status: 503 });
      })
  );
});

self.addEventListener('push', (event) => {
  const data = event.data ? event.data.json() : {};
  const title = data.title || 'My Bible Buddy — Time for Word & Audio Study';
  const options = {
    body:
      data.body ||
      'Tap to open your daily Bible reading or continue listening to your book.',
    icon: '/icons/icon-192.svg',
    badge: '/icons/icon-192.svg',
    data: { url: data.url || '/bible?autoplay=true' },
    vibrate: [200, 100, 200, 100, 300],
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl =
    (event.notification.data && event.notification.data.url) || '/';
  event.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((clientList) => {
        for (const client of clientList) {
          if ('focus' in client) {
            client.navigate(targetUrl);
            return client.focus();
          }
        }
        if (self.clients.openWindow) {
          return self.clients.openWindow(targetUrl);
        }
      })
  );
});
