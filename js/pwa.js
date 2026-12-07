/* ============================================================
   pwa.js — Backpackers Bible: install + offline download (v3)

   One click on any [data-bb-install] link or button:
     - Android / desktop Chrome, Edge, Samsung Internet: opens the
       browser's install prompt straight away, then downloads the
       guide for the country being viewed, with a real progress bar.
     - iPhone / iPad: Safari cannot install from a button, so the
       link opens the "Get the app" page with the three taps needed.
       The download then happens inside the installed app, because
       iOS keeps Safari and home-screen apps in separate storage.
     - Any other browser: the link opens the "Get the app" page,
       which offers the download and manual install steps.

   Everything is downloaded from the page (not from the service
   worker), so progress is always visible and a stalled service
   worker can never leave the user staring at a dead button.

   Data comes from /pwa-packs.json, built by build-pwa-packs.mjs.
   ============================================================ */
(function () {
  'use strict';

  /* If the script is ever included twice on a page, ignore the second copy. */
  if (window.BBPWA) return;

  var PACKS_URL = '/pwa-packs.json';
  var MAP_CACHE = 'bb-map';
  var CONCURRENCY = 6;
  var GLYPH_RANGES = ['0-255', '256-511', '8192-8447', '8448-8703'];
  var TILE_EST_BYTES = 18000;      /* used for the progress bar when sizes are unknown */
  var META_EST_BYTES = 1500000;    /* style, sprites, fonts */

  var ua = navigator.userAgent || '';
  var isIos = /iphone|ipad|ipod/i.test(ua) ||
              (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var isStandalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
                     navigator.standalone === true;
  var supported = ('serviceWorker' in navigator) && ('caches' in window);
  var path = location.pathname;

  var deferredPrompt = null;
  var otherReady = false;
  var packsData = null;
  var busy = false;
  var cancelled = false;

  /* ---------------------------------------------------------
     Small helpers
     --------------------------------------------------------- */
  function qs(sel, root) { return (root || document).querySelector(sel); }
  function qsa(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function store() {
    try { return JSON.parse(localStorage.getItem('bb_pwa') || '{}'); } catch (e) { return {}; }
  }
  function saveStore(obj) {
    try { localStorage.setItem('bb_pwa', JSON.stringify(obj)); } catch (e) {}
  }
  function packState(id) { return (store().packs || {})[id] || null; }
  function setPackState(id, value) {
    var s = store(); s.packs = s.packs || {}; s.packs[id] = value; saveStore(s);
  }

  function currentPackId() {
    if (path.indexOf('/spain/es/') === 0) return 'spain-es';
    if (path.indexOf('/spain/') === 0) return 'spain-en';
    return 'south-africa';
  }

  function mb(bytes) {
    if (!bytes) return '';
    return bytes >= 1e6 ? Math.round(bytes / 1e6) + ' MB' : Math.max(1, Math.round(bytes / 1e3)) + ' KB';
  }

  function dateText(ts) {
    try { return new Date(ts).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); }
    catch (e) { return ''; }
  }

  /* Same key rules as sw.js */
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
  function tileKey(u) {
    var m = u.pathname.match(/^\/planet\/[^/]+\/(\d+\/\d+\/\d+)\.(pbf|mvt)$/);
    return m ? u.origin + '/planet/_/' + m[1] + '.' + m[2] : null;
  }

  /* ---------------------------------------------------------
     Service worker
     --------------------------------------------------------- */
  if (supported) {
    navigator.serviceWorker.register('/sw.js').catch(function (err) {
      console.log('Service worker failed:', err);
    });
  }

  function whenWorkerReady(ms) {
    return new Promise(function (resolve) {
      var done = false;
      var t = setTimeout(function () { if (!done) { done = true; resolve(false); } }, ms);
      navigator.serviceWorker.ready.then(function () {
        if (!done) { done = true; clearTimeout(t); resolve(true); }
      });
    });
  }

  /* ---------------------------------------------------------
     Install prompt
     --------------------------------------------------------- */
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredPrompt = e;
    refreshVisibility();
  });

  window.addEventListener('appinstalled', function () {
    var s = store(); s.installed = Date.now(); saveStore(s);
    deferredPrompt = null;
    refreshVisibility();
  });

  /* ---------------------------------------------------------
     Pack list
     --------------------------------------------------------- */
  function loadPacks() {
    if (packsData) return Promise.resolve(packsData);
    return fetch(PACKS_URL, { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error('pwa-packs.json ' + r.status);
      return r.json();
    }).then(function (j) { packsData = j; return j; });
  }

  function packBytes(pack) {
    var total = 0;
    (pack.files || []).forEach(function (f) { total += f[1] || 0; });
    total += (pack.external || []).length * 200000;
    if (pack.map) total += META_EST_BYTES + (pack.map.tiles || []).length * (pack.map.tileBytes || TILE_EST_BYTES);
    return total;
  }

  /* ---------------------------------------------------------
     Download
     --------------------------------------------------------- */
  function runPool(items, worker, limit) {
    var i = 0;
    function next() {
      if (cancelled || i >= items.length) return Promise.resolve();
      var item = items[i++];
      return worker(item).then(next);
    }
    var starters = [];
    for (var n = 0; n < Math.min(limit, items.length); n++) starters.push(next());
    return Promise.all(starters);
  }

  function fetchOnce(url, opts) {
    return fetch(url, opts).then(function (res) {
      if (!res.ok) throw new Error(url + ' ' + res.status);
      return res;
    });
  }

  function fetchRetry(url, opts) {
    return fetchOnce(url, opts).catch(function () {
      return new Promise(function (r) { setTimeout(r, 600); }).then(function () { return fetchOnce(url, opts); });
    });
  }

  /* Re-wrap redirected responses: the browser refuses to show a
     redirected response for a page navigation. */
  function clean(res) {
    if (!res.redirected) return Promise.resolve(res);
    return res.blob().then(function (b) {
      return new Response(b, { status: res.status, statusText: res.statusText, headers: res.headers });
    });
  }

  function storageCheck(total) {
    if (!(navigator.storage && navigator.storage.estimate)) return Promise.resolve();
    return navigator.storage.estimate().then(function (est) {
      if (est && est.quota && (est.quota - (est.usage || 0)) < total * 1.15) {
        throw new Error('Not enough free space on this device. This guide needs about ' + mb(total) + '.');
      }
    }, function () { /* estimate unavailable: carry on */ });
  }

  function downloadPack(packId, onProgress) {
    var ps = packState(packId);
    var force = !!(ps && ps.version);     /* an update: ask the network, not the HTTP cache */
    var pack, total;
    var done = 0, failedCritical = 0, failedOther = 0, failedExternal = 0, mapFailed = false, lastTick = 0;

    function tick(add) {
      done += add;
      var now = Date.now();
      if (now - lastTick > 120) { lastTick = now; onProgress(Math.min(done / total, 0.999), done, total); }
    }

    return loadPacks().then(function (data) {
      pack = data.packs[packId];
      if (!pack) throw new Error('Unknown guide: ' + packId);
      total = packBytes(pack);
      return storageCheck(total);
    }).then(function () {
      /* Ask the browser not to evict the saved guide when space runs low. */
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});
      return Promise.all([caches.open('bb-' + pack.app), caches.open(MAP_CACHE)]);
    }).then(function (cs) {
      var appCache = cs[0], mapCache = cs[1];
      var origin = location.origin;

      /* Site files: pages, css, js and data first, pictures last (the build script orders them). */
      function fileWorker(f) {
        var u = new URL(f[0], origin);
        var key = isPagePath(u) ? pageKey(u) : u.href;
        var size = f[1] || 20000;
        var critical = isPagePath(u) || /\.(css|js|json|woff2?)$/i.test(u.pathname);
        var check = force ? Promise.resolve(null) : appCache.match(key, { ignoreSearch: true });
        return check.then(function (hit) {
          if (hit) { tick(size); return; }
          return fetchRetry(u.href, { cache: force ? 'reload' : 'default', credentials: 'same-origin' })
            .then(clean)
            .then(function (res) { return appCache.put(key, res); })
            .then(function () { tick(size); })
            .catch(function (e) {
              if (critical) failedCritical++; else failedOther++;
              console.warn('Not saved:', f[0], e && e.message);
              tick(size);
            });
        });
      }

      /* MapLibre etc. when the map loader takes it from a CDN. */
      function externalWorker(url) {
        return appCache.match(url).then(function (hit) {
          if (hit && !force) { tick(200000); return; }
          return fetchRetry(url, { mode: 'cors' })
            .then(function (res) { return appCache.put(url, res); })
            .catch(function () { failedExternal++; })
            .then(function () { tick(200000); });
        });
      }

      return runPool(pack.files, fileWorker, CONCURRENCY)
        .then(function () { return runPool(pack.external || [], externalWorker, 3); })
        .then(function () {
          if (cancelled || !pack.map) return;
          return downloadMap(pack.map, mapCache, tick, force).catch(function (e) {
            mapFailed = true;
            console.warn('Map not saved:', e && e.message);
          });
        })
        .then(function () {
          if (cancelled) return { cancelled: true };
          var allowed = Math.max(3, Math.round(pack.files.length * 0.01));
          var ok = failedExternal === 0 && !mapFailed && failedCritical <= allowed;
          if (ok) {
            setPackState(packId, { version: pack.version, time: Date.now(), bytes: total });
            try { if (/^spain-/.test(packId)) localStorage.setItem('bb_lang_spain', packId.slice(-2)); } catch (e) {}
          }
          return { cancelled: false, ok: ok, failedCritical: failedCritical, failedExternal: failedExternal, failedOther: failedOther, mapFailed: mapFailed };
        });
    });
  }

  /* ---- the interactive map: style, sprites, fonts, tiles ---- */
  function downloadMap(map, mapCache, tick, force) {
    var styleUrl = map.style;
    var styleJson;
    var tileTemplate = null;

    return fetchRetry(styleUrl, { mode: 'cors' }).then(function (res) {
      return mapCache.put(styleUrl, res.clone()).then(function () { return res.json(); });
    }).then(function (style) {
      styleJson = style;
      var sources = style.sources || {};
      var jobs = Object.keys(sources).map(function (k) {
        var s = sources[k];
        if (s.type !== 'vector') return null;
        if (s.url) {
          return fetchRetry(s.url, { mode: 'cors' }).then(function (res) {
            return mapCache.put(s.url, res.clone()).then(function () { return res.json(); });
          }).then(function (tj) { if (!tileTemplate && tj.tiles && tj.tiles[0]) tileTemplate = tj.tiles[0]; });
        }
        if (s.tiles && s.tiles[0] && !tileTemplate) tileTemplate = s.tiles[0];
        return null;
      }).filter(Boolean);
      return Promise.all(jobs);
    }).then(function () {
      var extras = [];
      var sprite = styleJson.sprite;
      if (typeof sprite === 'string') {
        ['.json', '.png', '@2x.json', '@2x.png'].forEach(function (sfx) { extras.push(sprite + sfx); });
      }
      if (styleJson.glyphs) {
        collectFonts(styleJson.layers || []).forEach(function (stack) {
          GLYPH_RANGES.forEach(function (range) {
            extras.push(styleJson.glyphs.replace('{fontstack}', stack.join(',')).replace('{range}', range));
          });
        });
      }
      return runPool(extras, function (url) {
        return fetchOnce(url, { mode: 'cors' })
          .then(function (res) { return mapCache.put(url, res); })
          .catch(function () { /* some glyph ranges do not exist: fine */ });
      }, 4);
    }).then(function () {
      tick(META_EST_BYTES);
      if (!tileTemplate) throw new Error('No tile source found in map style');
      var tiles = map.tiles || [];
      var tb = map.tileBytes || TILE_EST_BYTES;
      return runPool(tiles, function (zxy) {
        var url = tileTemplate.replace('{z}', zxy.split('/')[0]).replace('{x}', zxy.split('/')[1]).replace('{y}', zxy.split('/')[2]);
        var key = tileKey(new URL(url));
        if (!key) { tick(tb); return Promise.resolve(); }
        var p = force ? Promise.resolve(null) : mapCache.match(key);
        return p.then(function (hit) {
          if (hit) { tick(tb); return; }
          return fetchOnce(url, { mode: 'cors' })
            .then(function (res) { return mapCache.put(key, res); })
            .catch(function () { /* empty ocean tiles may 404: fine */ })
            .then(function () { tick(tb); });
        });
      }, 8);
    });
  }

  function collectFonts(layers) {
    var found = {};
    function addStack(arr) { found[arr.join(',')] = arr; }
    function extract(v) {
      if (Array.isArray(v)) {
        if (v.length && v.every(function (x) { return typeof x === 'string'; })) { addStack(v); return; }
        v.forEach(extract);
      } else if (v && typeof v === 'object') {
        Object.keys(v).forEach(function (k) { extract(v[k]); });
      }
    }
    layers.forEach(function (l) { if (l.layout && l.layout['text-font']) extract(l.layout['text-font']); });
    return Object.keys(found).map(function (k) { return found[k]; });
  }

  /* ---------------------------------------------------------
     Bottom sheet UI
     --------------------------------------------------------- */
  var sheet = null;

  function ensureSheet() {
    if (sheet) return sheet;
    var wrap = document.createElement('div');
    wrap.id = 'bb-sheet';
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-label', 'Offline guide');
    wrap.hidden = true;
    wrap.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:2147483000;background:#fff;color:#222;' +
      'border-top:4px solid #bc1d23;box-shadow:0 -4px 18px rgba(0,0,0,.35);padding:16px 16px calc(16px + env(safe-area-inset-bottom,0px));' +
      'font-family:"Century Gothic",CenturyGothic,Arial,sans-serif;font-size:.95rem;line-height:1.4;box-sizing:border-box;max-height:80vh;overflow:auto';
    wrap.innerHTML =
      '<div style="max-width:640px;margin:0 auto">' +
      '<div id="bb-sheet-title" style="font-weight:bold;font-size:1.05rem;color:#670000;margin-bottom:6px"></div>' +
      '<div id="bb-sheet-text" aria-live="polite" style="margin-bottom:10px"></div>' +
      '<div id="bb-sheet-bar" hidden style="height:12px;background:#eee;border:1px solid #670000;border-radius:6px;overflow:hidden;margin-bottom:12px">' +
        '<div id="bb-sheet-fill" style="height:100%;width:0;background:#FFD700;transition:width .2s"></div></div>' +
      '<div id="bb-sheet-actions" style="display:flex;flex-wrap:wrap;gap:10px"></div></div>';
    document.body.appendChild(wrap);
    sheet = wrap;
    return wrap;
  }

  function showSheet(o) {
    var s = ensureSheet();
    qs('#bb-sheet-title', s).textContent = o.title || '';
    qs('#bb-sheet-text', s).innerHTML = o.html || '';
    var bar = qs('#bb-sheet-bar', s);
    bar.hidden = o.progress == null;
    if (o.progress != null) qs('#bb-sheet-fill', s).style.width = Math.round(o.progress * 100) + '%';
    var box = qs('#bb-sheet-actions', s);
    box.innerHTML = '';
    (o.actions || []).forEach(function (a) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = a.label;
      b.style.cssText = 'font-family:inherit;font-weight:bold;font-size:.95rem;padding:10px 16px;cursor:pointer;border:2px solid #670000;border-radius:4px;' +
        (a.primary ? 'background:#bc1d23;color:#fff;border-color:#bc1d23' : 'background:#fff;color:#670000');
      b.addEventListener('click', a.onClick);
      box.appendChild(b);
    });
    s.hidden = false;
  }

  function hideSheet() { if (sheet) sheet.hidden = true; }

  function updateProgress(frac, done, total) {
    if (!sheet || sheet.hidden) return;
    qs('#bb-sheet-fill', sheet).style.width = Math.round(frac * 100) + '%';
    qs('#bb-sheet-text', sheet).innerHTML = 'Downloading… <b>' + Math.round(frac * 100) + '%</b> (' + mb(done) + ' of about ' + mb(total) + '). ' +
      'Please keep this page open and your screen on.';
  }

  /* ---------------------------------------------------------
     Flows
     --------------------------------------------------------- */
  function titleFor(packId, data) {
    var p = data && data.packs[packId];
    return p ? p.title : 'guide';
  }

  function runDownload(packId) {
    if (busy) return;
    if (!supported) {
      showSheet({ title: 'Offline not supported', html: 'This browser can’t save the guide for offline use. Try Chrome, Edge, Samsung Internet or Safari.',
        actions: [{ label: 'Close', onClick: hideSheet }] });
      return;
    }
    busy = true; cancelled = false;
    var wake = null;
    if (navigator.wakeLock && navigator.wakeLock.request) {
      navigator.wakeLock.request('screen').then(function (w) { wake = w; }).catch(function () {});
    }
    showSheet({ title: 'Downloading the guide', html: 'Getting ready… This is a big download, so Wi-Fi is best. You can cancel at any time.', progress: 0,
      actions: [{ label: 'Cancel', onClick: function () { cancelled = true; } }] });

    whenWorkerReady(15000).then(function (ok) {
      if (!ok) throw new Error('The offline helper didn’t start. Please reload the page and try again.');
      return downloadPack(packId, updateProgress);
    }).then(function (r) {
      busy = false; if (wake) wake.release().catch(function () {});
      if (r.cancelled) {
        showSheet({ title: 'Download stopped', html: 'What was saved is kept, so the next try carries on from here.',
          actions: [{ label: 'Resume', primary: true, onClick: function () { runDownload(packId); } }, { label: 'Close', onClick: hideSheet }] });
      } else if (r.ok) {
        var homeIcon = isStandalone || !!store().installed;
        showSheet({ title: '✓ Ready offline',
          html: 'The guide is saved on this phone, map included, and works with no signal.' +
                ((r.failedOther || r.failedCritical) ? ' (' + (r.failedOther + r.failedCritical) + ' small items could not be saved.)' : '') +
                (homeIcon ? ' Open it any time from the icon on your home screen.'
                          : ' Open <b>backpackersbible.com</b> in your browser any time, even with no signal.' +
                            '<br><small style="color:#555">This phone didn’t offer a home-screen icon. Some phones do it from the browser menu (⋮), but not all.</small>'),
          progress: 1, actions: [{ label: 'Done', primary: true, onClick: function () { hideSheet(); refreshStatus(); } }] });
        refreshStatus();
      } else {
        var why = r.mapFailed ? 'The map couldn’t be saved.' : (r.failedExternal ? 'The map software couldn’t be saved.' : r.failedCritical + ' pages or files couldn’t be saved.');
        showSheet({ title: 'Download didn’t finish', html: why + ' Check your connection and try again. Files already saved are kept.',
          actions: [{ label: 'Try again', primary: true, onClick: function () { runDownload(packId); } }, { label: 'Close', onClick: hideSheet }] });
      }
    }).catch(function (e) {
      busy = false; if (wake) wake.release().catch(function () {});
      showSheet({ title: 'Download didn’t start', html: (e && e.message ? e.message : 'Please check your connection and try again.'),
        actions: [{ label: 'Try again', primary: true, onClick: function () { runDownload(packId); } }, { label: 'Close', onClick: hideSheet }] });
    });
  }

  function offerDownload(packId, opts) {
    opts = opts || {};
    loadPacks().then(function (data) {
      var pack = data.packs[packId];
      var ps = packState(packId);
      var size = mb(packBytes(pack));
      if (ps && ps.version === pack.version && !opts.force) {
        showSheet({ title: '✓ ' + pack.title + ' is saved for offline use', html: 'Downloaded ' + dateText(ps.time) + '.',
          actions: [{ label: 'Update now', onClick: function () { runDownload(packId); } }, { label: 'Close', onClick: hideSheet }] });
        return;
      }
      var update = ps && ps.version && ps.version !== pack.version;
      showSheet({
        title: update ? 'A newer ' + pack.title + ' guide is ready' : (opts.installed ? 'App added. Now download the guide' : 'Download the ' + pack.title + ' guide'),
        html: 'About <b>' + size + '</b>, including the interactive map. Best on Wi-Fi.',
        actions: [{ label: 'Download (' + size + ')', primary: true, onClick: function () { runDownload(packId); } },
                  { label: 'Not now', onClick: hideSheet }]
      });
    }).catch(function () {
      showSheet({ title: 'Couldn’t reach the guide', html: 'Please check your connection and try again.', actions: [{ label: 'Close', onClick: hideSheet }] });
    });
  }

  function onWifi() {
    var c = navigator.connection;
    return !!(c && (c.type === 'wifi' || c.type === 'ethernet') && !c.saveData);
  }

  function iosSheet() {
    showSheet({
      title: 'Add to your home screen',
      html: '<ol style="margin:0 0 4px 18px;padding:0"><li>Tap the <b>Share</b> button (the square with an arrow) in Safari.</li>' +
            '<li>Choose <b>Add to Home Screen</b>, then <b>Add</b>.</li>' +
            '<li>Open the new icon. It will offer to download the guide for offline use.</li></ol>',
      actions: [{ label: 'Got it', primary: true, onClick: hideSheet }]
    });
  }

  function manualSheet(packId) {
    loadPacks().then(function (data) {
      var size = mb(packBytes(data.packs[packId]));
      var already = !!store().installed;
      showSheet({
        title: 'Save the ' + titleFor(packId, data) + ' guide for offline use',
        html: already
          ? 'The app is already on this phone. Download the guide here (about ' + size + ') and the app will use it offline.'
          : 'Your browser can’t add an app icon automatically, but it can still save the whole guide, map included (about ' + size + '). ' +
            'Afterwards it opens from your browser with no signal. Best on Wi-Fi.',
        actions: [{ label: 'Download (' + size + ')', primary: true, onClick: function () { runDownload(packId); } }, { label: 'Not now', onClick: hideSheet }]
      });
    }).catch(function () { hideSheet(); });
  }

  function promptInstall(packId, dp) {
    deferredPrompt = null;
    refreshVisibility();
    dp.prompt();
    dp.userChoice.then(function (choice) {
      if (choice.outcome === 'accepted') {
        var st = store(); st.installed = Date.now(); saveStore(st);
        runDownload(packId);          /* straight on: the progress sheet shows the size and a Cancel button */
      } else {
        loadPacks().then(function (data) {
          showSheet({ title: 'No problem', html: 'You can still save the guide for offline use in this browser, without the home-screen icon.',
            actions: [{ label: 'Download anyway (' + mb(packBytes(data.packs[packId])) + ')', onClick: function () { runDownload(packId); } },
                      { label: 'Close', onClick: hideSheet }] });
        });
      }
    });
  }

  /* Called from the click, so prompt() keeps its user gesture. */
  function startFlow(packId) {
    if (isStandalone) { offerDownload(packId); return; }

    if (deferredPrompt) { promptInstall(packId, deferredPrompt); return; }

    if (isIos) { iosSheet(); return; }

    /* Chrome can take a second or two after the page loads to offer the install box.
       A tap keeps its permission for several seconds, so wait briefly before giving up. */
    showSheet({ title: 'One moment…', html: 'Checking whether your phone can add the app…' });
    var waited = 0;
    var timer = setInterval(function () {
      waited += 150;
      if (deferredPrompt) { clearInterval(timer); hideSheet(); promptInstall(packId, deferredPrompt); }
      else if (waited >= 2500) { clearInterval(timer); manualSheet(packId); }
    }, 150);
  }

  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target.closest('[data-bb-install]') : null;
    if (!t) return;
    var packId = t.getAttribute('data-bb-install') || currentPackId();
    var isLink = t.tagName === 'A';
    var onAppPage = /\/get-the-app\/?$/.test(path);

    /* From an ordinary page with no way to prompt in place, let the link go to the "Get the app" page. */
    if (isLink && !onAppPage && !deferredPrompt && !isStandalone) return;

    e.preventDefault();
    startFlow(packId);
  });

  /* ---------------------------------------------------------
     Page furniture: show/hide blocks, sizes, status text
     --------------------------------------------------------- */
  function refreshVisibility() {
    var mode;
    if (isStandalone) mode = 'standalone';
    else if (isIos) mode = 'ios';
    else if (deferredPrompt) mode = 'prompt';
    else mode = otherReady ? 'other' : 'wait';
    qsa('[data-bb-show]').forEach(function (el) {
      el.hidden = el.getAttribute('data-bb-show').split(' ').indexOf(mode) === -1;
    });
    var note = document.getElementById('ios-install-note');
    if (note) note.style.display = (isIos && !isStandalone) ? 'block' : 'none';
  }

  function refreshStatus() {
    var els = qsa('[data-bb-size],[data-bb-status]');
    if (!els.length) return;
    loadPacks().then(function (data) {
      els.forEach(function (el) {
        var id = el.getAttribute('data-bb-size') || el.getAttribute('data-bb-status');
        var pack = data.packs[id];
        if (!pack) return;
        if (el.hasAttribute('data-bb-size')) { el.textContent = mb(packBytes(pack)); return; }
        var ps = packState(id);
        el.textContent = ps && ps.version
          ? (ps.version === pack.version ? '✓ Saved for offline use (' + dateText(ps.time) + ')' : 'Saved ' + dateText(ps.time) + ' · a newer version is available')
          : 'Not downloaded yet · about ' + mb(packBytes(pack));
      });
    }).catch(function () {});
  }

  /* The home-screen icon opens /spain/en/?source=pwa. If the visitor
     last chose the Spanish pack, go to the Spanish home page. */
  function languageRedirect() {
    if (!isStandalone || !/[?&]source=pwa/.test(location.search)) return;
    if (path.indexOf('/spain/en/') !== 0) return;
    var lang; try { lang = localStorage.getItem('bb_lang_spain'); } catch (e) {}
    if (lang !== 'es') return;
    var alt = qs('link[rel="alternate"][hreflang="es"]');
    if (alt && alt.href) location.replace(alt.href);
  }

  function autoOffer() {
    if (!isStandalone || !supported) return;
    try { if (sessionStorage.getItem('bb_offer_shown')) return; } catch (e) {}
    var id = currentPackId();
    var ps = packState(id);
    if (ps && ps.version) return;
    try { sessionStorage.setItem('bb_offer_shown', '1'); } catch (e) {}
    offerDownload(id, { installed: true });
  }

  document.addEventListener('DOMContentLoaded', function () {
    refreshVisibility();
    refreshStatus();
    languageRedirect();
    setTimeout(function () { otherReady = true; refreshVisibility(); }, 2500);
  });

  window.addEventListener('load', function () { setTimeout(autoOffer, 2500); });

  window.BBPWA = { download: runDownload, offer: offerDownload, packs: loadPacks };
}());
