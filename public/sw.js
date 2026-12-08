// Fecha y hora: 2026-12-02 18:43:30-04:00 (America/Caracas)
// Service Worker de Producción para esmasbarato.com / enCatia:
// - HTML / Navegación: Network-First (evita app vieja en móviles; cache máx 5 min offline).
// - Assets estáticos con hash: Cache-First ligado a SW_VERSION.
// - Datos API GET (/rest/v1/*): Cache-First con frescura de 5 minutos y retención máxima de 24 horas
//   (si tiene 5m..24h sirve caché real al instante y revalida en segundo plano; >24h expira).
// - Imágenes (/media/* y formatos gráficos): Cache-First con retención mínima de 24 horas.

const SW_VERSION = '__ENCATIA_SW_VERSION__';
const SHELL_CACHE = `encatia-shell-${SW_VERSION}`;
const DATA_CACHE = `encatia-data-${SW_VERSION}`;
const IMAGE_CACHE = 'encatia-images-v1';

const HTML_MAX_AGE_MS = 5 * 60 * 1000; // 5 minutos
const DATA_FRESH_MS = 5 * 60 * 1000; // 5 minutos
const DATA_MAX_AGE_MS = 24 * 60 * 60 * 1000; // 24 horas
const IMAGE_MIN_AGE_MS = 24 * 60 * 60 * 1000; // 24 horas mínimo
const MEDIA_IMMUTABLE_AGE_MS = 7 * 24 * 60 * 60 * 1000; // 7 días para /media/*.webp inmutables
const HEADER_CACHED_AT = 'x-sw-cached-at';

