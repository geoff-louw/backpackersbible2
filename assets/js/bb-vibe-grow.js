/**
 * bb-vibe-grow.js  —  BackpackersBible.com   (v2.1: on phones, while a meter is showing the map's own close button is switched off and a tap on the meter or on the map closes the meter; v2: Camino hostels get the Camino dial face; v1: phone and desktop overlay)
 *
 * PHONES: when a hostel's bottom sheet comes to the front on the map, that hostel's vibe meter
 * grows out of its pin and fills the free space above the sheet. It has an x to close it; closing (or
 * moving to another hostel) shrinks it back into the pin. Tap the same pin again to bring it back.
 *
 * DESKTOP: the meter fades in beside the hostel's popup (on whichever side has more room, level with the
 * top of the popup, kept inside the map). It is a child of the popup, so it moves with it and fades out
 * with it; nothing to close.
 *
 * Nothing in hostel-map.js is changed. This file only watches the sheets that hostel-map.js already
 * creates (.bb-sheet.is-front.is-open, with .bb-popup[data-bb-hostel-id] inside) and the pin that is
 * marked .bb-marker--active. The meter itself is drawn by the site's own vibe meter engine in
 * script-2.js (window.BB_VibeMeter), so it is exactly the same artwork and animation as on the page.
 *
 * Scores: vibe-scores.json in the same folder as the page's hostels.json (data-hostels-url); default /assets/data/vibe-scores.json  { "<hostel id>": { name, location, partyness, cleanliness,
 * activities, value, friendliness } }  (ids must match hostels.json exactly). A hostel with no entry
 * simply gets no meter.
 *
 * CAMINO hostels use the Camino dial face (data-meter="camino" in script-2.js). Their entry says so and carries the Camino
 * scores instead:  { "name": "...", "meter": "camino", "location": 8.2, "sociability": 4.0, "snore": 3.0, "cleanliness": 7.2,
 * "value": 7.2, "friendliness": 8.1, "selfcatering": "yes", "meals": "no" }   (selfcatering and meals: "yes" or "no", or true / false;
 * anything but yes counts as no). The six scores must all be numbers or the hostel gets no meter, as above.
 *
 * Loaded by bb-map-loader.js on every page with the map (opt out with data-vibe-grow="off" on the map shell).
 * Optional shell attribute: data-vibe-scores="/path/to/scores.json".
 */
