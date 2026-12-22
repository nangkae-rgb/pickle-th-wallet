/*
 * pickle-th-wallet — service worker
 * Offline-first app shell + network-first exchange rate (with cache fallback).
 * Bump VERSION whenever any shell file changes so clients pick up the new build.
 */
const VERSION = 'v3';
const SHELL_CACHE = 'pickle-th-wallet-shell-' + VERSION;
const RATE_CACHE = 'pickle-th-wallet-rate';
const RATE_URL = 'https://open.er-api.com/v6/latest/USD';

const SHELL = [
  './',
  './index.html',
  './styles.css',
  './app-core.js',
  './app.js',
  './manifest.json',
  './icon.svg',
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE)
      .then((cache) => cache.addAll(SHELL.map((path) => new Request(path, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(
      keys.filter((key) => key !== SHELL_CACHE && key !== RATE_CACHE).map((key) => caches.delete(key))
    )).then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  let url;
  try { url = new URL(req.url); } catch (e) { return; }

  if (url.origin === 'https://open.er-api.com') {
    event.respondWith(networkFirstRate(req));
    return;
  }
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    const indexUrl = new URL('./index.html', self.registration.scope).href;
    event.respondWith(
      caches.match(indexUrl).then((cached) => {
        if (cached) return cached;
        return fetch(req).then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(SHELL_CACHE).then((cache) => cache.put(indexUrl, copy));
          }
          return res;
        }).catch(() => caches.match(indexUrl));
      })
    );
    return;
  }

  // Static app shell: cache-first, then network (and remember what we fetch).
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(SHELL_CACHE).then((cache) => cache.put(req, copy));
        }
        return res;
      });
    })
  );
});

async function networkFirstRate(req) {
  const cache = await caches.open(RATE_CACHE);
  try {
    const res = await fetch(req);
    if (res && res.ok) {
      await cache.put(RATE_URL, res.clone());
    }
    return res;
  } catch (err) {
    const cached = await cache.match(RATE_URL);
    if (cached) return cached;
    return new Response(JSON.stringify({ result: 'error', error: 'offline' }), {
      status: 503,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}
