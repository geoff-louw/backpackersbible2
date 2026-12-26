/**
 * bb-map-loader.js  —  BackpackersBible.com   (v2.15: on desktop pages with data-autoload="viewport" the map no longer starts the moment the page loads: it waits until the visitor has also done something (moved the mouse, scrolled, pressed a key or touched the screen) as well as the map being near the viewport, so the map's start-up work stays out of the page-load window (Lighthouse desktop Total Blocking Time); taps, filter buttons, "find on map" and ?filter= links are unchanged; opt out with data-autoload-wait="off" on the map shell; v2.14: on phones and tablets, tapping a filter button opens the map full-screen with that filter applied (also when the poster is showing again after a full-screen visit); v2.13: on phones and tablets, closing the full-screen map puts the poster ("tap to open") back instead of leaving a live map on the page; a tap on the poster opens the full-screen map again; "find on map" links bring the map back; opt out with data-poster-on-close="off" on the map shell; loads hostel-map.js v6.5; v2.12: loads hostel-map.js v6.4, where the map is created without waiting for the hostel data; v2.11: new optional data-extra-regions="key,key" on the map shell: those regions.json entries are drawn as well as the page's own (the Camino de Santiago page uses it for its three trail lines); v2.10: loads bb-vibe-grow.js v2, which draws the Camino dial for Camino hostels; v2.9: vibe meter overlay and popup fit, both on by default (opt out with data-vibe-grow="off" / data-popup-fit="off" on the map shell); v2.8: a filter button that turns out to match nothing, clicked before the map had loaded (or reached by a ?filter= link), now says so instead of being quietly dropped; v2.7: status lines and tooltips in Spanish on pages with lang="es"; v2.6: a fully rated region where nothing matches a filter now says so, instead of "still being compiled"; one filter at a time (MULTI_SELECT switch); filter_used analytics event; loads hostel-map.js v6.0)
 * Shared, tiny (no dependencies) loader for the inline hostel map. Replaces the iframe
 * "wakeUpMap" + filter-button script that used to be pasted into every page.
 *
 * Nothing heavy runs until the visitor shows intent: a tap on the map poster, a filter
 * button, a "find on map" link, the keyboard "load map" button, or a ?filter= link.
 * Only then are MapLibre, hostel-map.js and the hostel data downloaded.
 *
 * Filters: ONE AT A TIME by default (v2.5). Clicking a button switches to it; clicking the active button
 * again, or "All Hostels", clears the selection. Set MULTI_SELECT to true (just below) to bring back the
 * earlier behaviour, where each click toggles a button on or off and a hostel must match ALL the active
 * filters. The selection is mirrored in the address bar as ?filter=party (or ?filter=party,surfers when
 * MULTI_SELECT is on) so a filtered view can be shared or bookmarked.
 *
 * Analytics (v2.5): switching a filter on fires the GA4 event filter_used. Does nothing if gtag is missing.
 *
 * Page contract:
 *   <section class="sa-hostel-map-shell" id="hostel-map" data-bb-map data-region="catalonia" ...>
 *     <picture class="sa-hostel-map-poster">…</picture>
 *     <button type="button" class="sr-only" id="bb-map-load-btn">…</button>
 *     <div id="bb-map-wrap" class="sa-hostel-map-iframe bb-map-iframe" hidden></div>
 *   </section>
 *   <a data-filter="party" …>            filter buttons (anywhere on the page)
 *   <a data-hostel="alberg-banyoles" …>  "find on map" links (id must match hostels.json exactly)
 *
 * The wrapper is sized by the site CSS (.sa-hostel-map-iframe), exactly like the old iframe.
 * For the itinerary builder, wrap.contentWindow points at window, so the builder's existing
 * mapFrame.contentWindow.postMessage(...) calls reach the in-page map unchanged.
 *
 * data- attributes on the shell (all optional except region):
 *   data-region, data-center="lng,lat", data-mobile-center, data-zoom, data-mobile-zoom,
 *   data-pitch, data-bearing, data-country, data-hostels-url, data-regions-url,
 *   data-terrain="region,region" (ignored since hostel-map.js v5: no 3D terrain), data-locate-bounds="west,south,east,north",
 *   data-threshold="7", data-maplibre-js, data-maplibre-css, data-map-script,
 *   data-autoload="tap" (default) | "viewport" (load when scrolled near AND after the visitor's first interaction, desktop only; data-autoload-wait="off" skips the interaction wait)
 *   data-coast-url="/spain/assets/data/coastal-regions.json"  coloured coastlines (LineString entries, regions.json format)
 *   data-coast-page="/spain/es/regiones/espana-costera"  page the popups' "More info" links go to (keeps each line's #anchor)
 *   data-aria-label="..."  the map's screen-reader label, for pages not in English
 *   data-neighbours="off"  regional pages only: do not reveal the other regions' hostels when the visitor pans or zooms out
 *   data-coast-only  (no value needed) coastline-only map: no hostel pins, no region polygons, hostels.json and
 *                    regions.json are not downloaded
 */
