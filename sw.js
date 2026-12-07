/* eslint-disable no-restricted-globals */
/**
 * Offline service worker for the MEDIA BUYING MASTERCLASS platform.
 *
 *  - the application shell (index.html + hashed assets + fonts) is pre-cached
 *    on install, so the reader can open the site without a network;
 *  - every JSON payload (content index, lessons, annexes) is cached on first
 *    read, then served from the cache;
 *  - figures are cached on demand (they are heavy: never pre-cached);
 *  - navigations fall back to the cached shell when the network is gone.
 *
 * Bump VERSION whenever the build changes: the old caches are dropped.
 */
const VERSION = 'v1.12.0';
const SHELL = `mbm-shell-${VERSION}`;
const DATA = `mbm-data-${VERSION}`;
const FIGS = `mbm-figs-${VERSION}`;
const MEDIA = `mbm-media-${VERSION}`;
/** rolling offline budget for audio: ~40 MB, oldest tracks evicted first */
const AUDIO_BUDGET = 40 * 1024 * 1024;

const PRECACHE = [
  './', './index.html', './404.html', './favicon.svg',
  './manifest.webmanifest',
  './content/index.json', './content/learning.json', './content/glossary.json',
  './content/quizzes.json', './content/exam.json', './content/practice.json',
  './content/metrics.json', './content/termindex.json', './content/gallery.json',
  './content/editorial.json', './content/audio.json',
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(SHELL);
    // individual failures must not abort the whole install
    await Promise.all(PRECACHE.map(u => cache.add(new Request(u, { cache: 'reload' })).catch(() => {})));
    self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keep = new Set([SHELL, DATA, FIGS, MEDIA]);
    for (const key of await caches.keys()) if (!keep.has(key)) await caches.delete(key);
    await self.clients.claim();
  })());
});

const isFigure = (url) => url.pathname.includes('/figures/');
const isData = (url) => /\/content\/(lessons\/[^/]+|.*)\.json$/.test(url.pathname);
const isUpload = (url) => url.pathname.includes('/assets/uploads/');
const isAudio = (url) => url.pathname.includes('/audio/');

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // 1. navigations: network first, cached shell as fallback (offline reading)
  if (req.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const fresh = await fetch(req);
        const cache = await caches.open(SHELL);
        cache.put('./index.html', fresh.clone());
        return fresh;
      } catch {
        const cache = await caches.open(SHELL);
        return (await cache.match('./index.html')) ?? (await cache.match('./')) ??
          new Response('Hors ligne', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
      }
    })());
    return;
  }

  // 2. JSON payloads: cache first (content is immutable per build), refreshed in the background
  // owner's own files (video, posters): always try the network, keep a copy for offline
  // audio: never touch the request. Seeking and "skip 15 s" rely on byte ranges,
  // and a cached 206 response would freeze the player at the first seconds.
  // A full (non-range) download is kept for offline replay, within a budget.
  if (isAudio(url)) {
    event.respondWith((async () => {
      try {
        const res = await fetch(req);
        if (res.status === 200 && !req.headers.has('range')) {
          const cache = await caches.open(MEDIA);
          const key = url.pathname;
          await cache.delete(key);
          await cache.put(key, res.clone());
          const keys = await cache.keys();
          let size = (await Promise.all(keys.map(async k => {
            const r = await cache.match(k);
            return r ? Number(r.headers.get('Content-Length') ?? 0) : 0;
          }))).reduce((a, b) => a + b, 0);
          for (const k of keys) {
            if (size <= AUDIO_BUDGET) break;
            const r = await cache.match(k);
            size -= r ? Number(r.headers.get('Content-Length') ?? 0) : 0;
            await cache.delete(k);
          }
        }
        return res;
      } catch {
        const cache = await caches.open(MEDIA);
        return (await cache.match(url.pathname)) ?? new Response('', { status: 503 });
      }
    })());
    return;
  }

  if (isUpload(url)) {
    event.respondWith((async () => {
      const cache = await caches.open(FIGS);
      try {
        const res = await fetch(req, { headers: { Range: req.headers.get('Range') ?? '' } });
        if (res.ok && res.status === 200) cache.put(req, res.clone());
        return res;
      } catch {
        return (await cache.match(req)) ?? new Response('', { status: 503 });
      }
    })());
    return;
  }

  if (isData(url)) {
    event.respondWith((async () => {
      const cache = await caches.open(DATA);
      const hit = await cache.match(req);
      const net = fetch(req).then(r => { if (r.ok) cache.put(req, r.clone()); return r; }).catch(() => null);
      return hit ?? (await net) ?? new Response('{"error":"offline"}', { status: 503, headers: { 'Content-Type': 'application/json' } });
    })());
    return;
  }

  // 3. figures: cache first, then network
  if (isFigure(url)) {
    event.respondWith((async () => {
      const cache = await caches.open(FIGS);
      const hit = await cache.match(req);
      if (hit) return hit;
      try {
        const res = await fetch(req);
        if (res.ok) cache.put(req, res.clone());
        return res;
      } catch {
        return new Response('', { status: 503 });
      }
    })());
    return;
  }

  // 4. static assets (hashed JS/CSS, fonts): cache first
  event.respondWith((async () => {
    const cache = await caches.open(SHELL);
    const hit = await cache.match(req);
    if (hit) return hit;
    try {
      const res = await fetch(req);
      if (res.ok && (url.pathname.includes('/assets/') || url.pathname.includes('/fonts/'))) {
        cache.put(req, res.clone());
      }
      return res;
    } catch {
      return new Response('', { status: 503 });
    }
  })());
});
