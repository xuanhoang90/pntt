// Service Worker: mở nhanh + đọc được cả khi mất mạng
const VERSION = 'v2';
const SHELL_CACHE = 'shell-' + VERSION;
const CHAPTER_CACHE = 'chapters-v1';
const FONT_CACHE = 'fonts-v1';
const MAX_CHAPTERS = 400;
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(SHELL_CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const keep = new Set([SHELL_CACHE, CHAPTER_CACHE, FONT_CACHE]);
    for (const k of await caches.keys()) if (!keep.has(k)) await caches.delete(k);
    await self.clients.claim();
  })());
});

async function trim(cacheName, max) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  for (let i = 0; i < keys.length - max; i++) await cache.delete(keys[i]);
}

async function staleWhileRevalidate(req, cacheName) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(req);
  const net = fetch(req).then(res => {
    if (res && (res.ok || res.type === 'opaque')) cache.put(req, res.clone());
    return res;
  }).catch(() => null);
  return hit || (await net) || Response.error();
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Font Google
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(staleWhileRevalidate(req, FONT_CACHE));
    return;
  }
  if (url.origin !== location.origin) return;

  // Danh sách chương: ưu tiên mạng, rớt thì dùng cache
  if (/\/index[12]?\.json$/.test(url.pathname)) {
    e.respondWith((async () => {
      const cache = await caches.open(SHELL_CACHE);
      try {
        const res = await fetch(req);
        if (res.ok) cache.put(req, res.clone());
        return res;
      } catch (err) {
        return (await cache.match(req)) || Response.error();
      }
    })());
    return;
  }

  // Nội dung chương: cache trước
  if (/\/c[12]\/[\w-]+\.txt$/.test(url.pathname)) {
    e.respondWith((async () => {
      const cache = await caches.open(CHAPTER_CACHE);
      const hit = await cache.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok) {
        await cache.put(req, res.clone());
        trim(CHAPTER_CACHE, MAX_CHAPTERS);
      }
      return res;
    })());
    return;
  }

  // Vỏ trang: trả cache ngay, cập nhật ngầm
  e.respondWith(staleWhileRevalidate(req, SHELL_CACHE));
});