self.addEventListener('install', (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      const validCaches = new Set([SHELL_CACHE, DATA_CACHE, IMAGE_CACHE]);
      await Promise.all(
        keys.map((key) => {
          if (!validCaches.has(key)) {
            return caches.delete(key);
          }
          return Promise.resolve(false);
        }),
      );
      await sweepExpiredEntries(IMAGE_CACHE, MEDIA_IMMUTABLE_AGE_MS);
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('message', (event) => {
  const data = event.data;
  if (!data || typeof data !== 'object') return;
  if (data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
  if (data.type === 'INVALIDATE_API_CACHE') {
    event.waitUntil(caches.delete(DATA_CACHE));
  }
});

async function stampResponse(response) {
  const headers = new Headers(response.headers);
  headers.set(HEADER_CACHED_AT, String(Date.now()));
  const body = await response.clone().arrayBuffer();
  return new Response(body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

function getCachedAgeMs(response) {
  const raw = response.headers.get(HEADER_CACHED_AT);
  const ts = raw ? Number(raw) : 0;
  if (!ts || Number.isNaN(ts)) return Number.POSITIVE_INFINITY;
  return Date.now() - ts;
}

async function sweepExpiredEntries(cacheName, maxAgeMs) {
  const cache = await caches.open(cacheName);
  const requests = await cache.keys();
  await Promise.all(
    requests.map(async (req) => {
      const match = await cache.match(req);
      if (!match) return;
      if (getCachedAgeMs(match) > maxAgeMs) {
        await cache.delete(req);
      }
    }),
  );
}

function isImageRequest(request, url) {
  if (request.destination === 'image') return true;
  if (url.hostname === 'api.esmasbarato.com' && url.pathname.startsWith('/media/')) return true;
  return /\.(webp|png|jpe?g|svg|gif|ico)(\?|$)/i.test(url.pathname);
}

function isApiDataRequest(request, url) {
  if (request.method !== 'GET') return false;
  if (url.hostname !== 'api.esmasbarato.com') return false;
  if (url.pathname.startsWith('/auth/')) return false;
  return (
    url.pathname.startsWith('/rest/v1/') ||
    url.pathname.startsWith('/scanner/v1/public/')
  );
}

function isStaticAsset(url) {
  return (
    url.origin === self.location.origin &&
    (url.pathname.startsWith('/assets/') ||
      /\.(woff2?|css|js|webmanifest)(\?|$)/i.test(url.pathname))
  );
}

async function handleNavigationNetworkFirst(request) {
  const cache = await caches.open(SHELL_CACHE);
  try {
    const netResponse = await fetch(request, { cache: 'no-store' });
    if (netResponse && netResponse.ok) {
      const stamped = await stampResponse(netResponse);
      await cache.put('/index.html', stamped);
    }
    return netResponse;
  } catch (err) {
    const cached = await cache.match('/index.html');
    if (cached && getCachedAgeMs(cached) <= HTML_MAX_AGE_MS) {
      return cached;
    }
    throw err;
  }
}

async function handleImageCacheFirst(request, url) {
  const cache = await caches.open(IMAGE_CACHE);
  const ttlMs =
    url.hostname === 'api.esmasbarato.com' && url.pathname.startsWith('/media/')
      ? MEDIA_IMMUTABLE_AGE_MS
      : IMAGE_MIN_AGE_MS;

  const cached = await cache.match(request);
  if (cached && getCachedAgeMs(cached) <= ttlMs) {
    return cached;
  }

  try {
    const netResponse = await fetch(request);
    if (netResponse && (netResponse.ok || netResponse.type === 'opaque')) {
      if (netResponse.ok) {
        const stamped = await stampResponse(netResponse);
        await cache.put(request, stamped);
      } else {
        await cache.put(request, netResponse.clone());
      }
    }
    return netResponse;
  } catch (err) {
    if (cached) return cached;
    throw err;
  }
}

async function fetchAndCacheApiData(request) {
  const cache = await caches.open(DATA_CACHE);
  const netResponse = await fetch(request, { cache: 'no-store' });
  if (netResponse && netResponse.ok) {
    const stamped = await stampResponse(netResponse);
    await cache.put(request, stamped);
  }
  return netResponse;
}

async function handleApiDataCacheFirst(request, event) {
  const cache = await caches.open(DATA_CACHE);
  const cached = await cache.match(request);
  if (cached) {
    const age = getCachedAgeMs(cached);
    if (age <= DATA_FRESH_MS) {
      return cached;
    }
    if (age <= DATA_MAX_AGE_MS) {
      event.waitUntil(fetchAndCacheApiData(request).catch(() => undefined));
      return cached;
    }
    await cache.delete(request);
  }

  return fetchAndCacheApiData(request);
}

async function handleStaticAssetCacheFirst(request, url) {
  const cache = await caches.open(SHELL_CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;

  const netResponse = await fetch(request);
  const contentType = (netResponse.headers.get('content-type') || '').toLowerCase();
  const isScriptOrStyle = /\.(js|mjs|css)(\?|$)/i.test(url.pathname);
  if (isScriptOrStyle && contentType.includes('text/html')) {
    return new Response('Chunk desactualizado', { status: 404 });
  }
  if (netResponse && netResponse.ok) {
    await cache.put(request, netResponse.clone());
  }
  return netResponse;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Nunca servir caché en escrituras; además invalidar caché API de datos al mutar
  if (request.method !== 'GET') {
    if (url.hostname === 'api.esmasbarato.com' && !url.pathname.startsWith('/auth/')) {
      event.waitUntil(caches.delete(DATA_CACHE));
    }
    return;
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;
  if (url.pathname === '/sw.js') return;
  if (url.pathname.startsWith('/api/') || /\.(xml|txt|md|json)(\?|$)/i.test(url.pathname)) return;
  if (url.hostname === 'api.esmasbarato.com' && url.pathname.startsWith('/auth/')) return;

  if (request.mode === 'navigate' && url.origin === self.location.origin) {
    event.respondWith(handleNavigationNetworkFirst(request));
    return;
  }

  if (isImageRequest(request, url)) {
    event.respondWith(handleImageCacheFirst(request, url));
    return;
  }

  if (isApiDataRequest(request, url)) {
    event.respondWith(handleApiDataCacheFirst(request, event));
    return;
  }

  if (isStaticAsset(url)) {
    event.respondWith(handleStaticAssetCacheFirst(request, url));
  }
});

// ============================================================================
// Web Push VAPID & Notification Click
// ============================================================================
self.addEventListener('push', (event) => {
  let payload = {
    title: 'esmasbarato.com',
    body: 'Tienes nuevas ofertas calientes y novedades en tu zona.',
    url: '/',
    tag: 'esmasbarato-push',
    icon: '/icons/icon-192.png',
  };

  if (event.data) {
    try {
      const parsed = event.data.json();
      payload = {
        ...payload,
        ...(typeof parsed === 'object' && parsed !== null ? parsed : {}),
      };
    } catch {
      payload.body = event.data.text() || payload.body;
    }
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: payload.icon || '/icons/icon-192.png',
      badge: '/icons/icon-192.png',
      tag: payload.tag || 'esmasbarato-push',
      data: { url: payload.url || '/' },
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl =
    (event.notification.data && event.notification.data.url) || '/';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client && client.url.includes(self.location.origin)) {
          client.navigate(targetUrl);
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
      return undefined;
    }),
  );
});