(function () {
  'use strict';

  var shell = document.getElementById('hostel-map');
  if (!shell || !shell.hasAttribute('data-bb-map')) return;
  var wrap = document.getElementById('bb-map-wrap');
  if (!wrap) return;

  // Itinerary-builder compatibility: it expects an iframe-like "mapFrame"
  try { Object.defineProperty(wrap, 'contentWindow', { value: window }); } catch (e) { /* ignore */ }

  var poster = shell.querySelector('.sa-hostel-map-poster');
  var loadBtn = document.getElementById('bb-map-load-btn');
  var buttons = Array.prototype.slice.call(document.querySelectorAll('[data-filter]'));
  var ds = shell.dataset;

  // true  = several filters can be active together; a hostel must match ALL of them
  // false = one filter at a time (clicking another button switches to it)
  var MULTI_SELECT = false;

  // true  = a filter button that matches no hostel in this region is greyed out and cannot be clicked
  // false = every button stays live; choosing one that matches nothing here simply shows no pins (as on the South African guide)
  var GREY_EMPTY_BUTTONS = false;

  // v2.7: words shown to visitors (tooltips and the status line under the filter bar), chosen by <html lang="...">.
  // Every page gets English. To add a language, copy the "en" block, translate it and give it its two-letter code.
  var LANG = String(document.documentElement.getAttribute('lang') || 'en').slice(0, 2).toLowerCase();
  var STR = {
    en: {
      tipMulti:  'Select one or more to find your perfect hostel.',
      tipOne:    'Click to find your perfect hostel.',
      clearAll:  'Clear the filters and show all hostels.',
      comboNone: 'No hostels match this together with your other filters.',
      noneHere:  'No hostels match this filter here (yet).',
      compiling: 'Ratings for these filters are still being compiled \u2013 check back soon.',
      noneMulti: 'No hostels match all of those filters. Try removing one.',
      noneDone:  'No hostels here match that filter.',
      noneSoFar: 'No hostels match that filter here yet.',
      shown:     function (n) { return n + (n === 1 ? ' hostel shown.' : ' hostels shown.'); },
      partial:   function (r, t) { return ' Only ' + r + ' of the ' + t + ' hostels here have been rated for these filters so far.'; }
    }
  };
  var S = STR[LANG] || STR.en;

  var TIP = MULTI_SELECT ? S.tipMulti : S.tipOne;

  function track(name, params) {
    try { if (typeof window.gtag === 'function') window.gtag('event', name, params || {}); } catch (e) { /* ignore */ }
  }
  var readyPromise = null;
  var isReady = false;
  var parked = false;           // v2.13: true while the map is loaded but hidden and the poster is showing again
  var selected = [];            // active filter keys (the buttons' own data-filter values)
  var filtersReady = true;      // false while no hostel carries any filter data yet

  /* ── helpers ─────────────────────────────────────────────────────────── */
  function nums(str) {
    if (!str) return null;
    var a = str.split(',').map(Number);
    return a.some(isNaN) ? null : a;
  }
  function num(str) {
    return (str === undefined || str === '' || isNaN(Number(str))) ? undefined : Number(str);
  }
  function keyOf(btn) { return btn.getAttribute('data-filter'); }
  function findButton(key) {
    for (var i = 0; i < buttons.length; i++) {
      var k = keyOf(buttons[i]);
      if (k === key || k === 'is_' + key) return buttons[i];
    }
    return null;
  }

  // Status line under the filter bar: always read out to screen readers; shown to everyone
  // only when the chosen combination matches no hostels.
  var status = document.getElementById('bb-filter-status');
  if (!status) {
    status = document.createElement('p');
    status.id = 'bb-filter-status';
    status.className = 'sr-only';
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');
    var bar = document.querySelector('.map-filter-bar');
    if (bar && bar.parentNode) bar.parentNode.insertBefore(status, bar.nextSibling);
    else shell.parentNode.insertBefore(status, shell);
  }
  var SHOW_STATUS_LINE = false;   // false = the status line is never drawn on the page (screen readers still get it); true = show it again
  function say(text, visible) {
    status.textContent = text;
    if (visible && SHOW_STATUS_LINE) {
      status.className = '';
      status.style.cssText = 'text-align:center;margin:8px 12px;font-family:"Century Gothic",sans-serif;font-size:14px;font-weight:700;color:#670000;';
    } else {
      status.className = 'sr-only';
      status.style.cssText = '';
    }
  }

  // Tooltips: the "select one or more" hint on every button that has no title of its own
  buttons.forEach(function (b) {
    if (!b.getAttribute('title')) {
      b.setAttribute('title', keyOf(b) === 'all' ? S.clearAll : TIP);
    }
  });

  /* ── selection state → buttons, address bar, map ─────────────────────── */
  function renderButtons() {
    buttons.forEach(function (b) {
      var k = keyOf(b);
      var on = (k === 'all') ? selected.length === 0 : selected.indexOf(k) !== -1;
      b.classList.toggle('map-filter-btn--active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  function updateUrl() {
    try {
      var url = new URL(window.location.href);
      url.searchParams.delete('filter');
      var rest = url.searchParams.toString();
      // keep the commas readable: ?filter=party,surfers
      var qs = (rest ? rest + '&' : '') + (selected.length ? 'filter=' + selected.join(',') : '');
      history.replaceState(null, '', url.pathname + (qs ? '?' + qs : '') + url.hash);
    } catch (e) { /* history API unavailable: ignore */ }
  }

  // Dim (but keep clickable) buttons that would leave nothing once added to the current selection
  function dimEmptyCombos() {
    var api = window.BB_MAP_API;
    if (!MULTI_SELECT || !api || !filtersReady) return;   // with one filter at a time there are no combinations to dim
    buttons.forEach(function (b) {
      var k = keyOf(b);
      if (k === 'all' || b.getAttribute('aria-disabled') === 'true') return;
      var already = selected.indexOf(k) !== -1;
      var empty = !already && selected.length > 0 && api.count(selected.concat(k)) === 0;
      b.style.opacity = empty ? '0.55' : '';
      b.setAttribute('data-bb-empty', empty ? 'true' : 'false');
      b.setAttribute('title', empty ? S.comboNone
                                    : (k === 'all' ? S.clearAll : TIP));
    });
  }

  // v2.8: the sentence shown when a chosen filter matches nothing in this region (also used when a button is dropped on load)
  function noneText(api) {
    var r = api.rated ? api.rated() : null, t = api.total ? api.total() : null;
    var complete = r !== null && t !== null && t > 0 && r === t;
    var partial = (r !== null && t !== null && r < t) ? S.partial(r, t) : '';
    return (complete ? S.noneDone : S.noneSoFar) + partial;
  }

  function applyToMap() {
    var api = window.BB_MAP_API;
    if (!isReady || !api) return;
    // v2.6: a region is "complete" once every hostel in it carries rating data. If nothing matches a filter there,
    // that is a real answer ("none qualify"), not a sign that the ratings are still being compiled.
    var nRated = api.rated ? api.rated() : null, nTotal = api.total ? api.total() : null;
    var complete = nRated !== null && nTotal !== null && nTotal > 0 && nRated === nTotal;
    if (!filtersReady && !complete) {
      // No hostel has any rating or tag yet: keep every pin visible and say why nothing changes
      api.filter([]);
      say(selected.length ? S.compiling : '', selected.length > 0);
      return;
    }
    var n = api.filter(selected);
    var rated = api.rated ? api.rated() : null, total = api.total ? api.total() : null;
    var partial = (selected.length && rated !== null && total !== null && rated < total)
      ? S.partial(rated, total) : '';
    var none = MULTI_SELECT ? S.noneMulti : (complete ? S.noneDone : S.noneSoFar);
    if (selected.length && n === 0) say(none + partial, true);
    else if (partial) say(S.shown(n) + partial, false);   // no longer displayed; still read out to screen readers
    else say(selected.length ? S.shown(n) : '', false);
    dimEmptyCombos();
  }

  function toggle(key) {
    if (key === 'all') selected = [];
    else if (MULTI_SELECT) {
      var i = selected.indexOf(key);
      if (i === -1) selected.push(key); else selected.splice(i, 1);
    } else {
      // one at a time: a new button replaces the old one; the active button again turns the filter off
      selected = (selected.length === 1 && selected[0] === key) ? [] : [key];
    }
    renderButtons();
    updateUrl();
    applyToMap();

    // Analytics: only when a filter is switched ON (clearing or turning one off is not "using" a filter)
    if (key !== 'all' && selected.indexOf(key) !== -1) {
      var params = {
        filter_name: key,
        active_filters: selected.join(','),
        filter_count: selected.length,
        page_region: ds.region || 'national'
      };
      var api = window.BB_MAP_API;
      if (isReady && api && filtersReady) params.results_count = api.count(selected);   // absent on the very first click, before the map has loaded
      track('filter_used', params);
    }
  }

  function warmConnections() {
    ['https://tiles.openfreemap.org']
      .forEach(function (href) {
        var l = document.createElement('link');
        l.rel = 'preconnect';
        l.href = href;
        l.crossOrigin = '';
        document.head.appendChild(l);
      });
  }

  /* ── wake: load MapLibre + hostel-map.js + data, once ────────────────── */
  function wake() {
    if (readyPromise) return readyPromise;

    var isMobile = window.innerWidth <= 768;
    var cfg = {
      region: ds.region || 'national',
      center: (isMobile && nums(ds.mobileCenter)) || nums(ds.center) || undefined,
      zoom: (isMobile && num(ds.mobileZoom) !== undefined) ? num(ds.mobileZoom) : num(ds.zoom),
      pitch: num(ds.pitch),
      bearing: num(ds.bearing),
      countryName: ds.country,
      hostelsUrl: ds.hostelsUrl,
      regionsUrl: ds.regionsUrl,
      extraRegions: ds.extraRegions ? ds.extraRegions.split(',').map(function (k) { return k.trim(); }).filter(Boolean) : undefined,
      terrainRegions: ds.terrain !== undefined ? ds.terrain.split(',').filter(Boolean) : undefined,
      locateBounds: nums(ds.locateBounds) || undefined,
      filterThreshold: num(ds.threshold),
      maplibreJs: ds.maplibreJs,
      maplibreCss: ds.maplibreCss,
      coastUrl: ds.coastUrl,
      coastPage: ds.coastPage,
      ariaLabel: ds.ariaLabel,
      coastOnly: (ds.coastOnly !== undefined && ds.coastOnly !== 'false') ? true : undefined,
      neighbours: (ds.neighbours === 'off' || ds.neighbours === 'false') ? false : undefined,
      popupFit: (ds.popupFit === 'off' || ds.popupFit === 'false') ? undefined : true,   // popups kept on screen
      cssSized: true                      // the site CSS sizes #bb-map-wrap, like it did the iframe
    };
    Object.keys(cfg).forEach(function (k) { if (cfg[k] === undefined) delete cfg[k]; });
    window.BB_MAP_CONFIG = cfg;

    shell.classList.add('bb-map-loaded');
    wrap.hidden = false;
    wrap.style.display = '';
    if (poster) poster.style.display = 'none';

    readyPromise = new Promise(function (resolve, reject) {
      function onMsg(e) {
        if (e.source === window && e.data && e.data.type === 'BB_MAP_READY') {
          window.removeEventListener('message', onMsg);
          isReady = true;
          resolve();
        }
      }
      window.addEventListener('message', onMsg);

      var s = document.createElement('script');
      s.src = ds.mapScript || '/assets/js/hostel-map.js?v=6.7';
      s.onerror = function () {
        window.removeEventListener('message', onMsg);
        // Put the poster back so the visitor still sees a map image
        wrap.hidden = true;
        if (poster) poster.style.display = '';
        shell.classList.remove('bb-map-loaded');
        readyPromise = null;
        reject(new Error('hostel-map.js failed to load'));
      };
      document.head.appendChild(s);

      // The hostel vibe meters (bb-vibe-grow.js; scores come from /assets/data/vibe-scores.json): on phones the meter
      // grows out of the pin, on desktop it fades in beside the popup. On by default; a page can opt out with
      // data-vibe-grow="off" on the map shell.
      if (ds.vibeGrow !== 'off' && ds.vibeGrow !== 'false') {
        var vg = document.createElement('script');
        vg.src = ds.vibeScript || '/assets/js/bb-vibe-grow.js?v=6';
        vg.async = true;
        document.head.appendChild(vg);
      }
    });

    readyPromise.then(afterReady, function (err) { console.warn('BB map:', err.message); });
    return readyPromise;
  }
  window.BB_WakeUpMap = wake; // kept for pages/scripts that already call it

  // v2.13: after the full-screen map is closed (phones / tablets), hide the live map and show the poster again.
  // The map stays loaded in the background, so tapping the poster reopens it at once, with any filter still applied.
  function parkMap() {
    if (ds.posterOnClose === 'off' || ds.posterOnClose === 'false') return;
    if (!poster || parked) return;
    parked = true;
    wrap.hidden = true;
    wrap.style.display = 'none';
    poster.style.display = '';
    shell.classList.remove('bb-map-loaded');
    if (loadBtn) { try { loadBtn.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }
  }
  function unparkMap() {
    if (!parked) return;
    parked = false;
    shell.classList.add('bb-map-loaded');
    wrap.hidden = false;
    wrap.style.display = '';
    if (poster) poster.style.display = 'none';
  }
  window.addEventListener('bb-map-fullscreen-exit', parkMap);

  function afterReady() {
    var api = window.BB_MAP_API;
    if (api) {
      // If no filter matches any hostel at all, the ratings simply aren't compiled yet:
      // leave every button usable (and say so when one is used) instead of greying them all out
      filtersReady = buttons.some(function (b) { return keyOf(b) !== 'all' && api.count(keyOf(b)) > 0; });
    }
    var dropped = false;       // v2.8: true when the visitor's chosen filter turned out to match nothing here
    if (api && filtersReady && GREY_EMPTY_BUTTONS) {
      // Grey out (and disable) filter buttons that match nothing in this view at all
      buttons.forEach(function (b) {
        var k = keyOf(b);
        if (k === 'all') return;
        if (api.count(k) === 0) {
          b.setAttribute('aria-disabled', 'true');
          b.style.opacity = '0.4';
          b.title = S.noneHere;
          var i = selected.indexOf(k);
          if (i !== -1) { selected.splice(i, 1); dropped = true; }   // a chosen filter that matches nothing is dropped, and now explained below
        }
      });
      renderButtons();
      updateUrl();
    }
    applyToMap();
    if (dropped && api) {
      // applyToMap() has just cleared or rewritten the status line: put the explanation back, in front of whatever it says
      var rest = selected.length ? ' ' + status.textContent : '';
      say(noneText(api) + rest, true);
    }
    // Older code (and the itinerary builder) may listen for an iframe-style load event
    try { wrap.dispatchEvent(new Event('load')); } catch (e) { /* ignore */ }
  }

  /* ── intent triggers ─────────────────────────────────────────────────── */
  ['pointerenter', 'touchstart', 'focusin'].forEach(function (ev) {
    shell.addEventListener(ev, warmConnections, { once: true, passive: true });
  });
  // First tap on the map shell: load the map, and on phones carry straight on into the full-screen view
  // (openFullscreen() does nothing on desktop, so desktop behaviour is unchanged).
  // v2.13: this is no longer a one-off. After the full-screen map has been closed the poster is back, and a tap on it
  // brings the (already loaded) map back and opens it full-screen again.
  var firstTapDone = false;
  shell.addEventListener('click', function () {
    if (parked) {
      unparkMap();
      if (window.BB_MAP_API && window.BB_MAP_API.openFullscreen) window.BB_MAP_API.openFullscreen();
      return;
    }
    if (firstTapDone) return;
    firstTapDone = true;
    wake().then(function () {
      if (window.BB_MAP_API && window.BB_MAP_API.openFullscreen) window.BB_MAP_API.openFullscreen();
    }, function () { /* poster restored; nothing else to do */ });
  });
  if (loadBtn) loadBtn.addEventListener('click', function () { wake(); });

  // v2.14: phones / tablets: a filter tap carries straight on into the full-screen map, like a tap on the poster.
  // Does nothing on desktop (openFullscreen() is not available there), and nothing if the map is already full-screen
  // (the filter bar stays live on top of it, so its buttons are tapped while the map is open).
  function openFullscreenForFilter() {
    unparkMap();   // poster showing again after a full-screen visit: bring the map back first
    if (window.BB_MAP_API && window.BB_MAP_API.openFullscreen) window.BB_MAP_API.openFullscreen();
  }

  buttons.forEach(function (btn) {
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      if (btn.getAttribute('aria-disabled') === 'true') return;
      toggle(keyOf(btn));
      wake().then(openFullscreenForFilter, function () { /* poster restored; nothing else to do */ });
    });
    // The buttons are role="button" links, so Space must work as well as Enter
    btn.addEventListener('keydown', function (e) {
      if (e.key === ' ' || e.key === 'Spacebar') { e.preventDefault(); btn.click(); }
    });
  });

  // "FIND ON MAP" links:  <a href="#hostel-map" data-hostel="alberg-banyoles">
  document.addEventListener('click', function (e) {
    var link = e.target.closest ? e.target.closest('[data-hostel]') : null;
    if (!link) return;
    e.preventDefault();
    var id = link.getAttribute('data-hostel');
    shell.scrollIntoView({ behavior: 'smooth', block: 'start' });
    unparkMap();   // v2.13: if the poster is showing again after a full-screen visit, bring the map back first
    wake().then(function () {
      window.postMessage({ type: 'BB_OPEN_HOSTEL', id: id }, window.location.origin);
    }, function () { /* poster restored; nothing else to do */ });
  });

  /* ── deep link: ?filter=party,surfers ────────────────────────────────── */
  try {
    var wanted = new URL(window.location.href).searchParams.get('filter');
    if (wanted) {
      wanted.split(',').forEach(function (raw) {
        var b = findButton(raw.trim());
        if (b && keyOf(b) !== 'all' && selected.indexOf(keyOf(b)) === -1 && (MULTI_SELECT || selected.length === 0)) selected.push(keyOf(b));
      });
      if (selected.length) { renderButtons(); wake(); }
    }
  } catch (e) { /* ignore */ }

  /* ── optional: load when scrolled near AND the visitor has interacted (desktop only) ──────────────────
     v2.15: starting MapLibre + the hostel data costs several seconds of main-thread work. Doing it the moment the page
     loads put that work inside the page-load window (Lighthouse desktop: Total Blocking Time 4,350 ms). The map now
     starts once the shell is within 300px of the viewport AND the visitor has done something (mouse move, scroll,
     key press, touch). Everything else that wakes the map (a tap on the poster, the filter buttons, "find on map"
     links, ?filter= links) is unchanged.
     data-autoload-wait="off" on the shell brings back the old behaviour (load as soon as the shell is near). */
  if (ds.autoload === 'viewport' && window.innerWidth >= 1024 && 'IntersectionObserver' in window) {
    var waitForInteraction = ds.autoloadWait !== 'off';
    var isNear = false, hasInteracted = !waitForInteraction, autoStarted = false;
    var INTERACTION_EVENTS = ['pointermove', 'pointerdown', 'wheel', 'keydown', 'touchstart', 'scroll'];

    var io = new IntersectionObserver(function (entries) {
      isNear = entries[entries.length - 1].isIntersecting;
      maybeAutoStart();
    }, { rootMargin: '300px' });

    function onInteract() { hasInteracted = true; maybeAutoStart(); }

    function maybeAutoStart() {
      if (autoStarted || !isNear || !hasInteracted) return;
      autoStarted = true;
      io.disconnect();
      INTERACTION_EVENTS.forEach(function (ev) { window.removeEventListener(ev, onInteract, true); });
      // Let the interaction that triggered this finish first, so the page responds before the map's heavy start-up
      if ('requestIdleCallback' in window) window.requestIdleCallback(function () { wake(); }, { timeout: 1500 });
      else setTimeout(function () { wake(); }, 200);
    }

    if (waitForInteraction) {
      INTERACTION_EVENTS.forEach(function (ev) {
        window.addEventListener(ev, onInteract, { capture: true, passive: true });
      });
    }
    io.observe(shell);
  }
})();

/* Australia only: Itineraries and Working holidays buttons in the map filter row */
if (/^\/australia\/en\//.test(location.pathname)) {
  var bbModes = document.createElement('script');
  bbModes.src = '/australia/assets/js/australia-modes.js?v=13';
  document.head.appendChild(bbModes);
}
