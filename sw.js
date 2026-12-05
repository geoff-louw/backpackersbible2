/* ============================================================
   sw.js — Backpackers Bible service worker (v3)
   Lives at the site root so it can cover / and /spain/.

   What it does:
   - Does nothing for visitors who have not downloaded an app
     (no caches = ordinary website, straight to the network).
   - Once a guide has been downloaded (by /js/pwa.js), serves it
     offline: pages network-first (fresh when online, cached when
     offline or slow), everything else cache-first with a quiet
     background refresh.
   - Serves OpenFreeMap vector tiles from the downloaded map cache
     (version-agnostic key), so the liberty-style map works offline.

   What it does NOT do: download anything. All downloading is done
   by pwa.js from the page, so progress is visible and a failed
   service-worker install can never stall a download again.
   ============================================================ */

var SW_VERSION = 'bb-sw-3-2026-12-05';

var MAP_CACHE = 'bb-map';
var APP_CACHES = { 'south-africa': 'bb-south-africa', 'spain': 'bb-spain' };

/* Cross-origin hosts the service worker may serve from cache.
   tiles.openfreemap.org = the map; the CDNs = MapLibre etc. if the
   map loader pulls them from a CDN. Nothing else is touched. */
var MAP_HOST = 'tiles.openfreemap.org';
var CDN_HOSTS = ['unpkg.com', 'cdn.jsdelivr.net', 'cdnjs.cloudflare.com'];

var NAV_TIMEOUT_MS = 4000;
var MAX_RUNTIME_TILES = 6000;

self.addEventListener('install', function () {
  self.skipWaiting();
});

self.addEventListener('activate', function (event) {
  event.waitUntil((async function () {
    /* Remove the old v2 cache from the previous service worker. */
    var keys = await caches.keys();
    await Promise.all(keys
      .filter(function (k) { return k.indexOf('backpackers-bible') === 0; })
      .map(function (k) { return caches.delete(k); }));
    await self.clients.claim();
  })());
});

/* ---------- key helpers (kept identical in pwa.js) ---------- */

/* Pages are stored under one canonical key whichever way they are
   linked: /x/y, /x/y/, /x/y.html and /x/y/index.html are all "/x/y". */
function pageKey(u) {
  var p = u.pathname;
  p = p.replace(/\/index\.html$/, '/').replace(/\.html$/, '');
  if (p.length > 1) p = p.replace(/\/+$/, '');
  return u.origin + p;
}

function isPagePath(u) {
  var last = u.pathname.split('/').pop();
  return last === '' || last.indexOf('.') === -1 || /\.html$/.test(last);
}

/* OpenFreeMap tile URLs contain a dated version folder that changes
   every few weeks. Store tiles under a version-free key. */
function tileKey(u) {
  var m = u.pathname.match(/^\/planet\/[^/]+\/(\d+\/\d+\/\d+)\.(pbf|mvt)$/);
  return m ? u.origin + '/planet/_/' + m[1] + '.' + m[2] : null;
}

/* ---------- fetch ---------- */

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;

  var url = new URL(req.url);
  var sameOrigin = url.origin === self.location.origin;
  var isMap = url.hostname === MAP_HOST;
  var isCdn = CDN_HOSTS.indexOf(url.hostname) !== -1;
  if (!sameOrigin && !isMap && !isCdn) return;

  if (sameOrigin) {
    /* Never intercept the worker itself or the download manifest. */
    if (url.pathname === '/sw.js' || url.pathname === '/pwa-packs.json') return;
    /* pwa.js uses cache:'reload' when it deliberately wants fresh files. */
    if (req.mode !== 'navigate' && (req.cache === 'reload' || req.cache === 'no-store')) return;
  }

  event.respondWith(handle(event, url, isMap, isCdn));
});

async function handle(event, url, isMap, isCdn) {
  var req = event.request;

  var names = await caches.keys();
  var bb = names.filter(function (n) { return n.indexOf('bb-') === 0; });
  if (!bb.length) return fetch(req);            /* nothing downloaded: plain website */

  if (isMap) return mapRequest(req, url);
  if (isCdn) return cacheFirst(req, null);

  if (req.mode === 'navigate' || (isPagePath(url) && req.destination === 'document')) {
    return pageRequest(req, url);
  }
  return assetRequest(event, req, url);
}

/* ---------- cache lookup ---------- */

async function lookup(req, url, page) {
  if (page) {
    var hit = await caches.match(pageKey(url), { ignoreVary: true });
    if (hit) return hit;
  }
  var exact = await caches.match(req, { ignoreVary: true });
  if (exact) return exact;
  /* ?v=5 on a stylesheet or script should still find the stored copy. */
  return caches.match(url.origin + url.pathname, { ignoreSearch: true, ignoreVary: true });
}

/* ---------- pages: fresh when online, cached when not ---------- */

