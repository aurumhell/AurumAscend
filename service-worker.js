/* AurumAscend offline application shell. */
'use strict';

const CACHE_VERSION = 'aurumascend-shell-v83';;
const IMAGE_CACHE = 'aurumascend-images-v6';
const CORS_IMAGE_CACHE = 'aurumascend-images-cors-v1';
const BASE = new URL('./', self.location.href);
const SUPABASE_SDK_URL = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1';
const SHELL_FILES = [
  './',
  'index.html',
  'account.html',
  'my-teyvat.html',
  'wish-history.html',
  'privacy-policy.html',
  'card.html',
  'banners.html',
  'characters.html',
  'events.html',
  'banner-studio.html',
  'offline.html',
  'manifest.webmanifest',
  'css/style.css',
  'css/aurum-experience.css',
  'css/events.css',
  'css/banner-studio.css',
  'css/home.css',
  'css/my-teyvat.css',
  'css/wish-lab.css',
  'css/privacy-policy.css',
  'js/banners-i18n.js',
  'js/characters.js',
  'js/events.js',
  'data/genshin-calendar.json',
  'js/banners.js?v=20261220-banner-fixes',
  'js/banner-history.js?v=20261220-banner-fixes',
  'data/banner-history.json',
  'data/wish-item-assets.json?v=20261220-banner-fixes',
  'js/wish-history-core.js',
  'js/wish-history-drive.js',
  'js/google-drive-config.js',
  'js/wish-history.js',
  'js/i18n.js',
  'js/site-i18n.js',
  'js/site-nav.js',
  'js/banner-studio.js',
  'js/supabase-config.js',
  'js/supabase-client.js',
  'js/supabase-auth.js',
  'js/my-teyvat-core.js',
  'js/my-teyvat-store.js',
  'js/my-teyvat.js',
  'js/account.js',
  'js/pwa.js',
  'i18n/ru.json',
  'i18n/en.json',
  'assets/favicon.svg',
  'assets/aurum-symbol.svg'
].map(path => new URL(path, BASE).href);

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_VERSION);
    await cache.addAll(SHELL_FILES);
    try {
      const sdkResponse = await fetch(new Request(SUPABASE_SDK_URL, { mode: 'no-cors' }));
      await cache.put(SUPABASE_SDK_URL, sdkResponse);
    } catch {
      // The app shell still installs; auth can load the SDK on the next online visit.
    }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name =>
      name.startsWith('aurumascend-') && name !== CACHE_VERSION &&
      name !== IMAGE_CACHE && name !== CORS_IMAGE_CACHE
    ).map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

async function networkFirst(request) {
  try {
    const response = await fetch(request);
    if (response && response.ok) {
      const cache = await caches.open(CACHE_VERSION);
      cache.put(request, response.clone()).catch(() => {});
    }
    return response;
  } catch {
    return await caches.match(request) ||
      await caches.match(new URL('my-teyvat.html', BASE).href) ||
      await caches.match(new URL('offline.html', BASE).href);
  }
}

async function staleWhileRevalidate(request) {
  const cached = await caches.match(request);
  const network = fetch(request).then(response => {
    if (response && (response.ok || response.type === 'opaque')) {
      caches.open(CACHE_VERSION).then(cache => cache.put(request, response.clone())).catch(() => {});
    }
    return response;
  }).catch(() => cached);
  return cached || network;
}

async function cachedGameImage(request) {
  // no-cors <img> responses may be opaque. They must never be reused by an
  // anonymous-CORS Image() request used for canvas/PNG export.
  const corsRequest = request.mode === 'cors';
  const cacheName = corsRequest ? CORS_IMAGE_CACHE : IMAGE_CACHE;
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  if (cached && (!corsRequest || cached.type !== 'opaque')) return cached;
  try {
    const response = await fetch(request);
    const cacheableCorsResponse = corsRequest && response && response.ok && response.type !== 'opaque';
    const cacheableImageResponse = !corsRequest && response && (response.ok || response.type === 'opaque');
    if (cacheableCorsResponse || cacheableImageResponse) {
      cache.put(request,response.clone()).catch(() => {});
    }
    return response;
  } catch {
    if (cached && (!corsRequest || cached.type !== 'opaque')) return cached;
    return new Response('', { status:504, statusText:'Image unavailable offline' });
  }
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);

  if (url.href === SUPABASE_SDK_URL) {
    event.respondWith(staleWhileRevalidate(request));
    return;
  }

  const isProjectStorageImage =
    url.hostname === 'wbovmojglwjwfabejpxg.supabase.co' &&
    url.pathname.startsWith('/storage/v1/object/public/aurum-assets/');
  const isGameCdnImage = /(^|\.)(gi\.deve\.sh|gachabase\.net|hoyobuild\.com|enka\.network|gi\.yatta\.moe|static\.nanoka\.cc|upload-os-bbs\.mihoyo\.com)$/i.test(url.hostname);
  const isPaimonImage = url.hostname === 'raw.githubusercontent.com' &&
    url.pathname.startsWith('/MadeBaruna/paimon-moe/main/static/images/');

  if (request.destination === 'image' && (isProjectStorageImage || isGameCdnImage || isPaimonImage)) {
    event.respondWith(cachedGameImage(request));
    return;
  }

  if (url.origin !== self.location.origin) return;
  if (request.mode === 'navigate') {
    event.respondWith(networkFirst(request));
    return;
  }

  event.respondWith(staleWhileRevalidate(request));
});