(function () {
  'use strict';
  if (window.BB_VIBE_GROW) return;
  window.BB_VIBE_GROW = true;

  var shell      = document.getElementById('hostel-map');
  // The scores file lives beside the page's hostels.json (Spain: /spain/assets/data/, South Africa: /assets/data/).
  function defaultScoresUrl() {
    var h = shell && shell.dataset.hostelsUrl;
    if (h && /hostels\.json(\?.*)?$/.test(h)) return h.replace(/hostels\.json(\?.*)?$/, 'vibe-scores.json');
    return '/assets/data/vibe-scores.json';
  }
  var SCORES_URL = (shell && shell.dataset.vibeScores) || defaultScoresUrl();
  var KEYS       = ['location', 'partyness', 'cleanliness', 'activities', 'value', 'friendliness'];
  var CAMINO_KEYS = ['location', 'sociability', 'snore', 'cleanliness', 'value', 'friendliness'];
  var GROW_MS    = 460;
  var LEAVE_MS   = 340;
  var MARGIN     = 12;      // space kept around the dial
  var MIN_DIAL   = 150;     // smaller than this and the mini-dials cannot be read: no meter
  var MAX_DIAL   = 420;

  // Phones: while a meter is showing, the map's own close button does nothing, and tapping the meter or the map closes the meter
  // (the x and Esc still work too). false = only the x and Esc close it.
  var TAP_TO_CLOSE = true;

  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var scoresPromise = null;
  var current = null;       // { id, root, dial, card, x, grown }
  var dismissedId = null;   // the visitor closed this hostel's meter with the x
  var token = 0;            // bumped whenever a pending opening must be abandoned
  var cardSeq = 0;
  var syncQueued = false;

  /* ── styles ─────────────────────────────────────────────────────────── */
  var style = document.createElement('style');
  style.textContent =
    'body.bb-vibe-open #bb-map-close{opacity:.35;}' +
    '.bb-vibe-grow{position:fixed;left:0;top:0;width:0;height:0;z-index:10000;pointer-events:none;}' +
    '.bb-vibe-dial{position:fixed;pointer-events:none;opacity:0;' +
      'transform:translate3d(var(--bb-dx,0px),var(--bb-dy,0px),0) scale(var(--bb-s0,.1));' +
      'transition:transform ' + GROW_MS + 'ms cubic-bezier(.2,.8,.25,1),opacity .18s linear;' +
      'will-change:transform,opacity;}' +
    '.bb-vibe-dial.is-grown{opacity:1;transform:none;}' +
    '.bb-vibe-dial.is-leaving{opacity:0;' +
      'transition:transform ' + LEAVE_MS + 'ms cubic-bezier(.5,0,.75,.4),opacity ' + (LEAVE_MS - 60) + 'ms ease-in .06s;}' +
    '.bb-vibe-dial .vm-vibe-meter-card{pointer-events:auto;border-radius:50%;box-shadow:0 8px 26px rgba(0,0,0,.38);}' +
    '.bb-vibe-x{position:absolute;width:40px;height:40px;padding:0;border:0;border-radius:50%;background:#fff;' +
      'box-shadow:0 0 0 2px rgba(0,0,0,.18),0 2px 6px rgba(0,0,0,.3);cursor:pointer;pointer-events:auto;}' +
    '.bb-vibe-x::before,.bb-vibe-x::after{content:"";position:absolute;left:50%;top:50%;width:18px;height:2px;' +
      'margin:-1px 0 0 -9px;background:#333;border-radius:1px;}' +
    '.bb-vibe-x::before{transform:rotate(45deg);}' +
    '.bb-vibe-x::after{transform:rotate(-45deg);}' +
    '.bb-vibe-x:focus-visible{outline:3px solid #ffd400;outline-offset:2px;}' +
    '.bb-vibe-desk{position:absolute;pointer-events:none;opacity:0;transform:scale(.85);' +
      'transition:opacity .35s ease-in-out .1s,transform .35s cubic-bezier(.2,.8,.25,1) .1s;}' +
    '.bb-vibe-desk.is-on{opacity:1;transform:none;}' +
    '.bb-vibe-desk .vm-vibe-meter-card{pointer-events:auto;border-radius:50%;box-shadow:0 8px 26px rgba(0,0,0,.38);}' +
    '@media (prefers-reduced-motion:reduce){.bb-vibe-dial,.bb-vibe-dial.is-leaving,.bb-vibe-desk{transform:none !important;' +
      'transition:opacity .2s linear !important;}}';
  document.head.appendChild(style);

  /* ── helpers ────────────────────────────────────────────────────────── */
  function isPhone() { return window.innerWidth <= 768 && window.self === window.top; }

  function isCamino(entry) { return !!entry && entry.meter === 'camino'; }

  // True when the entry has every score its dial face needs. No (complete) scores: no meter.
  function hasScores(entry) {
    if (!entry) return false;
    var keys = isCamino(entry) ? CAMINO_KEYS : KEYS;
    return !keys.some(function (k) { return typeof entry[k] !== 'number'; });
  }

  function yesNo(v) {
    return (v === true || (typeof v === 'string' && /^(yes|y|true|1)$/i.test(v.trim()))) ? 'yes' : 'no';
  }

  function loadScores() {
    if (!scoresPromise) {
      scoresPromise = fetch(SCORES_URL, { credentials: 'same-origin' })
        .then(function (r) { return r.ok ? r.json() : {}; })
        .catch(function () { return {}; });
    }
    return scoresPromise;
  }

  function frontSheet() { return document.querySelector('.bb-sheet.is-front.is-open'); }

  function sheetHostelId(sheet) {
    var p = sheet && sheet.querySelector('.bb-popup[data-bb-hostel-id]');
    return p ? p.getAttribute('data-bb-hostel-id') : null;
  }

  function stackTop() {
    var top = Infinity;
    document.querySelectorAll('.bb-sheet.is-open').forEach(function (s) {
      top = Math.min(top, s.getBoundingClientRect().top);
    });
    return top === Infinity ? window.innerHeight : top;
  }

  // The free space: below the filter bar (the map wrapper starts there when full-screen), above the sheets.
  function freeRect() {
    var wrap = document.getElementById('bb-map-wrap');
    var wr = wrap ? wrap.getBoundingClientRect() : { top: 0, bottom: window.innerHeight };
    var top = Math.max(0, wr.top);
    var bottom = Math.min(wr.bottom, stackTop());
    var width = document.documentElement.clientWidth || window.innerWidth;
    return { left: 0, top: top, width: width, height: bottom - top };
  }

  function dialSize(r) {
    return Math.floor(Math.min(r.width - 2 * MARGIN, r.height - 2 * MARGIN, MAX_DIAL));
  }

  function pinCentre() {
    var icon = document.querySelector('.bb-marker--active .bb-marker-icon') ||
               document.querySelector('.bb-marker--active');
    if (!icon) return null;
    var b = icon.getBoundingClientRect();
    if (!b.width || b.right < 0 || b.left > window.innerWidth || b.bottom < 0 || b.top > window.innerHeight) return null;
    return { x: b.left + b.width / 2, y: b.top + b.height / 2, size: b.width };
  }

  function signature() {
    var p = pinCentre(), r = freeRect();
    return [Math.round(r.top), Math.round(r.height), p ? Math.round(p.x) + ',' + Math.round(p.y) : 'none'].join('|');
  }

  // Wait until the sheet has finished sliding and the map has finished easing, then call done().
  function settle(myToken, done) {
    var last = '', same = 0, t0 = performance.now();
    (function tick() {
      if (myToken !== token) return;
      var sig = signature();
      if (sig === last) same++; else { same = 0; last = sig; }
      if (same >= 4 || performance.now() - t0 > 1600) { done(); return; }
      requestAnimationFrame(tick);
    })();
  }

  function place(m) {
    var r = freeRect();
    var d = dialSize(r);
    if (d < MIN_DIAL) return false;
    var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    m.cx = cx; m.cy = cy; m.d = d;
    m.dial.style.left = (cx - d / 2) + 'px';
    m.dial.style.top = (cy - d / 2) + 'px';
    m.dial.style.width = d + 'px';
    m.dial.style.height = d + 'px';
    // the x sits just outside the dial's upper-right rim, in the corner of its square
    var rim = 0.4963 * d, off = 0.7071 * (rim + 22);
    m.x.style.left = (d / 2 + off - 20) + 'px';
    m.x.style.top = (d / 2 - off - 20) + 'px';
    return true;
  }

  function setFromPin(m) {            // the shrunken state: sitting on the pin (or on the spot, if the pin is out of view)
    var p = pinCentre();
    var dx = p ? p.x - m.cx : 0, dy = p ? p.y - m.cy : 0;
    var s0 = Math.max(0.05, Math.min(0.4, (p ? p.size : 32) / m.d));
    m.dial.style.setProperty('--bb-dx', dx + 'px');
    m.dial.style.setProperty('--bb-dy', dy + 'px');
    m.dial.style.setProperty('--bb-s0', String(s0));
  }

  function stopCard(m) {
    try { if (m.card && m.card.vmStopAnimations) m.card.vmStopAnimations(); } catch (e) { /* ignore */ }
  }

  /* ── the meter card itself (shared by phone and desktop) ────────────── */
  function newCard(entry) {
    var card = document.createElement('div');
    card.className = 'vm-vibe-meter-card';
    card.setAttribute('data-name', entry.name || 'Hostel');
    if (isCamino(entry)) {
      card.setAttribute('data-meter', 'camino');
      CAMINO_KEYS.forEach(function (k) { card.setAttribute('data-' + k, String(entry[k])); });
      card.setAttribute('data-selfcatering', yesNo(entry.selfcatering));
      card.setAttribute('data-meals', yesNo(entry.meals));
    } else {
      KEYS.forEach(function (k) { card.setAttribute('data-' + k, String(entry[k])); });
    }
    // the page's own card rules (width caps, centring, spacing) must not apply inside the overlay
    card.style.cssText = 'width:100%;height:100%;max-width:none;margin:0;transform:none;aspect-ratio:1/1;';
    return card;
  }

  // Call once the card is in the page. Draws the meter with the site's engine, then drops the yellow panel.
  function buildCard(card) {
    var api = window.BB_VibeMeter;
    if (!api || typeof api.build !== 'function') return false;
    try { api.build(card, 9000 + (++cardSeq)); } catch (e) { return false; }
    // An older script-2.js does not know the Camino dial and would draw the standard one: draw nothing instead.
    if (card.getAttribute('data-meter') === 'camino' && !card.querySelector('[data-vm-needle="sociability"]')) return false;
    var svg = card.querySelector('svg');
    if (svg) {
      var panel = svg.querySelector(':scope > rect[style*="ffd400"]');
      if (panel) { panel.remove(); svg.setAttribute('viewBox', '63.5 67.286 121.2 121.2'); }
    }
    return true;
  }

  /* ── open / close ───────────────────────────────────────────────────── */
  // While a meter is up on a phone, the map's close button is switched off (greyed, and its taps are swallowed below).
  function updateGate() {
    var on = !!(TAP_TO_CLOSE && current && isPhone());
    document.body.classList.toggle('bb-vibe-open', on);
    var b = document.getElementById('bb-map-close');
    if (b) { if (on) b.setAttribute('aria-disabled', 'true'); else b.removeAttribute('aria-disabled'); }
  }

  function removeNow(m) {
    if (!m) return;
    stopCard(m);
    if (m.root && m.root.parentNode) m.root.parentNode.removeChild(m.root);
    if (current === m) current = null;
    updateGate();
  }

  function closeNow() { token++; removeNow(current); }

  function closeAnimated(m) {
    if (!m || m.leaving) return;
    m.leaving = true;
    if (current === m) current = null;
    updateGate();
    stopCard(m);
    if (reduced) { removeNow(m); return; }
    setFromPin(m);
    m.dial.classList.remove('is-grown');
    m.dial.classList.add('is-leaving');
    var done = function () { removeNow(m); };
    m.dial.addEventListener('transitionend', function (e) { if (e.propertyName === 'transform') done(); });
    setTimeout(done, LEAVE_MS + 150);
  }

  function open(id, entry) {
    if (!window.BB_VibeMeter) return;

    var root = document.createElement('div');
    root.className = 'bb-vibe-grow';
    root.setAttribute('role', 'group');
    root.setAttribute('aria-label', 'Vibe meter for ' + (entry.name || 'this hostel'));

    var dial = document.createElement('div');
    dial.className = 'bb-vibe-dial';

    var card = newCard(entry);

    var x = document.createElement('button');
    x.type = 'button';
    x.className = 'bb-vibe-x';
    x.setAttribute('aria-label', 'Close vibe meter');

    dial.appendChild(card);
    dial.appendChild(x);
    root.appendChild(dial);

    var m = { id: id, root: root, dial: dial, card: card, x: x, grown: false, leaving: false, cx: 0, cy: 0, d: 0 };
    if (!place(m)) return;                       // not enough room on this screen
    document.body.appendChild(root);

    if (!buildCard(card)) { removeNow(m); return; }

    x.addEventListener('click', function (e) {
      e.stopPropagation();
      dismissedId = m.id;
      closeAnimated(m);
    });

    current = m;
    updateGate();
    setFromPin(m);

    var started = false;
    function begin() {
      if (started || current !== m) return;
      started = true;
      m.grown = true;
      if (card.vmStartAnimations) card.vmStartAnimations();
      if (card.vmStartOdometer) card.vmStartOdometer();
    }

    dial.getBoundingClientRect();               // commit the starting state
    requestAnimationFrame(function () {
      if (current !== m) return;
      dial.classList.add('is-grown');
      if (reduced) { begin(); return; }
      dial.addEventListener('transitionend', function (e) { if (e.propertyName === 'transform') begin(); });
      setTimeout(begin, GROW_MS + 120);
    });
  }

  function request(id) {
    var myToken = ++token;
    loadScores().then(function (scores) {
      if (myToken !== token) return;
      var entry = scores && scores[id];
      if (!hasScores(entry)) return;   // no (complete) scores: no meter
      settle(myToken, function () {
        if (myToken !== token || current) return;
        var f = frontSheet();
        if (!f || sheetHostelId(f) !== id) return;
        open(id, entry);
      });
    });
  }

  /* ── watching the sheets ────────────────────────────────────────────── */
  function sync() {
    syncQueued = false;
    if (!isPhone()) { closeNow(); return; }
    var f = frontSheet();
    var id = f ? sheetHostelId(f) : null;

    if (!id) {                                   // no sheet in front: no meter
      dismissedId = null;
      if (current) { var m = current; token++; closeAnimated(m); } else { token++; }
      return;
    }
    if (dismissedId && dismissedId !== id) dismissedId = null;
    if (current && current.id === id) return;
    if (dismissedId === id) return;
    if (current) removeNow(current);             // another hostel came to the front: swap straight away
    request(id);
  }

  function schedule() {
    if (syncQueued) return;
    syncQueued = true;
    requestAnimationFrame(sync);
  }

  var sheetObserver = new MutationObserver(schedule);
  function watchSheet(n) {
    if (n && n.classList && n.classList.contains('bb-sheet')) {
      sheetObserver.observe(n, { attributes: true, attributeFilter: ['class'] });
    }
  }
  new MutationObserver(function (muts) {
    muts.forEach(function (mu) { mu.addedNodes.forEach(watchSheet); });
    schedule();
  }).observe(document.body, { childList: true });
  document.querySelectorAll('.bb-sheet').forEach(watchSheet);

  // Tapping the pin of the hostel that is already in front brings its meter back after the x was used.
  document.addEventListener('click', function (e) {
    var mk = e.target && e.target.closest && e.target.closest('.bb-marker');
    if (mk && isPhone() && dismissedId && !current && mk.classList.contains('bb-marker--active')) {
      dismissedId = null;
      schedule();
    }
  }, true);

  // Phones: a tap on the meter or on the map closes the meter, and the map's own close button is dead until it has gone.
  // Taps on a pin, on the bottom sheet and on the map's own buttons are left alone.
  document.addEventListener('click', function (e) {
    if (!TAP_TO_CLOSE || !current || !isPhone()) return;
    var t = e.target;
    if (!t || !t.closest || t.closest('.bb-vibe-x')) return;          // the x has its own handler
    if (t.closest('#bb-map-close')) {                                 // inactive while the meter is showing
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    var onMeter = t.closest('.bb-vibe-grow');
    var onMap = t.closest('#bb-map') && !t.closest('.bb-marker') && !t.closest('.bb-sheet') && !t.closest('.maplibregl-ctrl');
    if (onMeter || onMap) {
      e.preventDefault();
      e.stopPropagation();
      dismissedId = current.id;
      closeAnimated(current);
    }
  }, true);

  // Esc closes the meter first, before the sheet or the full-screen map see it.
  window.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && current) {
      e.preventDefault();
      e.stopImmediatePropagation();
      dismissedId = current.id;
      closeAnimated(current);
    }
  }, true);

  // Turning the phone, or the address bar showing and hiding: refit the dial without replaying anything.
  var resizeTimer = null;
  function refit() {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      if (!current) return;
      if (!isPhone() || !place(current)) closeNow();
    }, 200);
  }
  window.addEventListener('resize', refit);
  window.addEventListener('orientationchange', refit);


  /* ── desktop: the meter beside the popup ────────────────────────────── */
  var DESK_DIAL = 260;      // preferred size
  var MIN_DESK  = 170;      // smaller than this and the meter is left out
  var GAP       = 14;       // between popup and dial
  var EDGE      = 8;        // kept clear of the map's edges
  var desk = [];            // { popup, id, dial, card, side, shown, hidden, last }

  function deskItem(popup) {
    for (var i = 0; i < desk.length; i++) if (desk[i].popup === popup) return desk[i];
    return null;
  }

  function deskDrop(m) {
    stopCard(m);
    if (m.dial && m.dial.parentNode) m.dial.parentNode.removeChild(m.dial);
    var i = desk.indexOf(m);
    if (i > -1) desk.splice(i, 1);
  }

  // Place the dial beside the popup, inside the map. Cheap enough to run on every popup move.
  function deskFit(m) {
    var wrap = document.getElementById('bb-map-wrap');
    var content = m.popup.querySelector('.maplibregl-popup-content');
    if (!wrap || !content || !m.dial) return;
    var wr = wrap.getBoundingClientRect(), pr = content.getBoundingClientRect(), po = m.popup.getBoundingClientRect();
    // the part of the map that is really on screen: below the fixed site header, above the bottom of the window
    var hd = document.getElementById('site-header');
    var vt = Math.max(wr.top, hd ? hd.getBoundingClientRect().bottom : 0);
    var vb = Math.min(wr.bottom, window.innerHeight);
    var roomR = wr.right - pr.right - GAP - EDGE;
    var roomL = pr.left - wr.left - GAP - EDGE;
    var side = m.side || (roomR >= roomL ? 'right' : 'left');
    var room = function (s) { return s === 'right' ? roomR : roomL; };
    var other = side === 'right' ? 'left' : 'right';
    if (room(side) < MIN_DESK && room(other) > room(side)) side = other;     // flip only when this side no longer fits
    var d = Math.floor(Math.min(DESK_DIAL, room(side), vb - vt - 2 * EDGE));
    if (d < MIN_DESK) {
      if (!m.hidden) { m.hidden = true; m.dial.style.visibility = 'hidden'; }
      return;
    }
    var top = Math.max(vt + EDGE, Math.min(pr.top, vb - EDGE - d));
    var left = side === 'right' ? pr.right + GAP : pr.left - GAP - d;
    var css = [d, Math.round(left - po.left), Math.round(top - po.top), side].join('|');
    if (m.hidden) { m.hidden = false; m.dial.style.visibility = ''; }
    if (css === m.last) return;
    m.last = css; m.side = side;
    m.dial.style.width = d + 'px';
    m.dial.style.height = d + 'px';
    m.dial.style.left = Math.round(left - po.left) + 'px';
    m.dial.style.top = Math.round(top - po.top) + 'px';
    m.dial.style.transformOrigin = side === 'right' ? 'left center' : 'right center';
  }

  function deskRequest(popup, id) {
    loadScores().then(function (scores) {
      var entry = scores && scores[id];
      if (!hasScores(entry)) return;
      if (!window.BB_VibeMeter || !popup.isConnected) return;

      // wait until the popup has stopped moving (the map may be easing it into view)
      var last = '', same = 0, t0 = performance.now();
      (function tick() {
        if (!popup.isConnected) return;
        var c = popup.querySelector('.maplibregl-popup-content');
        var b = c ? c.getBoundingClientRect() : null;
        var sig = (b && popup.classList.contains('bb-fade-in')) ? Math.round(b.left) + '|' + Math.round(b.top) + '|' + Math.round(b.height) : '';
        if (sig === last && sig) same++; else { same = 0; last = sig; }
        if (same >= 4 || performance.now() - t0 > 1500) { show(); return; }
        requestAnimationFrame(tick);
      })();

      function show() {
        if (!popup.isConnected || deskItem(popup) || !popup.classList.contains('bb-fade-in')) return;
        var dial = document.createElement('div');
        dial.className = 'bb-vibe-desk';
        dial.setAttribute('role', 'group');
        dial.setAttribute('aria-label', 'Vibe meter for ' + (entry.name || 'this hostel'));
        var card = newCard(entry);
        dial.appendChild(card);
        var m = { popup: popup, id: id, dial: dial, card: card, side: null, shown: false, hidden: false, last: '' };
        popup.appendChild(dial);
        if (!buildCard(card)) { popup.removeChild(dial); return; }
        desk.push(m);
        deskFit(m);
        m.shown = true;
        dial.getBoundingClientRect();                  // commit the faded-out state, then fade in
        requestAnimationFrame(function () {
          dial.classList.add('is-on');
          setTimeout(function () {
            if (!popup.isConnected || !popup.classList.contains('bb-fade-in') || deskItem(popup) !== m) return;
            if (card.vmStartAnimations) card.vmStartAnimations();
            if (card.vmStartOdometer) card.vmStartOdometer();
          }, reduced ? 0 : 450);
        });
        // follow the popup as the map moves; end the needle loops as soon as the popup starts to close
        new MutationObserver(function () {
          if (!popup.classList.contains('bb-fade-in') && m.shown) { stopCard(m); return; }
          if (!deskFitQueued) { deskFitQueued = true; requestAnimationFrame(function () { deskFitQueued = false; if (deskItem(popup) === m) deskFit(m); }); }
        }).observe(popup, { attributes: true, attributeFilter: ['style', 'class'] });
      }
    });
  }
  var deskFitQueued = false;

  function deskScan() {
    // forget meters whose popup has gone
    desk.slice().forEach(function (m) { if (!m.popup.isConnected) deskDrop(m); });
    if (isPhone()) return;
    document.querySelectorAll('.maplibregl-popup').forEach(function (popup) {
      if (popup.__bbVibeSeen) return;
      var p = popup.querySelector('.bb-popup[data-bb-hostel-id]');
      if (!p) return;                                  // region and coast popups have no meter
      popup.__bbVibeSeen = true;
      deskRequest(popup, p.getAttribute('data-bb-hostel-id'));
    });
  }

  var deskScanQueued = false;
  function deskSchedule() {
    if (deskScanQueued) return;
    deskScanQueued = true;
    requestAnimationFrame(function () { deskScanQueued = false; deskScan(); });
  }

  function startDesktop(wrap) {
    new MutationObserver(deskSchedule).observe(wrap, { childList: true, subtree: true });
    deskSchedule();
  }
  (function attachDesktop() {
    var wrap = document.getElementById('bb-map-wrap');
    if (wrap) { startDesktop(wrap); return; }
    var boot = new MutationObserver(function () {
      var w = document.getElementById('bb-map-wrap');
      if (w) { boot.disconnect(); startDesktop(w); }
    });
    boot.observe(shell || document.body, { childList: true, subtree: true });
  })();
  window.addEventListener('resize', function () {
    clearTimeout(deskResize);
    deskResize = setTimeout(function () { desk.forEach(deskFit); }, 150);
  });
  var deskResize = null;

  // Fetch the (small) scores file when the browser is idle, so the first tap is not waiting on it.
  if (window.requestIdleCallback) requestIdleCallback(loadScores, { timeout: 4000 });
  else setTimeout(loadScores, 2000);

  schedule();
})();