async function pageRequest(req, url) {
  var cached = await lookup(req, url, true);

  if (!cached) {
    try { return await fetch(req); }
    catch (e) {
      var off = await caches.match('/offline.html');
      return off || Response.error();
    }
  }

  try {
    var res = await withTimeout(fetch(req), NAV_TIMEOUT_MS);
    if (res && res.ok && !res.redirected) {
      refreshStore(pageKey(url), res.clone(), url);
    }
    return res;
  } catch (e) {
    return cached;
  }
}

/* ---------- everything else: cached copy first, refresh quietly ---------- */

async function assetRequest(event, req, url) {
  var cached = await lookup(req, url, false);

  if (cached) {
    if (!req.headers.has('range')) {
      event.waitUntil(
        fetch(req).then(function (res) {
          if (res && res.ok) return refreshStore(req.url, res, url);
        }).catch(function () {})
      );
    }
    return rangeAware(req, cached);
  }

  try { return await fetch(req); }
  catch (e) { return Response.error(); }
}

async function cacheFirst(req, key) {
  var hit = await caches.match(key || req, { ignoreVary: true });
  if (hit) return hit;
  return fetch(req);
}

/* ---------- map ---------- */

async function mapRequest(req, url) {
  var tk = tileKey(url);

  if (tk) {
    var tile = await caches.match(tk, { ignoreVary: true });
    if (tile) return tile;
    try {
      var res = await fetch(req);
      if (res && res.ok) {
        var c = await caches.open(MAP_CACHE);
        await c.put(tk, res.clone());
        trimTiles(c);
      }
      return res;
    } catch (e) {
      /* Offline and this tile was not saved: an empty tile draws as blank map
         without raising a map error (an error before the map has loaded could
         make hostel-map.js swap the map for its "Offline" picture). */
      return new Response(new ArrayBuffer(0), { status: 200, headers: { 'Content-Type': 'application/x-protobuf' } });
    }
  }

  /* Style, TileJSON, sprites, fonts: network when possible, else the
     copy saved during the download. */
  try {
    var r = await fetch(req);
    if (r && r.ok) {
      var mc = await caches.open(MAP_CACHE);
      await mc.put(req, r.clone());
    }
    return r;
  } catch (e) {
    var saved = await caches.match(req, { ignoreVary: true });
    return saved || Response.error();
  }
}

var trimming = false;
async function trimTiles(cache) {
  if (trimming) return;
  trimming = true;
  try {
    var keys = await cache.keys();
    var tiles = keys.filter(function (k) { return k.url.indexOf('/planet/_/') !== -1; });
    var extra = tiles.length - MAX_RUNTIME_TILES;
    for (var i = 0; i < extra; i++) await cache.delete(tiles[i]);
  } catch (e) {}
  trimming = false;
}

/* ---------- small utilities ---------- */

function withTimeout(promise, ms) {
  return new Promise(function (resolve, reject) {
    var t = setTimeout(function () { reject(new Error('timeout')); }, ms);
    promise.then(function (v) { clearTimeout(t); resolve(v); },
                 function (e) { clearTimeout(t); reject(e); });
  });
}

/* Quietly refresh an entry, but only inside a cache that already
   holds that app's files (never start caching for a visitor who has
   not downloaded the guide). */
async function refreshStore(key, res, url) {
  var name = APP_CACHES[url.pathname.indexOf('/spain/') === 0 ? 'spain' : 'south-africa'];
  if (!(await caches.has(name))) return;
  var cache = await caches.open(name);
  var existing = await cache.match(key, { ignoreSearch: true });
  /* Only refresh things already stored; do not grow the cache. */
  if (!existing) return;
  await cache.put(key, res);
}

/* Safari and Chrome request audio and video in byte ranges; a plain
   cached 200 response breaks that offline. */
async function rangeAware(req, res) {
  var range = req.headers.get('range');
  if (!range || res.status !== 200) return res;
  var m = /bytes=(\d*)-(\d*)/.exec(range);
  if (!m) return res;
  var buf = await res.clone().arrayBuffer();
  var size = buf.byteLength;
  var start = m[1] === '' ? Math.max(0, size - parseInt(m[2], 10)) : parseInt(m[1], 10);
  var end = m[1] === '' || m[2] === '' ? size - 1 : Math.min(parseInt(m[2], 10), size - 1);
  if (start >= size || start > end) {
    return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + size } });
  }
  return new Response(buf.slice(start, end + 1), {
    status: 206,
    statusText: 'Partial Content',
    headers: {
      'Content-Type': res.headers.get('Content-Type') || 'application/octet-stream',
      'Content-Length': String(end - start + 1),
      'Content-Range': 'bytes ' + start + '-' + end + '/' + size,
      'Accept-Ranges': 'bytes'
    }
  });
}
