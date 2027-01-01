/**
 * hostel-map.js  —  BackpackersBible.com shared interactive map  (v3: inline, country-neutral, bottom sheet)
 * Requires: MapLibre GL JS 4.1.3 (loaded here from unpkg unless cfg.maplibreJs / cfg.maplibreCss are set)
 *
 * v2 changes from v1 (everything else is unchanged):
 *   - Runs directly in the host page. No iframe. window.top === window, so the existing
 *     BB_* postMessage protocol (BB_FILTER_MAP, BB_OPEN_HOSTEL, BB_SELECT_MODE, BB_DRAW_ROUTE,
 *     BB_CLEAR_ROUTE, BB_MAP_READY, BB_REGION_TOGGLED) keeps working in-page, so the itinerary
 *     builder needs no changes.
 *   - Country-neutral: hostelsUrl, regionsUrl, countryName, height, terrainRegions,
 *     locateBounds, filterThreshold, maplibreJs and maplibreCss are configurable.
 *   - Filters match legacy booleans (is_party: true) OR numeric scores (scores.party >= threshold)
 *     OR yes/no tags (tags: ['camping']) OR a price band (priceBand: 'budget').
 *   - window.BB_MAP_API = { count(filters), filter(filters) } for the page script. 'filters' can be one key,
 *     an array, or a comma-separated list; a hostel must match ALL of them (multi-select).
 *   - Spanish phone numbers formatted (+34 XXX XX XX XX); tel: links now carry the +.
 *   - Double-load guard.
 *
 * v3 changes:
 *   - Map credits are tucked behind the small "i" button (compact attribution) until clicked.
 *   - A pin's name label is never hidden under neighbouring pins (hovered / focused / selected pin rises). The name is not clickable and
 *     only the icon itself reacts to the mouse (v6.3).
 *   - Larger desktop popups (13px text); square (340 x 340px, shorter only on a short window), long write-ups scroll inside the popup.
 *   - Booking.com / Hostelworld buttons now sit directly under the street address.
 *   - Mobile (<= 768px): popups are replaced by bottom sheets fixed to the bottom of the screen, outside the map.
 *     Several can stay open (newest in front, earlier ones as tappable strips; x closes one, "Close all" closes
 *     every one). Together they fill the lower half of the screen, long write-ups scroll inside, and the page is
 *     scrolled so the map sits in the upper half. Esc closes the front one; scrolling the page down clears all.
 *   - Pins whose details have been opened turn sky blue with a tick (remembered for the browser session).
 *   - cfg.cssSized: when true the wrapper is sized by CSS (.sa-hostel-map-iframe) instead of inline styles.
 *
 * v4 changes (touch devices only; desktop is unchanged):
 *   - Tap the inline map and it opens full-screen: one-finger pan and pinch work normally (no more "use 2 fingers"),
 *     the page's .map-filter-bar is pinned to the top of the screen (same buttons, same handlers), a close button
 *     (top right) returns to the page exactly where it was, and the bottom sheets work as before.
 *   - Tapping a hostel pin on the inline map opens full-screen AND that hostel's sheet; tapping anywhere else just
 *     opens full-screen. While the itinerary builder's region-select mode is active the inline map behaves as before.
 *   - The native Fullscreen button is no longer added on touch devices (it clashed with the sheets).
 *   - cfg.mobileFullscreen = false switches the whole feature off for a page.
 *   - The phone's Back button closes the full-screen map instead of leaving the page.
 *   - Phones are 2D only: no tilt, no rotate, no 3D terrain, no "Switch to 2D" button, no compass.
 *
 * v4.3 changes (additive; pages that do not set the new options behave exactly as before):
 *   - cfg.coastUrl: a JSON file in the same format as regions.json whose entries have geom:'LineString'. Each is drawn as a
 *     thick, bright coastline (thin dark edge for contrast on the base map) beneath the map labels. Clicking or tapping
 *     a line opens its name, "best for" tags and short description in the usual popup (desktop) or bottom sheet (phones).
 *   - cfg.coastPage: page that "More info" links should go to. The #anchor of each line's url is kept, the page part is
 *     replaced, so a translated page can use the same untranslated coastal-regions.json.
 *   - cfg.ariaLabel: replaces the map's built-in (English) screen-reader label.
 *   - cfg.coastOnly: true = a coastline-only map: no hostel pins and no region polygons, and hostels.json / regions.json
 *     are not downloaded at all.
 *
 * Street map by default (stock OpenFreeMap Liberty: light and fast), with a "Satellite" button that swaps in Esri imagery
 * only when a visitor asks for it (their choice is remembered on this device; cfg.satellite=false removes the button).
 * No 3D terrain, so no MapTiler key. cfg.terrainRegions is ignored. Pins, popups, sheets, filters, full-screen and
 * the BB_* messages are unchanged.
 *
 * v5.7 changes (regional pages only; the national map and coast-only maps are unchanged):
 *   - Neighbouring regions: a regional page still opens showing only its own hostels. As soon as the visitor pans the map or
 *     zooms out, every other region's hostels fade in, with faint outlines and names for the other regions. Click a
 *     neighbouring outline for its "best for" popup and a link to that region's page. A neighbouring hostel's "More info"
 *     goes to that region's page (the hostel's anchor when it is a full path, else the region's url from regions.json plus #slug).
 *   - The neighbouring pins are built in the browser's idle time after the map has loaded (hostels.json was always downloaded
 *     in full), so nothing extra is fetched and the first view is identical to before.
 *   - Filters apply to every pin on the map; the counts the page uses (BB_MAP_API.count / rated / total) and the number returned by
 *     filter() still cover this region only, so the filter buttons and their messages behave as before.
 *   - Neighbouring pins are not keyboard tab stops (they would add ~200 stops); the noscript list stays region-only.
 *   - Tapping any region outline, including this page's own region, opens its "best for" popup / sheet. It used to navigate to
 *     the region's url, which for the page's own region just reloaded the page.
 *   - cfg.neighbours = false switches the whole feature off (the loader sets it from data-neighbours="off").
 *
 * v5.8 changes:
 *   - A "Show nearby regions" / "Hide nearby regions" button (under the other buttons on the left) on regional pages. It reveals
 *     or hides the neighbouring hostels and outlines, eases the map out a little when it reveals them, and gives keyboard users a
 *     way in. Once it has been used, panning no longer reveals the neighbours by itself: the visitor is in charge.
 * v5.9 changes (itinerary builder):
 *   - Desktop: panning or zooming the map while the builder was choosing regions revealed the neighbouring regions, which cleared
 *     every region outline, so there was nothing left to click. Neighbours are now never revealed while select mode is on, and the
 *     "Show nearby regions" button is hidden for the duration (it returns afterwards).
 *   - Phones / tablets: select mode now switches cooperative gestures off, so one finger moves the map. Before, the map showed
 *     "Tap the map to open it full-screen" but that tap is deliberately ignored in select mode, so it could not be moved at all.
 *     Cooperative gestures come back when select mode ends.
 *
 * v6.5 change (phones / tablets): when the full-screen map is closed it now announces that with a window event, "bb-map-fullscreen-exit"
 *   (not sent while the itinerary builder's region-select mode is on). bb-map-loader.js v2.13 listens for it and puts the poster
 *   picture back, so the page is not left with a live map that gets in the way of scrolling. Nothing else changes.
 *
 * v6.9 change (phones): while the map is full-screen or a hostel sheet is open, a pinch zooms the map only, never the
 *   page, so the sheets stay readable. Normal page zoom comes back as soon as the map and sheets are closed.
 *
 * v6.4 changes (speed; nothing else changes):
 *   - The map is now created as soon as MapLibre has loaded. It used to wait until hostels.json and regions.json had finished
 *     downloading (1.8 MB for Spain), so the base map, style and tiles started loading only after all of that. They now load alongside it.
 *   - hostels.json, regions.json (and the coastline file, if any) start downloading when this file runs, in parallel with MapLibre itself,
 *     instead of after MapLibre had arrived.
 *   - Everything that needs the hostel data (pins, region outlines, filters, the no-JavaScript list, BB_MAP_API and the BB_MAP_READY
 *     signal) still runs in one go, once BOTH the map and the data are ready, whichever comes last. If the data cannot be fetched the
 *     fallback picture is shown, exactly as before.
 *
 * v6.1 change (offline app): when the browser is offline the map now waits up to 10 seconds to load from the saved
 *   offline copy before swapping in the fallback picture (it used to swap on the first map error).
 *
 * v6.0 changes (Google Analytics 4 events; nothing visible changes):
 *   - hostel_marker_click      a hostel pin was clicked / tapped (or activated with Enter / Space)
 *   - hostel_detail_open       a hostel's details were opened: source = 'pin' or 'find_on_map'
 *   - hostel_website_click     a hostel's own website, Booking.com or Hostelworld button was clicked (link_type says which)
 *   - destination_selected     a region outline was clicked (not counted while the itinerary builder's region-select mode is on)
 *   Every event goes through track(), which does nothing if gtag is missing (ad-blockers, pages without the GA tag).
 *   The popup's wrapper now carries data-bb-hostel-id (deliberately NOT data-hostel, which the loader uses for "find on map" links).
 *
 * v5.8 (continued):
 *   - "More info" on a hostel of this region scrolls to its write-up when the hostel's anchor is a full path to this same page
 *     (it used to reload the page); if the write-up cannot be found on the page it navigates as before.
 *
 * Usage (normally done by /assets/js/bb-map-loader.js on first interaction):
 *   <div id="bb-map-wrap"></div>
 *   window.BB_MAP_CONFIG = { region:'catalonia', center:[1.605,41.845], zoom:7, countryName:'Spain',
 *     hostelsUrl:'/spain/assets/data/hostels.json', regionsUrl:'/spain/assets/data/regions.json' };
 *   then inject <script src="/assets/js/hostel-map.js">
 *
 * PWA offline fallback images (place these in /assets/):
 *   fallback_map_{region}.jpg
 *   fallback_map_{region}_mobile.jpg
 */
(function () {
  'use strict';
  if (window.__BB_MAP_LOADED) return;
  window.__BB_MAP_LOADED = true;

  const ESRI_KEY     = 'AAPTamFHVrEf9zxt8n1GPoheQBg..bZv3-QfiJifUiQeQyM3pXO47eztKbb95jfxtBtNJzl319gr4-Qv_NmXKOOXFf8ChUYYi4lQviyIz1wk3Rpa69Pb2iltlAFf1MU5_iDbiqXIeRP7sUB3raC3mivce3axukBeoiuKssKI2rvflMzNf5GK47nOPgPlwsKPoEPYZZlLUCxOBw3k9nZFYiHkv57Dm7SRYAlRm612dJDve7isWPk6eJ77s5fU1wtpNRtsaTzRbbT4lgsEsG2ElAT1_TZLPnMqZ';
  const HOSTELS_URL  = (window.BB_MAP_CONFIG && window.BB_MAP_CONFIG.hostelsUrl) || '/assets/data/hostels.json';
  const REGIONS_URL  = (window.BB_MAP_CONFIG && window.BB_MAP_CONFIG.regionsUrl) || '/assets/data/regions.json';
  const COAST_URL    = (window.BB_MAP_CONFIG && window.BB_MAP_CONFIG.coastUrl) || '';
  const COAST_ONLY   = !!(window.BB_MAP_CONFIG && window.BB_MAP_CONFIG.coastOnly);
  const BRAND_YELLOW = '#FFD700';
  const BRAND_RED    = '#bc1d23';

  const cfg     = window.BB_MAP_CONFIG || {};
  const REGION  = cfg.region  || 'national';
  const isMobile = window.innerWidth <= 768;

  // v6.0: Google Analytics 4 events. Safe when GA is absent; analytics must never break the map.
  function track(name, params) {
    try { if (typeof window.gtag === 'function') window.gtag('event', name, params || {}); } catch (e) { /* ignore */ }
  }
  function hostelParams(h, extra) {
    const p = {
      hostel_id: h.id,
      hostel_name: h.name,
      hostel_region: h.region || (Array.isArray(h.regions) ? h.regions[0] : '') || '',
      page_region: REGION
    };
    return extra ? Object.assign(p, extra) : p;
  }
  // Outbound clicks from a hostel popup / bottom sheet. One capture-phase listener for the whole page (this file
  // only ever runs once), so it sees the click even if something later stops it from bubbling.
  document.addEventListener('click', function (ev) {
    const a = ev.target && ev.target.closest ? ev.target.closest('.bb-popup a') : null;
    if (!a) return;
    const box = a.closest('.bb-popup');
    const id = box && box.getAttribute('data-bb-hostel-id');
    if (!id) return;                                   // region and coastline popups are not hostels
    let type = '';
    if (a.classList.contains('bb-btn-booking')) type = 'booking';
    else if (a.classList.contains('bb-btn-hostelworld')) type = 'hostelworld';
    else if (a.target === '_blank' && !a.classList.contains('bb-popup-btn')) type = 'website';
    if (!type) return;                                 // phone, email, WhatsApp and "More info" are not counted here
    const h3 = box.querySelector('h3');
    track('hostel_website_click', {
      hostel_id: id,
      hostel_name: h3 ? h3.textContent.trim() : '',
      link_type: type,
      link_domain: a.hostname || '',
      page_region: REGION
    });
  }, true);

  const CENTER  = cfg.center || [25.0, -29.0];
  const ZOOM    = cfg.zoom   !== undefined ? cfg.zoom : (REGION === 'national' ? (isMobile ? 4 : 5) : 11);
  // FLAT = phones (narrow screens, or a touch device whose short side is phone-sized, e.g. a phone held sideways):
  // always 2D. Desktops and tablets keep the 3D view.
  const FLAT = isMobile || (window.matchMedia('(pointer: coarse)').matches && Math.min(window.screen.width, window.screen.height) <= 768);
  const PITCH   = FLAT ? 0 : (cfg.pitch   !== undefined ? cfg.pitch   : 55);
  const BEARING = FLAT ? 0 : (cfg.bearing !== undefined ? cfg.bearing : 0);

  const wrap = document.getElementById('bb-map-wrap');
  if (!wrap) return;

  // v6.9: phones: a pinch must not zoom the page (and the sheets with it). The CSS further down does the work;
  // this is the back-up for iPhones, which do not always obey touch-action.
  const root = document.documentElement, vv = window.visualViewport;
  if (vv) {   // if the page is somehow zoomed already, let go, so the visitor can pinch back out
    const checkZoom = () => root.classList.toggle('bb-page-zoomed', vv.scale > 1.01);
    vv.addEventListener('resize', checkZoom);
    checkZoom();
  }
  function holdPinch(e) {
    if (!e.cancelable || root.classList.contains('bb-page-zoomed') || (e.type === 'touchmove' && e.touches.length < 2)) return;
    if (root.classList.contains('bb-map-locked') || root.classList.contains('bb-sheet-open')) e.preventDefault();
  }
  ['gesturestart', 'gesturechange'].forEach(n => document.addEventListener(n, holdPinch, { passive: false }));
  [wrap, document.querySelector('.map-filter-bar')].forEach(x => { if (x) x.addEventListener('touchmove', holdPinch, { passive: false }); });
  if (!cfg.cssSized) wrap.style.cssText = 'position:relative;width:100%;height:' + (cfg.height || '590px') + ';';

  wrap.innerHTML = `
    <div id="bb-map"
         style="width:100%;height:100%;background:${BRAND_YELLOW};"
         role="application"
         aria-label="${cfg.ariaLabel ? String(cfg.ariaLabel).replace(/"/g, '&quot;') : COAST_ONLY ? 'Interactive map of the coastal regions of ' + (cfg.countryName || 'Spain') + '. Click or tap a coloured coastline for details.' : 'Interactive map of backpacker hostels' + (REGION !== 'national' ? ' in this region' : ' across ' + (cfg.countryName || 'South Africa'))}"
         tabindex="0"></div>
    <div id="bb-map-zoom-hint" role="status" aria-live="polite" aria-hidden="true">
      <strong>Want to zoom the map?</strong>
      <span>Hold Ctrl and scroll</span>
      <small>Hold ⌘ on a Mac</small>
    </div>
    <button id="bb-map-toggle"
            aria-pressed="true"
            aria-label="Switch map to 2D flat view"
            style="position:absolute;top:10px;left:10px;z-index:10;
                   background:#fff;border:0;border-radius:4px;
                   padding:8.5px 12px;font-family:'Century Gothic',sans-serif;
                   font-size:11px;font-weight:bold;color:#333;cursor:pointer;
                   box-shadow:0 0 0 2px rgba(0,0,0,0.1);transition:background 0.2s;">
      Switch to 2D
    </button>
    <button id="bb-map-locate"
            aria-label="Show my location on the map"
            style="position:absolute;top:46px;left:10px;z-index:10;
                   background:#fff;border:0;border-radius:4px;
                   padding:8.5px 12px;font-family:'Century Gothic',sans-serif;
                   font-size:11px;font-weight:bold;color:#333;cursor:pointer;
                   box-shadow:0 0 0 2px rgba(0,0,0,0.1);transition:background 0.2s;">
      My Location
    </button>
    <button id="bb-map-sat" type="button"
            aria-pressed="false"
            aria-label="Switch map to satellite imagery"
            style="position:absolute;top:82px;left:10px;z-index:10;
                   background:#fff;border:0;border-radius:4px;
                   padding:8.5px 12px;font-family:'Century Gothic',sans-serif;
                   font-size:11px;font-weight:bold;color:#333;cursor:pointer;
                   box-shadow:0 0 0 2px rgba(0,0,0,0.1);transition:background 0.2s;">
      Satellite
    </button>
    <button id="bb-map-nearby" type="button"
            aria-pressed="false"
            aria-label="Show hostels from nearby regions"
            style="display:none;position:absolute;top:118px;left:10px;z-index:10;
                   background:#fff;border:0;border-radius:4px;
                   padding:8.5px 12px;font-family:'Century Gothic',sans-serif;
                   font-size:11px;font-weight:bold;color:#333;cursor:pointer;
                   box-shadow:0 0 0 2px rgba(0,0,0,0.1);transition:background 0.2s;">
      Show nearby regions
    </button>
    <button id="bb-map-close" type="button" aria-label="Close full-screen map">&times;</button>
    <div id="bb-map-offline"
         style="display:none;position:absolute;top:0;right:0;bottom:0;left:0;overflow:hidden;">
      <picture>
        <source media="(max-width:600px)" srcset="/assets/fallback_map_${REGION}_mobile.jpg">
        <img src="/assets/fallback_map_${REGION}.jpg"
             alt="Static map of ${REGION} hostels"
             style="width:100%;height:100%;object-fit:cover;display:block;"
             onerror="this.style.display='none'">
      </picture>
      <div style="position:absolute;bottom:20px;left:50%;transform:translateX(-50%);
                  background:rgba(0,0,0,0.75);color:#ffffff;
                  font-family:'Century Gothic',sans-serif;font-size:13px;text-align:center;
                  padding:10px 18px;white-space:nowrap;pointer-events:none;">
        <strong>Offline</strong> — full interactive map available when online
      </div>
    </div>
    <noscript>
      <p style="padding:1em;">
        This map requires JavaScript. Please enable JavaScript, or scroll down
        to browse the hostel listings below.
      </p>
    </noscript>`;

  if (FLAT) {
    // 2D only on phones: no "Switch to 2D" button, and "My Location" moves up into its place
    const tb = document.getElementById('bb-map-toggle');
    if (tb && tb.parentNode) tb.parentNode.removeChild(tb);
    const lb = document.getElementById('bb-map-locate');
    if (lb) {
      lb.style.top = '10px';
      lb.textContent = 'My Location';                       // no pin emoji on phones
      lb.style.border = '0';                                // no yellow outline: same white + faint edge as the +/- buttons
      lb.style.boxShadow = '0 0 0 2px rgba(0,0,0,0.1)';
      lb.style.padding = '8.5px 12px';                      // keeps the button the same height without the border
    }
    const sb = document.getElementById('bb-map-sat');
    if (sb) {
      sb.style.top = '46px';                                // sits under "My Location", styled the same
      sb.style.border = '0';
      sb.style.boxShadow = '0 0 0 2px rgba(0,0,0,0.1)';
      sb.style.padding = '8.5px 12px';
    }
  }
  if (cfg.satellite === false || COAST_ONLY) {
    const sb0 = document.getElementById('bb-map-sat');
    if (sb0 && sb0.parentNode) sb0.parentNode.removeChild(sb0);
  }

  const css = document.createElement('style');
  css.textContent = `
    .bb-marker { display:flex;align-items:center;cursor:pointer;filter:drop-shadow(0 1px 2px rgba(0,0,0,0.15)); }
    .bb-marker-icon { width:32px;height:32px;display:block;flex-shrink:0; }
    /* The name sits beside the pin without taking any room of its own (position:absolute), so the pin's clickable and hoverable
       area is the icon alone; the name shows on mouse-over of the icon and can never be clicked or block a neighbouring pin. */
    .bb-marker-label {
      position:absolute;left:100%;top:50%;transform:translateY(-50%);
      margin-left:8px;background:#fff;padding:2px 8px;border-radius:4px;
      border:1px solid ${BRAND_YELLOW};font-family:'Century Gothic',sans-serif;
      font-size:11px;font-weight:bold;color:#333;white-space:nowrap;
      box-shadow:2px 2px 5px rgba(0,0,0,0.1);
      opacity:0;pointer-events:none;transition:opacity 0.25s ease-in-out;
    }
    .bb-marker:hover .bb-marker-label,
    .bb-marker:focus-within .bb-marker-label { opacity:1; }
    .bb-region-marker {
      display:none;align-items:center;cursor:pointer;gap:8px;
      filter:drop-shadow(0 3px 4px rgba(0,0,0,0.3));
    }
    .bb-region-marker.is-visible { display:flex; }
    .bb-region-marker-dot {
      width:22px;height:22px;border-radius:50%;flex-shrink:0;
      background:${BRAND_RED};border:3px solid #fff;box-sizing:border-box;
      transition:background 0.15s,border-color 0.15s;
    }
    .bb-region-marker.is-selected .bb-region-marker-dot,
    .bb-region-marker.is-current .bb-region-marker-dot { background:${BRAND_RED}; }
    .bb-region-marker:not(.is-selected):not(.is-current) .bb-region-marker-dot { background:#666; }
    .bb-region-marker-label {
      background:#fff;padding:2px 8px;border-radius:4px;
      border:1px solid ${BRAND_YELLOW};font-family:'Century Gothic',sans-serif;
      font-size:11px;font-weight:bold;color:#333;white-space:nowrap;
      box-shadow:2px 2px 5px rgba(0,0,0,0.1);
    }
    .bb-region-marker:hover .bb-region-marker-dot,
    .bb-region-marker:focus-visible .bb-region-marker-dot { outline:3px solid ${BRAND_YELLOW};outline-offset:1px; }
    .bb-route-stage {
      width:26px;height:26px;border-radius:50%;
      background:${BRAND_RED};color:#fff;border:2px solid #fff;
      display:flex;align-items:center;justify-content:center;
      font-family:'Century Gothic',sans-serif;font-size:13px;font-weight:bold;
      cursor:pointer;box-shadow:0 2px 6px rgba(0,0,0,0.4);
    }
    .bb-route-stage:hover,
    .bb-route-stage:focus { outline:3px solid ${BRAND_YELLOW};outline-offset:1px; }
    .maplibregl-popup { opacity:0;transition:opacity 0.4s ease-in-out;pointer-events:none; }
    .maplibregl-popup.bb-fade-in { opacity:1;pointer-events:auto; }
    .bb-popup { width:320px;font-family:'Century Gothic',sans-serif;font-size:13px;color:#333;overflow-wrap:break-word;word-break:break-word;box-sizing:border-box; }
    .bb-popup h3 { margin:0 0 8px;font-size:16px;color:${BRAND_RED};border-bottom:1px solid #eee;padding-bottom:6px;line-height:1.3; }
    .bb-popup-field { margin:3px 0;line-height:1.5; }
    .bb-popup-field b { color:#555; }
    .bb-popup-field a { color:#333;text-decoration:none; }
    .bb-popup-field a:hover { text-decoration:underline; }
    .bb-popup hr { border:none;border-top:1px solid #eee;margin:6px 0; }
    .bb-popup-info { margin:4px 0;line-height:1.5;color:#444; }
    .bb-popup-more { color:${BRAND_RED};font-weight:bold;text-decoration:none; }
    .bb-popup-more:hover { text-decoration:underline; }
    .bb-popup-btns { display:flex;flex-direction:column;gap:5px;margin-top:8px; }
    .bb-popup-btn { display:block;width:100%;text-align:center;text-decoration:none;padding:8px 6px;border-radius:4px;font-family:'Century Gothic',sans-serif;font-size:13px;font-weight:bold;color:#fff;box-sizing:border-box; }
    .bb-popup-btn:hover { opacity:0.88; }
    .bb-btn-booking { background:#003580; }
    .bb-btn-hostelworld { background:#f37022; }
    .bb-region-tags { display:flex;flex-wrap:wrap;gap:5px;margin:6px 0; }
    .bb-region-tag {
      background:${BRAND_YELLOW};color:#333;font-weight:bold;font-size:10px;
      padding:3px 8px;border-radius:10px;line-height:1.3;white-space:nowrap;
    }
    #bb-map-toggle:hover, #bb-map-sat:hover, #bb-map-nearby:hover { background:#fff9d6; }
    #bb-map-nearby[aria-pressed="true"] { background:#fff9d6; }
    #bb-map-sat, #bb-map-sat:disabled { color:#333 !important;-webkit-text-fill-color:#333;opacity:1 !important; }
    #bb-map-sat:disabled { cursor:not-allowed; }
    #bb-map-sat[aria-pressed="true"] { background:#fff9d6; }
    #bb-map:focus { outline:3px solid ${BRAND_YELLOW};outline-offset:2px; }
    #bb-map-zoom-hint {
      position:absolute;top:50%;left:50%;z-index:20;
      transform:translate(-50%,-50%);
      display:flex;flex-direction:column;align-items:center;gap:6px;
      box-sizing:border-box;max-width:calc(100% - 32px);padding:15px 20px;
      border-radius:6px;background:rgba(25,25,25,0.88);color:#fff;
      font-family:'Century Gothic',sans-serif;text-align:center;
      box-shadow:0 2px 12px rgba(0,0,0,0.3);
      opacity:0;visibility:hidden;pointer-events:none;
      transition:opacity 0.2s ease,visibility 0.2s ease;
    }
    #bb-map-zoom-hint.bb-zoom-hint-visible { opacity:1;visibility:visible; }
    #bb-map-zoom-hint strong { font-size:13px;font-weight:bold; }
    #bb-map-zoom-hint span { color:${BRAND_YELLOW};font-size:16px;font-weight:bold;white-space:nowrap; }
    #bb-map-zoom-hint small { font-size:11px;color:#ddd; }
    @media (prefers-reduced-motion:reduce) { #bb-map-zoom-hint { transition:none; } }

    /* v3 — a hovered / focused / selected pin rises above its neighbours so its name is never hidden */
    .maplibregl-marker.bb-marker:hover,
    .maplibregl-marker.bb-marker:focus-within,
    .maplibregl-marker.bb-marker.bb-marker--active { z-index:1000 !important; }
    .maplibregl-popup { z-index:1100; }
    .bb-popup { max-height:var(--bb-popup-max,420px);overflow-y:auto;overscroll-behavior:contain;padding-right:4px; }
    /* Desktop popups are square (height = width, set by --bb-pop-side) and the write-up scrolls inside them. */
    .maplibregl-popup-content { box-sizing:border-box;width:var(--bb-pop-side,340px);height:var(--bb-pop-side,340px);overflow:hidden; }
    .maplibregl-popup-content .bb-popup { width:auto;height:100%;max-height:none;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:#b5b5b5 #eeeeee; }
    .maplibregl-popup-content .bb-popup::-webkit-scrollbar { width:8px; }
    .maplibregl-popup-content .bb-popup::-webkit-scrollbar-track { background:#eeeeee;border-radius:4px; }
    .maplibregl-popup-content .bb-popup::-webkit-scrollbar-thumb { background:#b5b5b5;border-radius:4px; }
    .bb-popup-btns { margin:8px 0 6px; }

    /* v3 — mobile bottom sheets (replace popups at <= 768px). Several can be open at once: the newest sits at
       the bottom and earlier ones peek out above it as 44px strips; together they fill the lower half of the screen. */
    .bb-sheet {
      position:fixed;left:0;right:0;bottom:0;z-index:10000;box-sizing:border-box;
      height:calc(50vh - var(--bb-strips,0) * 44px);height:calc(50dvh - var(--bb-strips,0) * 44px);
      display:flex;flex-direction:column;background:#fff;border-radius:16px 16px 0 0;
      box-shadow:0 -6px 22px rgba(0,0,0,0.30);font-family:'Century Gothic',sans-serif;color:#333;
      transform:translateY(110%);visibility:hidden;
      transition:transform 0.6s cubic-bezier(0.22,0.61,0.36,1),bottom 0.5s ease,height 0.5s ease,visibility 0s linear 0.6s;
    }
    .bb-sheet.is-open { transform:translateY(0);visibility:visible;transition:transform 0.6s cubic-bezier(0.22,0.61,0.36,1),bottom 0.5s ease,height 0.5s ease,visibility 0s; }
    .bb-sheet:focus { outline:none; }
    .bb-sheet-head { flex:0 0 44px;height:44px;position:relative;display:flex;align-items:center;gap:4px;padding:0 2px 0 14px;touch-action:none; }
    .bb-sheet-grip { position:absolute;top:6px;left:50%;margin-left:-22px;width:44px;height:5px;border-radius:3px;background:#ccc; }
    .bb-sheet-title {
      flex:1 1 auto;min-width:0;border:0;background:transparent;text-align:left;cursor:pointer;
      font:700 14px 'Century Gothic',sans-serif;color:#670000;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;
      padding:0;height:44px;visibility:hidden;
    }
    .bb-sheet-closeall {
      display:none;border:0;background:transparent;cursor:pointer;height:44px;padding:8px 8px 0;
      font:700 13px 'Century Gothic',sans-serif;color:#005F8A;
    }
    .bb-sheet-close {
      flex:0 0 44px;width:44px;height:44px;border:0;background:transparent;
      font-size:30px;line-height:1;color:#555;cursor:pointer;padding:0;
    }
    .bb-sheet-close:focus-visible,.bb-sheet-closeall:focus-visible,.bb-sheet-title:focus-visible { outline:3px solid ${BRAND_YELLOW};outline-offset:-3px; }
    .bb-sheet.is-front.has-others .bb-sheet-closeall { display:block; }
    .bb-sheet:not(.is-front) .bb-sheet-title { visibility:visible; }
    .bb-sheet:not(.is-front) .bb-sheet-grip { display:none; }
    .bb-sheet:not(.is-front) .bb-sheet-head { border-bottom:1px solid #eee; }
    .bb-sheet:not(.is-front) .bb-sheet-body { visibility:hidden; }
    .bb-sheet-body {
      flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;
      padding:0 18px calc(18px + env(safe-area-inset-bottom,0px));
    }
    .bb-sheet .bb-popup { width:auto;max-width:none;max-height:none;overflow:visible;font-size:15px;padding:0; }
    .bb-sheet .bb-popup h3 { font-size:20px;margin-top:0; }
    .bb-sheet .bb-popup-field { margin:6px 0; }
    .bb-sheet .bb-popup-field a { display:inline-block;padding:3px 0; }
    .bb-sheet .bb-popup-btns { gap:8px; }
    .bb-sheet .bb-popup-btn { font-size:15px;padding:13px 6px; }
    .bb-sheet .bb-popup-more { display:inline-block;padding:4px 0; }
    @media (prefers-reduced-motion:reduce) { .bb-sheet,.bb-sheet.is-open { transition:none; } }

    /* v4 — full-screen map on touch devices (the wrapper itself goes fixed; the page's filter bar is pinned above it) */
    html.bb-map-locked, html.bb-map-locked body { overflow:hidden !important; overscroll-behavior:none; }
    /* v6.9: one-finger scrolling stays, page pinch-zoom goes (the map's own pinch is not affected) */
    html:not(.bb-page-zoomed).bb-map-locked body, html:not(.bb-page-zoomed).bb-map-locked body *,
    html:not(.bb-page-zoomed).bb-sheet-open body, html:not(.bb-page-zoomed).bb-sheet-open body * { touch-action:pan-x pan-y; }
    html:not(.bb-page-zoomed) .bb-sheet .bb-sheet-head, html:not(.bb-page-zoomed) .bb-sheet .bb-sheet-head *,
    html:not(.bb-page-zoomed) .maplibregl-ctrl-group button.maplibregl-ctrl-compass,
    html:not(.bb-page-zoomed) .maplibregl-ctrl-group button.maplibregl-ctrl-compass * { touch-action:none; }
    #bb-map-wrap.bb-map--full {
      position:fixed !important;left:0 !important;right:0 !important;bottom:0 !important;
      width:auto !important;height:auto !important;max-height:none !important;min-height:0 !important;
      margin:0 !important;border-radius:0 !important;z-index:9990 !important;
    }
    html.bb-map-locked .map-filter-bar {
      position:fixed !important;top:0 !important;left:0 !important;right:0 !important;
      width:auto !important;max-width:none !important;margin:0 !important;z-index:9999 !important;
      box-sizing:border-box;border-top:env(safe-area-inset-top,0px) solid #000;
      box-shadow:0 2px 8px rgba(0,0,0,0.35);
    }
    /* the map shell is its own stacking context (isolation:isolate) and the site header is z-index 9999, so the shell
       must be lifted above the header while open; sheets (10000+) still sit above the map */
    html.bb-map-locked .sa-hostel-map-shell { z-index:9999 !important; }
    html.bb-map-locked #site-header { visibility:hidden; }
    #bb-map-close { display:none; }
    #bb-map-wrap.bb-map--full #bb-map-close {
      display:flex;align-items:center;justify-content:center;position:absolute;top:10px;right:10px;z-index:10;
      width:36px;height:36px;padding:0;background:#fff;border:0;border-radius:50%;
      font-size:0;line-height:0;color:#333;cursor:pointer;box-shadow:0 0 0 2px rgba(0,0,0,0.1);
    }
    /* the x is drawn as two bars (not a text glyph), so it is centred exactly whatever the font does */
    #bb-map-wrap.bb-map--full #bb-map-close::before,
    #bb-map-wrap.bb-map--full #bb-map-close::after {
      content:"";position:absolute;left:50%;top:50%;width:16px;height:2px;margin:-1px 0 0 -8px;
      background:#333;border-radius:1px;
    }
    #bb-map-wrap.bb-map--full #bb-map-close::before { transform:rotate(45deg); }
    #bb-map-wrap.bb-map--full #bb-map-close::after  { transform:rotate(-45deg); }
    #bb-map-close:focus-visible { outline:3px solid #ffd400;outline-offset:2px; }
    #bb-map-wrap.bb-map--full .maplibregl-ctrl-top-right { top:44px; }

    /* v5.7 — pins from neighbouring regions: present from the start but invisible and untouchable until revealed */
    .maplibregl-marker.bb-marker { z-index:1; }
    .maplibregl-marker.bb-marker.bb-marker--nb { z-index:0;opacity:0;visibility:hidden;pointer-events:none;transition:opacity 0.45s ease,visibility 0s linear 0.45s; }
    .maplibregl-marker.bb-marker.bb-marker--nb.bb-nb-on { opacity:1;visibility:visible;pointer-events:auto;transition:opacity 0.45s ease,visibility 0s; }
    @media (prefers-reduced-motion:reduce) { .maplibregl-marker.bb-marker.bb-marker--nb,.maplibregl-marker.bb-marker.bb-marker--nb.bb-nb-on { transition:none; } }

    /* v3 — pins whose details have been opened turn sky blue and show a small tick */
    .bb-marker--viewed::after {
      content:"";position:absolute;left:20px;top:-4px;width:11px;height:11px;border-radius:50%;
      background:#2FA4E7 url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 10 10'%3E%3Cpath d='M2 5.2l2 2 4-4.4' fill='none' stroke='white' stroke-width='1.7' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") center/9px no-repeat;
      border:2px solid #fff;pointer-events:none;
    }
  `;
  document.head.appendChild(css);

  // v6.4: start the data downloads now, in parallel with MapLibre, instead of after MapLibre has loaded.
  const dataPromise = Promise.all([
    // v4.3: a coastline-only map needs neither the hostels nor the regions
    COAST_ONLY ? Promise.resolve({ features: [] }) : fetch(HOSTELS_URL).then(r => r.json()),
    // A missing regions file is fine for a single-region page (no polygons are needed): fall back to {}
    COAST_ONLY ? Promise.resolve({}) : fetch(REGIONS_URL).then(r => (r.ok ? r.json() : {})).catch(() => ({})),
    // v4.3: optional coastline lines (a missing file just means no lines)
    COAST_URL ? fetch(COAST_URL).then(r => (r.ok ? r.json() : {})).catch(() => ({})) : Promise.resolve({})
  ]);
  dataPromise.catch(() => {});   // the failure is handled in initMap(); this only stops a second "uncaught" message in the console

  const cssLink = document.createElement('link');
  cssLink.rel   = 'stylesheet';
  cssLink.href  = cfg.maplibreCss || 'https://unpkg.com/maplibre-gl@4.1.3/dist/maplibre-gl.css';
  document.head.appendChild(cssLink);

  const mlScript   = document.createElement('script');
  mlScript.src     = cfg.maplibreJs  || 'https://unpkg.com/maplibre-gl@4.1.3/dist/maplibre-gl.js';
  mlScript.onload  = initMap;
  mlScript.onerror = () => showOffline('MapLibre script failed to load');
  document.head.appendChild(mlScript);

  function showOffline(reason) {
    console.warn('BB map: showing fallback image. Reason:', reason && reason.message ? reason.message : reason || 'unknown');
    const m = document.getElementById('bb-map');
    const o = document.getElementById('bb-map-offline');
    if (m) m.style.display = 'none';
    if (o) o.style.display = 'flex';
  }

  function fmtPhone(p) {
    if (!p) return '';
    const d = p.replace(/\D/g,'');
    if (d.startsWith('27')  && d.length===11) return `+${d.slice(0,2)} ${d.slice(2,4)} ${d.slice(4,7)} ${d.slice(7)}`;
    if (d.startsWith('268') && d.length===11) return `+${d.slice(0,3)} ${d.slice(3,7)} ${d.slice(7)}`;
    if (d.startsWith('266') && d.length===11) return `+${d.slice(0,3)} ${d.slice(3,7)} ${d.slice(7)}`;
    if (d.startsWith('34')  && d.length===11) return `+${d.slice(0,2)} ${d.slice(2,5)} ${d.slice(5,7)} ${d.slice(7,9)} ${d.slice(9)}`;
    return p;
  }

  // tel: href — keeps the leading + on international numbers so they dial correctly from abroad
  function telDigits(p) {
    const d = (p || '').replace(/\D/g, '');
    return ((p || '').trim().startsWith('+') || d.length >= 11) ? '+' + d : d;
  }

  function buildPopup(h, nbHref) {
    // Work map (work.json sets kind:'work'): name, description and tap-to-dial contacts only
    if (h.kind === 'work') {
      const row = (label, html) => `<div class="bb-popup-field"><b>${label}:</b> ${html}</div>`;
      return `<div class="bb-popup" role="region" aria-label="${h.name} work information" data-bb-hostel-id="${h.id}">
        <h3>${h.name}</h3>
        <div class="bb-popup-info">${h.info || ''}</div><hr>
        ${h.phone ? row('Phone', `<a href="tel:${telDigits(h.phone)}">${h.phone}</a>`) : ''}
        ${h.email ? row('Email', `<a href="mailto:${h.email}">${h.email}</a>`) : ''}
        ${h.website ? row('Website', `<a href="https://${h.website}" target="_blank" rel="noopener noreferrer">${h.website}</a>`) : ''}
      </div>`;
    }
    const wa  = h.whatsapp  ? `<div class="bb-popup-field"><b>WhatsApp:</b> <a href="https://wa.me/${h.whatsapp.replace(/\D/g,'')}">${fmtPhone(h.whatsapp)}</a></div>` : '';
    const em  = h.email     ? `<div class="bb-popup-field"><b>Email:</b> <a href="mailto:${h.email}">${h.email}</a></div>` : '';
    const web = h.website   ? `<div class="bb-popup-field"><b>Website:</b> <a href="https://${h.website}" target="_blank" rel="noopener noreferrer">${h.website}</a></div>` : '';
    const gr  = h.googleRating  ? `<div class="bb-popup-field"><b>Google Rating:</b> ${h.googleRating}</div>` : '';
    const br  = h.bookingRating ? `<div class="bb-popup-field"><b>Booking.com Rating:</b> ${h.bookingRating}</div>` : '';
    const hwr = h.hwRating      ? `<div class="bb-popup-field"><b>Hostelworld Rating:</b> ${h.hwRating}</div>` : '';
    const ratings = (gr||br||hwr) ? `<hr>${gr}${br}${hwr}` : '';
    const anchor  = h.anchor || '';
    const pageSlug = anchor.includes('#') ? '#'+anchor.split('#')[1] : anchor;
    // On national map the anchor is a full path eg /backpacking-south-africa/cape-town#slug
    // so we navigate to it. On regional pages the target is on the same page so we smooth-scroll.
    // v5.8: a full path that points at the page we are already on scrolls to the write-up instead of reloading the page
    const isExternalAnchor = anchor.includes('/') && anchor.includes('#') && !isThisPage(anchor.split('#')[0]);
    const moreClick = isExternalAnchor
      ? `onclick="window.top.location.href='${anchor}';event.preventDefault();"`
      : (pageSlug ? `onclick="event.preventDefault();var t=document.querySelector('${pageSlug}');if(t){t.scrollIntoView({behavior:'smooth'});}else{window.top.location.href='${anchor}';}"` : '');
    // v5.7: a hostel from a neighbouring region (nbHref given) always goes to that region's page; it never scrolls this one
    const more = (nbHref !== undefined)
      ? (nbHref ? ` <a href="${nbHref}" class="bb-popup-more" onclick="window.top.location.href='${nbHref}';event.preventDefault();" aria-label="More info about ${h.name}">More info ›</a>` : '')
      : (anchor ? ` <a href="${anchor}" class="bb-popup-more" ${moreClick} aria-label="More info about ${h.name}">More info ›</a>` : '');
    const btns = (h.booking||h.hostelworld) ? `
      <div class="bb-popup-btns">
        ${h.booking     ? `<a href="${h.booking}"     target="_blank" rel="noopener sponsored" class="bb-popup-btn bb-btn-booking">Book on Booking.com</a>` : ''}
        ${h.hostelworld ? `<a href="${h.hostelworld}" target="_blank" rel="noopener sponsored" class="bb-popup-btn bb-btn-hostelworld">Book on Hostelworld</a>` : ''}
      </div>` : '';
    return `
      <div class="bb-popup" role="region" aria-label="${h.name} hostel information" data-bb-hostel-id="${h.id}">
        <h3>${h.name}</h3>
        <div class="bb-popup-field"><b>Address:</b> ${h.address||''}</div>
        ${btns}
        <div class="bb-popup-field"><b>Phone:</b> <a href="tel:${telDigits(h.phone)}">${fmtPhone(h.phone)}</a></div>
        ${wa}${em}${web}${ratings}<hr>
        <div class="bb-popup-info">${h.info||''}${more}</div>
      </div>`;
  }

  // v5.7: true when a url points at the page the visitor is already on
  function isThisPage(url) {
    try {
      const norm = p => p.replace(/\/index\.html$/, '/').replace(/\.html$/, '').replace(/\/+$/, '');
      return norm(new URL(url, window.location.href).pathname) === norm(window.location.pathname);
    } catch (e) { return false; }
  }

  function buildRegionPopup(r) {
    const tags = (r.bestFor || []).map(t => `<span class="bb-region-tag">${t}</span>`).join('');
    const tagsHTML = tags
      ? `<div class="bb-region-tags">${tags}</div>`
      : `<p class="bb-popup-info">No "best for" info yet for this region.</p>`;
    const more = (r.url && !isThisPage(r.url))
      ? `<p style="margin:12px 0 4px"><a href="${r.url}" class="bb-popup-more" onclick="window.top.location.href='${r.url}';event.preventDefault();" aria-label="More info about ${r.name}">More info ›</a></p>`
      : '';
    return `
      <div class="bb-popup" role="region" aria-label="${r.name} region information">
        <h3>${r.name}</h3>
        <div class="bb-popup-field"><b>Best for:</b></div>
        ${tagsHTML}
        <hr>
        <div class="bb-popup-info">${r.info || ''}${more}</div>
      </div>`;
  }

  // Coastline popup / sheet: same look as the region popup, with a bar in the line's own colour and no
  // "best for" block when a coast has no tags (instead of the "no info yet" line)
  function buildCoastPopup(r) {
    const tags = (r.bestFor || []).map(t => `<span class="bb-region-tag">${t}</span>`).join('');
    const best = tags ? `<div class="bb-popup-field"><b>Best for:</b></div><div class="bb-region-tags">${tags}</div><hr>` : '';
    const bar  = `<div aria-hidden="true" style="height:5px;border-radius:3px;background:${r.lineColor || r.color || BRAND_RED};margin:0 0 8px;"></div>`;
    const href = (r.url && cfg.coastPage) ? cfg.coastPage + (r.url.indexOf('#') !== -1 ? r.url.slice(r.url.indexOf('#')) : '') : r.url;
    const more = href
      ? ` <a href="${href}" class="bb-popup-more" onclick="window.top.location.href='${href}';event.preventDefault();" aria-label="More info about ${r.name}">More info ›</a>`
      : '';
    return `
      <div class="bb-popup" role="region" aria-label="${r.name} coast information">
        <h3>${r.name}</h3>${bar}${best}
        <div class="bb-popup-info">${r.info || ''}${more}</div>
      </div>`;
  }

  function initMap() {
    // v6.4: the map is created straight away. The hostel data (already downloading since the top of this file) is only needed once
    // the map has loaded, so the base map no longer waits for hostels.json. See the Promise.all further down.
    try {

      // OpenFreeMap liberty style provides the base map: vector roads and labels that stay correctly
      // oriented regardless of map bearing. Used as it comes, with no satellite imagery on top.
      // TOUCH SCROLL-TRAP FIX (phones/tablets)
      // With cooperativeGestures on, ONE finger scrolls the page as normal and
      // only TWO fingers move/zoom the map; a short hint appears if someone
      // tries to drag with one finger. Desktop mouse behaviour is unchanged.
      const isTouchDevice = isMobile || window.matchMedia('(pointer: coarse)').matches;
      // v4: on touch devices a tap on the inline map opens it full-screen (set cfg.mobileFullscreen = false to opt out)
      const canFullscreen = isTouchDevice && cfg.mobileFullscreen !== false && window.self === window.top;

      const mapOptions = {
        container: 'bb-map',
        style: 'https://tiles.openfreemap.org/styles/liberty',
        center: CENTER, zoom: ZOOM, pitch: PITCH, bearing: BEARING,
        cooperativeGestures: isTouchDevice,
        maxPitch: FLAT ? 0 : 60,         // phones: never tilted
        dragRotate: !FLAT,               // phones: never rotated
        touchPitch: !FLAT,
        attributionControl: false,   // added below as a compact control: hidden behind the "i" button until clicked
        locale: {
          'CooperativeGesturesHandler.MobileHelpText': canFullscreen ? 'Tap the map to open it full-screen' : 'Use 2 fingers to move the map, pinch to zoom'
        }
      };

      // Old GPUs/drivers often refuse a WebGL context that asks for
      // antialiasing. Try with it first (best quality), then without it,
      // before giving up and showing the static fallback image.
      let map;
      try {
        map = new maplibregl.Map(Object.assign({}, mapOptions, { antialias: true }));
      } catch (errAA) {
        console.warn('BB map: WebGL with antialias failed, retrying without it.', errAA);
        const mapEl = document.getElementById('bb-map');
        if (mapEl) mapEl.innerHTML = '';
        try {
          map = new maplibregl.Map(Object.assign({}, mapOptions, { antialias: false }));
        } catch (errNoAA) {
          showOffline(errNoAA);
          return;
        }
      }

      if (FLAT) {                         // phones: pinch zooms but never twists the map; keyboard cannot rotate either
        map.touchZoomRotate.disableRotation();
        map.keyboard.disableRotation();
      }

      // TRACKPAD SCROLL-TRAP FIX
      // Without this, ANY wheel event over the map — including a Mac
      // trackpad's plain two-finger scroll — gets captured by MapLibre's
      // scroll-zoom handler and page-scroll never happens (the classic
      // "stuck on the map" bug). We don't want to lose real mouse-wheel
      // zoom (it's the fastest way to fly around), so instead of disabling
      // scroll-zoom outright, we intercept each wheel event in the capture
      // phase — before it ever reaches MapLibre's own listener on the
      // canvas — and only let genuine mouse-wheel-shaped events through.
      //
      // Heuristic (not perfect, but covers the real-world cases):
      //   - Firefox reports physical wheels as deltaMode 1 (line-based).
      //   - A real wheel spin is a small number of big, fixed-size notches
      //     (deltaY in large integer steps) with no sideways drift.
      //   - A trackpad scroll is a stream of small, smooth, often
      //     fractional deltaY values, usually with some deltaX drift from
      //     finger movement.
      // Anything ambiguous is treated as trackpad — i.e. it defaults to
      // "let the page scroll" rather than risk trapping the user. This
      // does mean a Magic Mouse or a Windows precision trackpad will also
      // scroll the page rather than zoom the map; the on-screen +/−
      // buttons and Cmd/Ctrl+scroll (still zooms in both cases) remain
      // available either way.
      const zoomHint = document.getElementById('bb-map-zoom-hint');
      let zoomHintTimer = null;
      function showZoomHint() {
        if (!zoomHint) return;
        zoomHint.classList.add('bb-zoom-hint-visible');
        zoomHint.setAttribute('aria-hidden', 'false');
        clearTimeout(zoomHintTimer);
        zoomHintTimer = setTimeout(() => {
          zoomHint.classList.remove('bb-zoom-hint-visible');
          zoomHint.setAttribute('aria-hidden', 'true');
        }, 2800);
      }
      function hideZoomHint() {
        if (!zoomHint) return;
        clearTimeout(zoomHintTimer);
        zoomHint.classList.remove('bb-zoom-hint-visible');
        zoomHint.setAttribute('aria-hidden', 'true');
      }

      wrap.addEventListener('wheel', function (e) {
        // Ctrl/Command + scroll is the deliberate gesture for trackpad zoom.
        if (e.ctrlKey || e.metaKey) {
          hideZoomHint();
          return;
        }

        const isRealWheelNotch =
          e.deltaMode === 1 ||
          (e.deltaX === 0 && Number.isInteger(e.deltaY) && Math.abs(e.deltaY) >= 40);

        if (!isRealWheelNotch) {
          // Smooth trackpad scrolling moves the page; explain how to zoom the map.
          showZoomHint();
          e.stopPropagation();
        }
      }, { capture: true, passive: true });

      // Only fall back if the map never managed to load AND the browser is
      // genuinely offline. A single failed tile (status 0) on a slow or flaky
      // connection must not replace a working map with the fallback image.
      // Faster mouse-wheel and Ctrl + scroll zoom
      map.scrollZoom.setWheelZoomRate(1 / 120);
      map.scrollZoom.setZoomRate(1 / 40);
      window.BB_MAP = map; // shared with the Itineraries and Working holidays modes
      let mapHasLoaded = false;
      map.on('load', () => { mapHasLoaded = true; });
      // v6.1: the downloaded offline app can draw this map with no signal, so one early error (for example a tile
      // that was not saved) must not swap the map for the picture. When the browser is offline, give the map time
      // to finish loading from the saved copy, and only show the picture if it has still not loaded after that.
      let offlineTimer = null;
      map.on('error', e => {
        if (!mapHasLoaded && !navigator.onLine) {
          // navigator.onLine is sometimes wrong (VPNs, virtual network adapters, odd laptops report "offline" while connected),
          // so confirm with a real request before giving up. The address is new each time, so the offline cache cannot answer it.
          fetch('/manifest.json?ping=' + Date.now(), { cache: 'no-store' })
            .then(() => { /* we are online after all: carry on */ }, () => {
              if (mapHasLoaded || offlineTimer) return;
              offlineTimer = setTimeout(() => { if (!mapHasLoaded) showOffline('browser offline'); }, 10000);
            });
        }
        else console.warn('BB map: non-fatal map error', e && e.error);
      });

      map.addControl(new maplibregl.NavigationControl({ visualizePitch: !FLAT, showCompass: !FLAT }), 'top-right');
      // (touch devices get the full-screen mode below instead: the native button clashed with the bottom sheets)
      if (!canFullscreen) map.addControl(new maplibregl.FullscreenControl(), 'top-right');
      map.addControl(new maplibregl.ScaleControl({ unit: 'metric' }), 'bottom-left');

      // Attribution (OpenFreeMap / OpenStreetMap credits) stays available but out of the way:
      // only the small "i" button shows until the visitor clicks it. MapLibre opens a compact control
      // by itself the first time its style loads, so that first automatic opening is undone here;
      // after the visitor has clicked the button once, it behaves normally.
      map.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-right');
      (function collapseAttribution() {
        const ac = document.querySelector('#bb-map .maplibregl-ctrl-attrib');
        if (!ac) return;
        let userToggled = false;
        const btn = ac.querySelector('.maplibregl-ctrl-attrib-button');
        if (btn) btn.addEventListener('click', () => { userToggled = true; }, true);
        const collapse = () => {
          if (userToggled) return;
          if (ac.hasAttribute('open')) ac.removeAttribute('open');
          // only touch the class when it is actually set: rewriting an unchanged attribute would
          // queue another mutation and make the observer loop forever
          if (ac.classList.contains('maplibregl-compact-show')) ac.classList.remove('maplibregl-compact-show');
        };
        collapse();
        if (window.MutationObserver) {
          new window.MutationObserver(collapse).observe(ac, { attributes: true, attributeFilter: ['open', 'class'] });
        }
      })();

      document.getElementById('bb-map').addEventListener('keydown', e => {
        const P = 80;
        if (e.key==='ArrowLeft')  map.panBy([-P,0]);
        if (e.key==='ArrowRight') map.panBy([P,0]);
        if (e.key==='ArrowUp')    map.panBy([0,-P]);
        if (e.key==='ArrowDown')  map.panBy([0,P]);
        if (e.key==='+'||e.key==='=') map.zoomIn();
        if (e.key==='-') map.zoomOut();
      });

      let is3D = true;
      const toggleBtn = document.getElementById('bb-map-toggle');   // not present on phones (2D only)
      if (toggleBtn) toggleBtn.addEventListener('click', function() {
        is3D = !is3D;
        if (is3D) {
          map.easeTo({ pitch:PITCH, bearing:BEARING, duration:800 });
          this.textContent = 'Switch to 2D';
          this.setAttribute('aria-pressed','true');
          this.setAttribute('aria-label','Switch map to 2D flat view');
        } else {
          map.easeTo({ pitch:0, bearing:0, duration:800 });
          this.textContent = 'Switch to 3D';
          this.setAttribute('aria-pressed','false');
          this.setAttribute('aria-label','Switch map to 3D view');
        }
      });

      // ── GEOLOCATION ───────────────────────────────────────────────────────
      // Pulsing blue dot CSS — injected once into the iframe document
      (function() {
        const style = document.createElement('style');
        style.textContent = `
          .bb-locate-dot {
            width: 18px; height: 18px;
            border-radius: 50%;
            background: #2979ff;
            border: 2px solid #ffffff;
            box-shadow: 0 0 0 rgba(41,121,255,0.5);
            animation: bb-locate-pulse 2s ease-out infinite;
          }
          @keyframes bb-locate-pulse {
            0%   { box-shadow: 0 0 0 0 rgba(41,121,255,0.5); }
            70%  { box-shadow: 0 0 0 12px rgba(41,121,255,0); }
            100% { box-shadow: 0 0 0 0 rgba(41,121,255,0); }
          }
        `;
        document.head.appendChild(style);
      }());

      let locateMarker = null;
      const LOC_IDLE = 'My Location';
      const LOC_BUSY = 'Locating\u2026';
      document.getElementById('bb-map-locate').addEventListener('click', function() {
        if (!navigator.geolocation) {
          alert('Geolocation is not supported by your browser.');
          return;
        }
        const btn = this;
        btn.textContent = LOC_BUSY;
        btn.disabled = true;

        navigator.geolocation.getCurrentPosition(
          (pos) => {
            const lng = pos.coords.longitude;
            const lat = pos.coords.latitude;

            // Remove previous dot if any
            if (locateMarker) { locateMarker.remove(); locateMarker = null; }

            // Create pulsing dot element
            const dot = document.createElement('div');
            dot.className = 'bb-locate-dot';
            dot.setAttribute('aria-label', 'Your location');

            locateMarker = new maplibregl.Marker({ element: dot, anchor: 'center' })
              .setLngLat([lng, lat])
              .addTo(map);

            // Only fly to location if user is inside the configured area
            // (cfg.locateBounds = [west, south, east, north]; default = southern Africa)
            const lb = cfg.locateBounds || [15, -35, 34, -17];
            const inSA = lng >= lb[0] && lng <= lb[2] && lat >= lb[1] && lat <= lb[3];
            if (inSA) {
              map.flyTo({ center: [lng, lat], zoom: Math.max(map.getZoom(), 10), duration: 1200 });
            }

            btn.textContent = LOC_IDLE;
            btn.disabled = false;
          },
          (err) => {
            btn.textContent = LOC_IDLE;
            btn.disabled = false;
            if (err.code !== err.PERMISSION_DENIED) {
              alert('Could not get your location. Please check your device settings.');
            }
          },
          { timeout: 10000, maximumAge: 60000 }
        );
      });

      // v6.4: everything below needs the hostel data AND the loaded map; it runs as soon as both are ready, whichever comes last.
      // (A failed data download still ends in the fallback picture, as before.)
      Promise.all([dataPromise, new Promise(resolve => map.once('load', resolve))]).then(([[hostelGeoJSON, regions, coast]]) => {

        const inRegion = f => f.properties.region === REGION || (Array.isArray(f.properties.regions) && f.properties.regions.indexOf(REGION) !== -1);
        const features = REGION === 'national' ? hostelGeoJSON.features : hostelGeoJSON.features.filter(inRegion);
        // v5.7: the other regions' hostels (regional pages only; cfg.neighbours = false turns this off)
        const SHOW_NEIGHBOURS = cfg.neighbours !== false && !COAST_ONLY && REGION !== 'national';
        const nbFeatures = SHOW_NEIGHBOURS ? hostelGeoJSON.features.filter(f => !inRegion(f)) : [];

        const noscriptEl = wrap.querySelector('noscript');
        if (noscriptEl) {
          noscriptEl.innerHTML = `<ul aria-label="Hostel list">${
            features.map(f => `<li><a href="${f.properties.anchor||'#'}">${f.properties.name}</a>${f.properties.address?' — '+f.properties.address:''}</li>`).join('')
          }</ul>`;
        }

        map.resize();

        // ── SATELLITE ON REQUEST ───────────────────────────────────────────────
        // The street map is the default: it is light and fast. The Satellite button swaps in Esri imagery only
        // when a visitor asks for it, so the photo tiles (and the Esri allowance) are used only by those who want
        // them. Only the base style's own layers are touched, never the hostel overlays added later.
        const satBtn = document.getElementById('bb-map-sat');
        if (satBtn) {
          const baseLayers = map.getStyle().layers.map(l => ({ id: l.id, type: l.type }));
          const changed = [];                       // [layerId, property, original value] so the street map can be restored
          const SAT_KEY = 'bb_map_sat';
          // Match "My Location" exactly: copy its text colour and type settings, whatever the page's own CSS does to buttons
          const locBtn = document.getElementById('bb-map-locate');
          if (locBtn) {
            const cs = getComputedStyle(locBtn);
            [['color', cs.color], ['font-family', cs.fontFamily], ['font-size', cs.fontSize], ['font-weight', cs.fontWeight]]
              .forEach(([prop, val]) => satBtn.style.setProperty(prop, val, 'important'));
            satBtn.style.setProperty('-webkit-text-fill-color', cs.color, 'important');
            satBtn.style.setProperty('opacity', '1', 'important');
          }
          let satOn = false;
          const dim = (id, prop) => { changed.push([id, prop, map.getPaintProperty(id, prop)]); map.setPaintProperty(id, prop, 0); };

          let satFails = 0, satGood = false;
          function setSatellite(on, failed) {
            if (on === satOn) return;
            satOn = on;
            if (on) { satFails = 0; satGood = false; }
            if (on) {
              if (!map.getSource('esri-satellite')) {
                map.addSource('esri-satellite', {
                  type: 'raster',
                  tiles: [`https://ibasemaps-api.arcgis.com/arcgis/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}?token=${ESRI_KEY}`],
                  tileSize: 256,
                  attribution: 'Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community',
                  maxzoom: 19
                });
              }
              const firstLineOrSymbol = baseLayers.find(l => l.type === 'line' || l.type === 'symbol');
              if (!map.getLayer('esri-satellite-layer')) {
                map.addLayer({ id: 'esri-satellite-layer', type: 'raster', source: 'esri-satellite' },
                  firstLineOrSymbol ? firstLineOrSymbol.id : undefined);
              }
              // Liberty's fills and background would hide the photos: make them see-through, and hide dotted boundaries
              baseLayers.forEach(l => {
                try {
                  if (l.type === 'fill') dim(l.id, 'fill-opacity');
                  else if (l.type === 'background') dim(l.id, 'background-opacity');
                  else if (l.type === 'line' && map.getPaintProperty(l.id, 'line-dasharray')) dim(l.id, 'line-opacity');
                } catch (e) { /* layer without that property: skip */ }
              });
            } else {
              if (map.getLayer('esri-satellite-layer')) map.removeLayer('esri-satellite-layer');
              if (map.getSource('esri-satellite')) map.removeSource('esri-satellite');
              while (changed.length) {
                const c = changed.pop();
                try { map.setPaintProperty(c[0], c[1], c[2]); } catch (e) { /* ignore */ }
              }
            }
            satBtn.textContent = on ? 'Street map' : (failed ? 'Satellite unavailable' : 'Satellite');
            if (failed) setTimeout(() => { if (!satOn) satBtn.textContent = 'Satellite'; }, 4000);
            satBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
            satBtn.setAttribute('aria-label', on ? 'Switch map back to the street map' : 'Switch map to satellite imagery');
            try { localStorage.setItem(SAT_KEY, on ? '1' : '0'); } catch (e) { /* storage unavailable */ }
          }
          // If the photos will not load (no connection, or the imagery service refuses the request), go back to the
          // street map instead of leaving a blank map: three failed tiles before any success counts as "not working"
          map.on('data', e => { if (satOn && e.sourceId === 'esri-satellite' && e.tile) satGood = true; });
          map.on('error', e => {
            if (!satOn || satGood || !e || e.sourceId !== 'esri-satellite') return;
            if (++satFails >= 3) { console.warn('BB map: satellite imagery did not load; back to the street map.', e.error && e.error.message); setSatellite(false, true); }
          });

          satBtn.addEventListener('click', () => setSatellite(!satOn));
          window.BB_SET_SATELLITE = setSatellite;
          try { if (localStorage.getItem(SAT_KEY) === '1') setSatellite(true); } catch (e) { /* ignore */ }
        }

        // Tell the parent page this map is fully initialised — without
        // this, the parent's itinerary builder waits forever for a
        // ready signal that never arrives, and as a result never sends
        // BB_SELECT_MODE at all. That left selectModeActive permanently
        // false here, so every region click fell through to the
        // popup-only branch below instead of toggling the region into
        // the trip — popups appeared, but nothing was ever added.
        window.top.postMessage({ type: 'BB_MAP_READY' }, '*');
        const mapIsReady = true;
        window.addEventListener('message', (e) => {
          // The parent may ask "are you ready?" rather than rely on the
          // one-off broadcast above — covers the case where this map
          // finished loading before the parent's own listener for
          // BB_MAP_READY even existed yet (e.g. the map auto-loads on
          // page load, typically before anyone opens the itinerary
          // builder and that script first runs).
          if (e.data && e.data.type === 'BB_MAP_READY_CHECK' && mapIsReady) {
            window.top.postMessage({ type: 'BB_MAP_READY' }, '*');
          }
        });

        // ── REGION OVERLAYS ──────────────────────────────────────────────────
        // drawnRegions tracks which region polygons currently exist as map
        // layers, so BB_SELECT_MODE can add the ones missing on a single-
        // region page without re-creating any that already exist.
        const drawnRegions = new Set();

        // Region name labels need a font the basemap's glyph server actually hosts. The old hard-coded
        // 'Open Sans Bold' does not exist on OpenFreeMap (404s, so no labels), so take the font from the
        // basemap style's own labels instead: a bold one if there is one, else any, else 'Noto Sans Bold'.
        let regionLabelFont = null;
        function getRegionLabelFont() {
          if (regionLabelFont) return regionLabelFont;
          const OPS = ['literal', 'case', 'match', 'step', 'interpolate', 'get', 'coalesce'];
          const asFontList = (v) => {
            if (Array.isArray(v) && v.length === 2 && v[0] === 'literal' && Array.isArray(v[1])) v = v[1];
            return (Array.isArray(v) && v.length && v.every(x => typeof x === 'string' && OPS.indexOf(x) === -1)) ? v : null;
          };
          try {
            const lists = map.getStyle().layers
              .filter(l => l.type === 'symbol' && l.layout && l.layout['text-font'])
              .map(l => asFontList(l.layout['text-font']))
              .filter(Boolean);
            regionLabelFont = lists.find(f => /bold/i.test(f.join(' '))) || lists[0] || null;
          } catch (e) { /* fall through */ }
          if (!regionLabelFont) regionLabelFont = ['Noto Sans Bold'];
          return regionLabelFont;
        }

        function drawRegionPolygon(key, withLabel) {
          if (drawnRegions.has(key)) return;
          const r = regions[key];
          if (!r || !r.polygon || r.polygon.length < 2) return;

          const isLine      = r.geom === 'LineString';
          const fillColor   = r.color       || BRAND_RED;
          const lineColor   = r.lineColor   || fillColor;
          const fillOpacity = r.fillOpacity !== undefined ? r.fillOpacity : 0.25;

          if (isLine) {
            map.addSource(`region-${key}`, {
              type:'geojson',
              data:{ type:'Feature', geometry:{ type:'LineString', coordinates:r.polygon }, properties:{ name:r.name, url:r.url, key } }
            });
            map.addLayer({ id:`region-line-${key}`, type:'line', source:`region-${key}`,
              paint:{ 'line-color':lineColor, 'line-width':4, 'line-opacity':0.85 } });
            map.addLayer({ id:`region-hit-${key}`, type:'line', source:`region-${key}`,
              paint:{ 'line-color':lineColor, 'line-width':20, 'line-opacity':0 } });
          } else {
            const ring = [...r.polygon];
            if (ring[0][0]!==ring[ring.length-1][0] || ring[0][1]!==ring[ring.length-1][1]) ring.push(ring[0]);
            map.addSource(`region-${key}`, {
              type:'geojson',
              data:{ type:'Feature', geometry:{ type:'Polygon', coordinates:[ring] }, properties:{ name:r.name, url:r.url, key } }
            });
            map.addLayer({ id:`region-fill-${key}`, type:'fill', source:`region-${key}`,
              paint:{ 'fill-color':fillColor, 'fill-opacity':fillOpacity } });
            map.addLayer({ id:`region-line-${key}`, type:'line', source:`region-${key}`,
              paint:{ 'line-color':lineColor, 'line-width':2, 'line-opacity':0.8 } });
          }

          if (withLabel && !isLine) {
            const pts = r.polygon;
            const cx  = pts.reduce((s,p)=>s+p[0],0)/pts.length;
            const cy  = pts.reduce((s,p)=>s+p[1],0)/pts.length;
            map.addSource(`rlbl-${key}`, {
              type:'geojson',
              data:{ type:'Feature', geometry:{ type:'Point', coordinates:[cx,cy] }, properties:{ name:r.name } }
            });
            map.addLayer({
              id:`region-label-${key}`, type:'symbol', source:`rlbl-${key}`,
              layout:{ 'text-field':r.name, 'text-font':getRegionLabelFont(), 'text-size':12, 'text-anchor':'center', 'text-max-width':8 },
              paint:{ 'text-color':'#fff', 'text-halo-color':'rgba(0,0,0,0.65)', 'text-halo-width':2 }
            });
          }

          const hitLayer = isLine ? `region-hit-${key}` : `region-fill-${key}`;
          map.on('mouseenter', hitLayer, () => { map.getCanvas().style.cursor='pointer'; });
          map.on('mouseleave', hitLayer, () => { map.getCanvas().style.cursor=''; });

          // Single click router per region — behaviour (popup vs. toggle
          // selection vs. navigate) is decided at click-time by checking
          // selectModeActive, so we never have to add/remove listeners
          // when entering/exiting select mode. Hostel pins are DOM
          // markers (maplibregl.Marker) that call stopPropagation() on
          // click, so a pin sitting inside this region's fill area
          // already never lets this canvas click handler fire at all —
          // no extra guard needed here.
          map.on('click', hitLayer, (e) => {
            e.clickHandled = true;
            if (selectModeActive) {
              toggleRegionSelection(key, e.lngLat);
            } else {
              // v5.7: every region outline opens the popup / sheet (this page's own region and neighbouring regions
              // too); a regional page used to navigate straight to the region's url, which for its own region just
              // reloaded the page.
              // National view: show a "best for…" popup with a link to the
              // region page, instead of navigating straight there — this
              // also resolves the click-priority issue above, since the
              // polygon no longer competes with hostel pins for the
              // immediate navigation.
              showRegionPopup(key, r, e.lngLat);
              track('destination_selected', { destination: key, destination_name: r.name || key, is_current_region: key === REGION, page_region: REGION });
            }
          });

          drawnRegions.add(key);
        }

        // cfg.extraRegions (data-extra-regions on the map shell): further regions.json entries drawn on a regional page, e.g. the
        // three Camino trail lines on the Camino de Santiago page, whose own key is not in regions.json. Nothing changes without it.
        const extraKeys = Array.isArray(cfg.extraRegions) ? cfg.extraRegions.filter(k => k && k !== REGION) : [];
        // '#states' on the regions URL draws the states only (Australia work map)
        const STATE_KEYS = ['new-south-wales','victoria','queensland','south-australia','western-australia','tasmania','northern-territory','east-coast'];
        const regionsToShow = REGION==='national' ? Object.keys(regions).filter(k => !/#states$/.test(REGIONS_URL) || STATE_KEYS.indexOf(k) > -1) : [REGION].concat(extraKeys);
        regionsToShow.forEach(key => drawRegionPolygon(key, REGION==='national'));

        // ── COASTLINES (v4.3) ────────────────────────────────────────────────
        // Thick, bright lines from cfg.coastUrl. Drawn above the base roads but beneath the basemap's place
        // names, so town labels stay readable. A dark edge (casing) keeps every colour visible on sand, sea and forest.
        // One delegated handler picks the line under the pointer, so two lines meeting at a join never open two popups.
        const coastKeys = Object.keys(coast).filter(k => coast[k] && Array.isArray(coast[k].polygon) && coast[k].polygon.length >= 2);
        if (coastKeys.length) {
          const zoomW = (a, b, c, d) => ['interpolate', ['linear'], ['zoom'], 4, a, 8, b, 12, c, 16, d];
          const W_LINE  = zoomW(7, 10, 13, 16);                 // line width in px at zoom 4 / 8 / 12 / 16
          const W_HOVER = zoomW(10, 15, 19, 24);                // wider while the mouse is over it
          const W_EDGE  = zoomW(11, 14, 17, 20);
          const W_EDGE_HOVER = zoomW(14, 19, 23, 28);
          const W_HIT   = isTouchDevice ? zoomW(36, 40, 44, 48) : zoomW(24, 28, 32, 36);   // generous invisible tap/click zone
          const firstSymbol = (map.getStyle().layers.find(l => l.type === 'symbol') || {}).id;
          const geo = k => ({ type: 'Feature', properties: { key: k }, geometry: { type: 'LineString', coordinates: coast[k].polygon } });
          const colourOf = k => coast[k].lineColor || coast[k].color || BRAND_RED;
          const round = { 'line-cap': 'round', 'line-join': 'round' };

          coastKeys.forEach(k => map.addSource(`coast-${k}`, { type: 'geojson', data: geo(k) }));
          coastKeys.forEach(k => map.addLayer({ id: `coast-edge-${k}`, type: 'line', source: `coast-${k}`, layout: round,
            paint: { 'line-color': '#000', 'line-opacity': 0.4, 'line-width': W_EDGE } }, firstSymbol));
          coastKeys.forEach(k => map.addLayer({ id: `coast-line-${k}`, type: 'line', source: `coast-${k}`, layout: round,
            paint: { 'line-color': colourOf(k), 'line-opacity': 1, 'line-width': W_LINE } }, firstSymbol));
          coastKeys.forEach(k => map.addLayer({ id: `coast-hit-${k}`, type: 'line', source: `coast-${k}`, layout: round,
            paint: { 'line-color': colourOf(k), 'line-opacity': 0, 'line-width': W_HIT } }, firstSymbol));

          const coastHitIds = coastKeys.map(k => `coast-hit-${k}`);
          const coastAt = pt => {
            const hit = map.queryRenderedFeatures(pt, { layers: coastHitIds })[0];
            return hit && hit.properties ? hit.properties.key : null;
          };

          function showCoastPopup(key, lngLat) {
            // own key per coast: on phones each gets its own sheet, stacking over the others like the hostel sheets
            showPopup([lngLat.lng, lngLat.lat], buildCoastPopup(coast[key]), undefined, 'coast-' + key);
          }

          map.on('click', (e) => {
            const k = coastAt(e.point);
            if (!k) return;
            e.clickHandled = true;
            showCoastPopup(k, e.lngLat);
          });

          if (!FLAT) {                                          // hover feedback is for mouse users only
            let hoverKey = null;
            const setHover = (k) => {
              if (k === hoverKey) return;
              if (hoverKey) { map.setPaintProperty(`coast-line-${hoverKey}`, 'line-width', W_LINE); map.setPaintProperty(`coast-edge-${hoverKey}`, 'line-width', W_EDGE); }
              hoverKey = k;
              if (k) { map.setPaintProperty(`coast-line-${k}`, 'line-width', W_HOVER); map.setPaintProperty(`coast-edge-${k}`, 'line-width', W_EDGE_HOVER); }
              map.getCanvas().style.cursor = k ? 'pointer' : '';
            };
            map.on('mousemove', (e) => setHover(coastAt(e.point)));
            map.on('mouseout', () => setHover(null));
          }
        }

        // ── ITINERARY BUILDER SELECT MODE ───────────────────────────────────
        // Lets the parent page's itinerary builder turn region polygons into
        // a multi-select control. Off by default; only active between a
        // BB_SELECT_MODE {active:true} message and the matching {active:false}.
        let selectModeActive = false;
        let currentSelectKey = null; // person's chosen starting point while select mode is active
        const selectedRegionKeys = new Set();

        // DOM circle markers for regions with no polygon (e.g. Cape Town,
        // Johannesburg, Tshwane/Pretoria, Durban) — these can't be drawn
        // as clickable map areas, so during select mode they get a small
        // clickable dot at their centre point instead, wired into the
        // same toggleRegionSelection()/regionPaint() flow as polygons.
        const regionMarkers = {};

        function regionPaint(key, state) {
          // state: 'current' | 'selected' | 'default'
          const r = regions[key];
          if (!r) return;
          const lineLayer = `region-line-${key}`;
          const isLine = r.geom === 'LineString';
          const fillLayer = `region-fill-${key}`;

          if (!map.getLayer(lineLayer)) {
            // No polygon layer for this region at all — if it has a
            // centre-point marker instead, style that the same way
            // (red dot = current/selected, grey = unselected).
            const m = regionMarkers[key];
            if (m) {
              m.el.classList.toggle('is-current', state === 'current');
              m.el.classList.toggle('is-selected', state === 'selected');
            }
            return;
          }

          if (isLine) {
            // No fill to work with (it's a road corridor, not an area) —
            // the only way to mark it as current/selected is the line
            // itself: colour it opaque red and make it thicker, the same
            // visual language as the fill regions below.
            if (state === 'current') {
              map.setPaintProperty(lineLayer, 'line-color', BRAND_RED);
              map.setPaintProperty(lineLayer, 'line-width', 6);
              map.setPaintProperty(lineLayer, 'line-opacity', 1);
            } else if (state === 'selected') {
              map.setPaintProperty(lineLayer, 'line-color', BRAND_RED);
              map.setPaintProperty(lineLayer, 'line-width', 5);
              map.setPaintProperty(lineLayer, 'line-opacity', 0.85);
            } else {
              map.setPaintProperty(lineLayer, 'line-color', r.lineColor || r.color || BRAND_RED);
              map.setPaintProperty(lineLayer, 'line-width', 4);
              map.setPaintProperty(lineLayer, 'line-opacity', 0.85);
            }
            return;
          }

          if (!map.getLayer(fillLayer)) return;

          if (state === 'current') {
            // Opaque red override, independent of the region's own colour
            // — previously this just raised fill-opacity on whatever
            // colour the region already had (e.g. the Karoo's own gold),
            // which looked like "the starting region is gold" purely by
            // coincidence of which region happened to be selected. An
            // explicit colour override means the starting region always
            // reads the same way regardless of its normal map colour.
            map.setPaintProperty(fillLayer, 'fill-color', BRAND_RED);
            map.setPaintProperty(fillLayer, 'fill-opacity', 0.55);
            map.setPaintProperty(lineLayer, 'line-color', BRAND_RED);
            map.setPaintProperty(lineLayer, 'line-width', 3);
          } else if (state === 'selected') {
            map.setPaintProperty(fillLayer, 'fill-color', r.color || BRAND_RED);
            map.setPaintProperty(fillLayer, 'fill-opacity', 0.55);
            map.setPaintProperty(lineLayer, 'line-color', r.lineColor || r.color || BRAND_RED);
            map.setPaintProperty(lineLayer, 'line-width', 4);
          } else {
            map.setPaintProperty(fillLayer, 'fill-color', r.color || BRAND_RED);
            map.setPaintProperty(fillLayer, 'fill-opacity', r.fillOpacity !== undefined ? r.fillOpacity : 0.25);
            map.setPaintProperty(lineLayer, 'line-color', r.lineColor || r.color || BRAND_RED);
            map.setPaintProperty(lineLayer, 'line-width', 2);
          }
        }

        function toggleRegionSelection(key, lngLat) {
          // Show the "best for…" popup on every click here too — not just
          // in plain national navigate-mode — so someone unfamiliar with
          // South Africa's regions can see what a region actually offers
          // at the same moment they're deciding whether to add it to
          // their trip. Runs regardless of whether this click is adding
          // or removing the region, matching the existing toggle
          // behaviour exactly (one click does both things at once).
          const r = regions[key];
          if (r && lngLat) showRegionPopup(key, r, lngLat);

          if (key === currentSelectKey) return; // current/starting region can't be deselected here
          if (selectedRegionKeys.has(key)) {
            selectedRegionKeys.delete(key);
            regionPaint(key, 'default');
          } else {
            selectedRegionKeys.add(key);
            regionPaint(key, 'selected');
          }
          window.top.postMessage({
            type: 'BB_REGION_TOGGLED',
            key,
            selected: Array.from(selectedRegionKeys)
          }, '*');
        }

        // Build one centre-point marker for every region that has no
        // polygon to click — created once up front (hidden via
        // .is-visible) rather than on each select-mode toggle, same
        // lazy-but-reusable approach as drawRegionPolygon's drawnRegions
        // guard above.
        Object.keys(regions).forEach(key => {
          const r = regions[key];
          if (!r || (r.polygon && r.polygon.length >= 2) || !r.center) return;

          const container = document.createElement('div');
          container.className = 'bb-region-marker';
          container.setAttribute('role', 'button');
          container.setAttribute('tabindex', '0');
          container.setAttribute('aria-label', `${r.name} — click to select for your itinerary`);

          const dot = document.createElement('div');
          dot.className = 'bb-region-marker-dot';
          container.appendChild(dot);

          const label = document.createElement('div');
          label.className = 'bb-region-marker-label';
          label.textContent = r.name;
          container.appendChild(label);

          const onActivate = (e) => {
            if (!selectModeActive) {
              // Outside select mode this behaves like any other region
              // marker on the national page: a "best for…" popup with a
              // link through to the page, not a select toggle.
              if (REGION === 'national') showRegionPopup(key, r, { lng: r.center[0], lat: r.center[1] });
              else if (r.url) window.top.location.href = r.url;
              return;
            }
            e.stopPropagation();
            toggleRegionSelection(key, { lng: r.center[0], lat: r.center[1] });
          };
          container.addEventListener('click', onActivate);
          container.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onActivate(e); } });

          const marker = new maplibregl.Marker({ element: container, anchor: 'left' })
            .setLngLat(r.center)
            .addTo(map);

          regionMarkers[key] = { marker, el: container };
        });

        window.addEventListener('message', (e) => {
          if (!e.data || e.data.type !== 'BB_SELECT_MODE') return;
          selectModeActive = !!e.data.active;

          // v5.9: while the builder is choosing regions the map is the builder's tool, so the "nearby regions" button steps aside,
          // and on touch screens one finger moves the map (cooperative gestures would otherwise ask for a full-screen tap that
          // select mode ignores, leaving the map impossible to move). Both are put back when select mode ends.
          if (nbBtn) nbBtn.style.display = selectModeActive ? 'none' : '';
          if (isTouchDevice && map.cooperativeGestures) {
            if (selectModeActive) map.cooperativeGestures.disable();
            else if (!fsActive) map.cooperativeGestures.enable();
          }

          Object.values(regionMarkers).forEach(m => m.el.classList.toggle('is-visible', selectModeActive));

          // Hostel pins already let clicks pass through to the region
          // polygon underneath while select mode is active (see
          // openPopup's selectModeActive guard below), but they were
          // still visible on top, cluttering the polygons the itinerary
          // builder actually wants tapped. Hide them outright here, then
          // restore via applyFilter (not a blanket show-all) so leaving
          // select mode doesn't undo whatever filter was active before
          // the builder was opened.
          allMarkers.forEach(({ marker }) => { marker.getElement().style.display = selectModeActive ? 'none' : ''; });
          if (!selectModeActive) applyFilter(activeFilter);

          if (selectModeActive) {
            // Draw every region polygon (not just the current page's one)
            // so there's something to click everywhere on the map.
            Object.keys(regions).forEach(key => drawRegionPolygon(key, true));

            // "current" comes from the parent's itinerary builder (the
            // person's chosen starting point in its dropdown), which can
            // differ from this iframe's own page region — e.g. someone on
            // the Cederberg page switches their starting point to Cape
            // Town in the builder. Fall back to this page's own REGION
            // only if the parent didn't specify one.
            currentSelectKey = e.data.current || REGION;

            selectedRegionKeys.clear();
            (e.data.selected || []).forEach(k => selectedRegionKeys.add(k));
            Object.keys(regions).forEach(key => {
              if (key === currentSelectKey) regionPaint(key, 'current');
              else if (selectedRegionKeys.has(key)) regionPaint(key, 'selected');
              else regionPaint(key, 'default');
            });

            if (!isMobile) map.easeTo({ zoom: Math.min(map.getZoom(), 5), pitch: 0, bearing: 0, duration: 600 });
          } else {
            // Revert to plain navigate-mode visuals. Regions that belong on
            // this page (regionsToShow) go back to their normal opacity;
            // any extra regions drawn purely for select mode are hidden
            // again so the map looks exactly as it did before the builder
            // was opened (left drawn as GL layers — cheap — just invisible).
            Object.keys(regions).forEach(key => {
              if (regionsToShow.includes(key)) {
                regionPaint(key, 'default');
              } else if (map.getLayer(`region-fill-${key}`)) {
                // v5.7: once the neighbours have been revealed they go back to their faint outline; otherwise hidden as before
                // (the name label is hidden too, which used to be left behind)
                if (nbRevealed && nbRegionKeys.indexOf(key) !== -1) quietOutline(key);
                else hideOutline(key);
              }
            });
            selectedRegionKeys.clear();
          }
        });

        // ── MARKERS / CLUSTERS ───────────────────────────────────────────────
        let activePopup = null;
        let activeMarkerEl = null;

        // The pin whose popup / sheet is in front stays above its neighbours (see .bb-marker--active)
        function setActiveMarker(el) {
          if (activeMarkerEl) activeMarkerEl.classList.remove('bb-marker--active');
          activeMarkerEl = el || null;
          if (activeMarkerEl) activeMarkerEl.classList.add('bb-marker--active');
        }

        // ── VIEWED PINS ──────────────────────────────────────────────────
        // A pin whose details have been opened turns sky blue (and gets a small tick, so it is not
        // colour alone) so visitors remember which hostels they have already looked at. If the file
        // /assets/icons/hostel-pin-viewed.svg (or ...-best-viewed.svg) exists the pin itself is
        // recoloured; either way the tick badge shows. Remembered for the browser session only.
        const VIEWED_KEY = 'bb-viewed-hostels';
        const viewedIds = new Set();
        try { JSON.parse(sessionStorage.getItem(VIEWED_KEY) || '[]').forEach(id => viewedIds.add(id)); } catch (e) { /* storage unavailable */ }
        const markerById = {};

        function paintViewed(el) {
          if (!el || el.classList.contains('bb-marker--viewed')) return;
          el.classList.add('bb-marker--viewed');
          const label = el.querySelector('.bb-marker-label');
          if (label) el.setAttribute('aria-label', label.textContent + ' \u2014 viewed, click for details');
          const icon = el.querySelector('.bb-marker-icon');
          if (icon && icon.getAttribute('src')) {
            const original = icon.getAttribute('src');
            const viewedSrc = original.replace(/\.svg$/, '-viewed.svg');
            if (viewedSrc !== original) {
              const probe = new Image();
              probe.onload = () => { icon.src = viewedSrc; };
              probe.src = viewedSrc;
            }
          }
        }
        function markViewed(id, el) {
          if (!id) return;
          if (!viewedIds.has(id)) {
            viewedIds.add(id);
            try { sessionStorage.setItem(VIEWED_KEY, JSON.stringify(Array.from(viewedIds))); } catch (e) { /* ignore */ }
          }
          paintViewed(el || markerById[id]);
        }

        // ── MOBILE BOTTOM SHEETS ─────────────────────────────────────────
        // At <= 768px popups are replaced by sheets fixed to the bottom of the screen, outside the map.
        // Several can be open at once: the newest sits at the bottom and earlier ones peek out above it as
        // 44px strips (tap a strip to bring that hostel to the front). Together they always fill the lower
        // half of the screen, long write-ups scroll inside the front sheet, and the page is scrolled so the
        // map sits in the upper half. The sheets sit above the fixed bottom bars and slide away together
        // when the page is scrolled down.
        // (Not inside an iframe: there "the bottom of the screen" would only be the bottom of the map box,
        //  so pages still using the old iframe keep normal popups.)
        const useSheet = () => window.innerWidth <= 768 && window.self === window.top;
        const STRIP = 44;
        // How many sheets can stay open: the stack always fills the lower half of the screen, so each extra
        // strip shortens the front sheet. Allow as many as keep the front sheet at least MIN_FRONT px tall
        // (about 4 on a 667px-tall phone, 5-6 on taller ones, never fewer than 3).
        const MIN_FRONT = 190;
        const maxSheets = () => Math.max(3, Math.floor((window.innerHeight / 2 - MIN_FRONT) / STRIP) + 1);
        let stack = [];                         // oldest first; the last one is in front
        let stackOpenedAt = 0, stackOpenY = 0, lastScrollY = 0, sheetReturnFocus = null, sheetSeq = 0, sheetListeners = false;

        function frontSheet() { return stack[stack.length - 1]; }

        function layoutStack() {
          const n = stack.length;
          document.documentElement.style.setProperty('--bb-strips', String(Math.max(0, n - 1)));
          document.documentElement.classList.toggle('bb-sheet-open', n > 0);
          stack.forEach((s, i) => {
            const fromFront = n - 1 - i;
            const isFront = fromFront === 0;
            s.el.style.bottom = (fromFront * STRIP) + 'px';
            s.el.style.zIndex = String(10000 + i);
            s.el.classList.toggle('is-front', isFront);
            s.el.classList.toggle('has-others', n > 1);
            s.body.setAttribute('aria-hidden', isFront ? 'false' : 'true');
          });
        }

        function createSheet(key, coords, html, markerEl) {
          const id = ++sheetSeq;
          const el = document.createElement('div');
          el.className = 'bb-sheet';
          el.setAttribute('role', 'dialog');
          el.setAttribute('aria-modal', 'false');
          el.tabIndex = -1;
          el.innerHTML =
            '<div class="bb-sheet-head"><div class="bb-sheet-grip" aria-hidden="true"></div>' +
            '<button type="button" class="bb-sheet-title"></button>' +
            '<button type="button" class="bb-sheet-closeall">Close all</button>' +
            '<button type="button" class="bb-sheet-close">&times;</button></div>' +
            '<div class="bb-sheet-body"></div>';
          const body = el.querySelector('.bb-sheet-body');
          body.innerHTML = html;
          requestAnimationFrame(() => { body.scrollTop = 0; });
          const h3 = body.querySelector('h3');
          const name = h3 ? h3.textContent.trim() : 'Details';
          if (h3) { h3.id = 'bb-sheet-title-' + id; el.setAttribute('aria-labelledby', h3.id); }
          else el.setAttribute('aria-label', name);
          const s = { key, coords, markerEl, el, body, name };

          const titleBtn = el.querySelector('.bb-sheet-title');
          titleBtn.textContent = name;
          titleBtn.setAttribute('aria-label', 'Show ' + name);
          titleBtn.addEventListener('click', () => bringToFront(s));
          const closeBtn = el.querySelector('.bb-sheet-close');
          closeBtn.setAttribute('aria-label', 'Close ' + name);
          closeBtn.addEventListener('click', () => closeSheet(s));
          el.querySelector('.bb-sheet-closeall').addEventListener('click', () => closeAllSheets());
          // "More info" scrolls the page to the hostel's write-up, so every sheet gets out of the way
          el.addEventListener('click', (ev) => {
            if (ev.target.closest && ev.target.closest('.bb-popup-more')) closeAllSheets();
          });
          // v4: leave full-screen first (capture phase = before the link's own handler scrolls or navigates)
          // The link waits until the map has closed, then is clicked again so its own handler runs unchanged.
          el.addEventListener('click', (ev) => {
            if (!fsActive) return;
            const a = ev.target.closest && ev.target.closest('.bb-popup-more');
            if (!a) return;
            ev.preventDefault();
            ev.stopImmediatePropagation();
            fsPendingLink = a;
            requestExit();
          }, true);

          // swipe down on the front sheet's header closes that sheet only
          el.addEventListener('touchmove', holdPinch, { passive: false });
          const head = el.querySelector('.bb-sheet-head');
          let startY = null, dy = 0;
          head.addEventListener('touchstart', (ev) => {
            if (frontSheet() !== s) return;
            startY = ev.touches[0].clientY; dy = 0; el.style.transition = 'none';
          }, { passive: true });
          head.addEventListener('touchmove', (ev) => {
            if (startY === null) return;
            dy = Math.max(0, ev.touches[0].clientY - startY);
            el.style.transform = 'translateY(' + dy + 'px)';
          }, { passive: true });
          const endDrag = () => {
            if (startY === null) return;
            el.style.transition = '';
            if (dy > 80) closeSheet(s);
            el.style.transform = '';
            startY = null; dy = 0;
          };
          head.addEventListener('touchend', endDrag);
          head.addEventListener('touchcancel', endDrag);
          return s;
        }

        function bindSheetListeners() {
          if (sheetListeners) return;
          sheetListeners = true;
          document.addEventListener('keydown', (ev) => {
            if (ev.key === 'Escape' && stack.length) closeSheet(frontSheet());
          });
          window.addEventListener('scroll', onPageScroll, { passive: true });
          window.addEventListener('resize', () => { if (stack.length && !useSheet()) closeAllSheets(); });
        }

        function onPageScroll() {
          if (!stack.length || fsActive) return;       // the page cannot scroll behind the full-screen map
          const y = window.scrollY;
          // scrolling the page down (like the bottom bars do) slides the whole stack away
          if (Date.now() - stackOpenedAt > 600 && y > lastScrollY + 4 && y - stackOpenY > 40) closeAllSheets();
          lastScrollY = y;
        }

        // Pan the map so the front sheet's pin sits in the visible upper half; scroll the page first if needed
        function frameFront(scrollIfNeeded) {
          const f = frontSheet();
          if (!f) return;
          let delay = 0;
          if (scrollIfNeeded && !fsActive) {
            const box0 = wrap.getBoundingClientRect();
            const half = window.innerHeight / 2;
            const visible = Math.max(0, Math.min(box0.bottom, half) - Math.max(box0.top, 0));
            if (visible < Math.min(box0.height, half) * 0.75) {
              window.scrollTo({ top: Math.max(0, window.scrollY + box0.top - 70), behavior: 'smooth' });
              stackOpenedAt = Date.now() + 900;      // pause the scroll-away rule while the page moves
              delay = 700;
            }
          }
          setTimeout(() => {
            const cur = frontSheet();
            if (!cur) return;
            stackOpenY = lastScrollY = window.scrollY;
            const box = wrap.getBoundingClientRect();
            const stackH = cur.el.offsetHeight + (stack.length - 1) * STRIP;
            const covered = Math.max(0, box.bottom - (window.innerHeight - stackH));
            const pad = Math.min(covered, Math.round(box.height * 0.6));
            map.easeTo({ center: cur.coords, padding: { top: 0, left: 0, right: 0, bottom: pad }, duration: 400 });
          }, delay);
        }

        function openSheet(key, coords, html, markerEl) {
          bindSheetListeners();
          const existing = stack.find(s => s.key === key);
          if (existing) { bringToFront(existing); return; }
          if (key === 'misc') stack.filter(s => s.key === 'misc').forEach(s => closeSheet(s));   // one-off popups replace each other
          while (stack.length >= maxSheets()) closeSheet(stack[0]);
          const first = stack.length === 0;
          const s = createSheet(key, coords, html, markerEl);
          document.body.appendChild(s.el);
          stack.push(s);
          layoutStack();
          if (first) {
            sheetReturnFocus = markerEl || document.activeElement;
            stackOpenedAt = Date.now();
            stackOpenY = lastScrollY = window.scrollY;
          }
          setActiveMarker(markerEl);
          requestAnimationFrame(() => {
            s.el.classList.add('is-open');
            try { s.el.focus({ preventScroll: true }); } catch (e) { s.el.focus(); }
            frameFront(first);
          });
        }

        function bringToFront(s) {
          if (frontSheet() === s) return;
          stack = stack.filter(x => x !== s).concat(s);
          layoutStack();
          setActiveMarker(s.markerEl);
          frameFront(false);
        }

        function retire(s) {                      // slide a sheet down, then remove it from the page
          s.el.classList.remove('is-open');
          setTimeout(() => { if (s.el.parentNode) s.el.parentNode.removeChild(s.el); }, 750);
        }

        function finishStack() {
          setActiveMarker(null);
          map.easeTo({ padding: { top: 0, left: 0, right: 0, bottom: 0 }, duration: 300 });
          if (sheetReturnFocus && document.contains(sheetReturnFocus)) {
            try { sheetReturnFocus.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
          }
          sheetReturnFocus = null;
        }

        function closeSheet(s) {
          if (stack.indexOf(s) === -1) return;
          const wasFront = frontSheet() === s;
          stack = stack.filter(x => x !== s);
          retire(s);
          layoutStack();
          if (!stack.length) { finishStack(); return; }
          if (wasFront) {
            const f = frontSheet();
            setActiveMarker(f.markerEl);
            frameFront(false);
          }
        }

        function closeAllSheets() {
          if (!stack.length) return;
          const all = stack; stack = [];
          all.forEach(retire);
          layoutStack();
          finishStack();
        }

        // ── FULL-SCREEN MAP (v4, touch devices) ──────────────────────────
        // A tap on the inline map opens it full-screen: the wrapper goes position:fixed under the page's own
        // filter bar (which is pinned to the top of the screen, not copied, so its buttons keep working), the
        // page behind is locked, and one-finger pan works because cooperative gestures are switched off.
        // A placeholder holds the filter bar's place in the page so closing returns to the same scroll position.
        // The phone's Back button closes the map: opening adds one history entry, closing takes it off again.
        // Bottom sheets are unchanged: they are fixed to the screen and sit above the full-screen map.
        let fsActive = false, fsSavedY = 0, fsBarHolder = null, fsHistory = false, fsPendingLink = null;
        const fsBar      = document.querySelector('.map-filter-bar');
        const fsCloseBtn = document.getElementById('bb-map-close');

        function fsLayout() {                     // map starts just under the filter bar
          const h = fsBar ? Math.ceil(fsBar.getBoundingClientRect().height) : 0;
          wrap.style.setProperty('top', h + 'px', 'important');
          map.resize();
          const grp = wrap.querySelector('.maplibregl-ctrl-top-right .maplibregl-ctrl-group');
          if (grp && fsCloseBtn) {
            const wr = wrap.getBoundingClientRect(), gr = grp.getBoundingClientRect();
            const fromRight = wr.right - (gr.left + gr.right) / 2;          // distance of the +/- centre line from the right edge
            fsCloseBtn.style.right = Math.max(0, fromRight - fsCloseBtn.offsetWidth / 2) + 'px';
          }
        }

        function enterFullscreen() {
          if (fsActive) return;
          fsActive = true;
          fsSavedY = window.scrollY;
          if (fsBar) {
            fsBarHolder = document.createElement('div');
            fsBarHolder.setAttribute('aria-hidden', 'true');
            fsBarHolder.style.cssText = 'height:' + Math.round(fsBar.getBoundingClientRect().height) + 'px;';
            fsBar.parentNode.insertBefore(fsBarHolder, fsBar);
          }
          document.documentElement.classList.add('bb-map-locked');
          wrap.classList.add('bb-map--full');
          map.cooperativeGestures.disable();
          fsLayout();
          try { history.pushState({ bbMapFull: 1 }, ''); fsHistory = true; } catch (e) { fsHistory = false; }
          // the tour guide can sit over the page: park it while the map is open (only if it can be woken again)
          if (window.BB_TourGuide && typeof window.BB_TourGuide.suspend === 'function' && typeof window.BB_TourGuide.resume === 'function') {
            try { window.BB_TourGuide.suspend(); } catch (e) { /* ignore */ }
          }
          if (fsCloseBtn) { try { fsCloseBtn.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }
        }

        function exitFullscreen() {               // tears the full-screen view down (does not touch history)
          if (!fsActive) return;
          fsActive = false;
          closeAllSheets();                        // sheets belong to the full-screen view
          wrap.classList.remove('bb-map--full');
          wrap.style.removeProperty('top');
          document.documentElement.classList.remove('bb-map-locked');
          if (fsBarHolder && fsBarHolder.parentNode) fsBarHolder.parentNode.removeChild(fsBarHolder);
          fsBarHolder = null;
          map.cooperativeGestures.enable();
          map.resize();
          // v6.5: tell the page loader the full-screen view has closed, so it can put the poster back (not while the itinerary builder is selecting regions)
          if (!selectModeActive) { try { window.dispatchEvent(new CustomEvent('bb-map-fullscreen-exit')); } catch (e) { /* ignore */ } }
          window.scrollTo({ top: fsSavedY, left: 0, behavior: 'instant' });
          if (window.BB_TourGuide && typeof window.BB_TourGuide.suspend === 'function' && typeof window.BB_TourGuide.resume === 'function') {
            try { window.BB_TourGuide.resume(); } catch (e) { /* ignore */ }
          }
          const mapEl = document.getElementById('bb-map');
          if (mapEl) { try { mapEl.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }
        }

        function finishExit() {
          exitFullscreen();
          if (fsPendingLink) {                     // a "More info" link that was waiting for the map to close
            const l = fsPendingLink; fsPendingLink = null;
            setTimeout(() => { try { l.click(); } catch (e) { /* ignore */ } }, 0);
          }
        }

        // Close button / Esc / "More info": go back one history step (the popstate below does the closing).
        // If the history step never happens, close anyway after half a second.
        function requestExit() {
          if (!fsActive) return;
          if (fsHistory) {
            fsHistory = false;
            history.back();
            setTimeout(() => { if (fsActive) finishExit(); }, 500);
          } else {
            finishExit();
          }
        }

        if (canFullscreen) {
          // Capture phase, so this runs before MapLibre or a pin sees the tap.
          wrap.addEventListener('click', (e) => {
            if (fsActive || selectModeActive) return;          // already open / itinerary builder is using the map
            const t = e.target;
            if (!t || !t.closest) return;
            // the map's own buttons, controls and (tablet) popups behave exactly as before
            if (t.closest('#bb-map-toggle, #bb-map-locate, #bb-map-sat, #bb-map-nearby, #bb-map-close, .maplibregl-ctrl, .maplibregl-popup')) return;
            // a pin: open full-screen and let the tap carry on so the pin opens its sheet as well
            if (t.closest('.bb-marker, .bb-route-stage, .bb-region-marker')) { enterFullscreen(); return; }
            // anywhere else on the map: open full-screen only (no region popup on the same tap)
            e.stopPropagation();
            e.preventDefault();
            enterFullscreen();
          }, true);

          if (fsCloseBtn) fsCloseBtn.addEventListener('click', requestExit);

          // Back button (or a swipe-back gesture) while the map is open
          window.addEventListener('popstate', () => {
            if (!fsActive) return;
            fsHistory = false;
            finishExit();
          });

          // Esc: closes the front sheet first (existing behaviour), then the full-screen map
          document.addEventListener('keydown', (ev) => {
            if (ev.key === 'Escape' && fsActive && !stack.length) requestExit();
          }, true);

          window.addEventListener('resize', () => { if (fsActive) fsLayout(); });
          window.addEventListener('orientationchange', () => { if (fsActive) setTimeout(fsLayout, 250); });
        }

        // ── POPUP FIT (shell attribute data-popup-fit) ───────────────────────
        // Keeps a desktop popup fully on the screen. What you can really see of the map is its box cut down to
        // the browser window and below the fixed site header. If the popup runs outside that, the map is panned
        // by exactly the missing amount (a second look follows in case the popup flipped sides), and a long
        // write-up is capped so that it scrolls inside the popup instead of running off the screen.
        const POPUP_FIT = !!cfg.popupFit;
        const POP_MARGIN = 12;      // breathing space kept between the popup and the edge of what is visible
        const POP_CHROME = 40;      // popup padding, tip and pin offset around the scrolling text

        function visibleArea() {
          const wr = wrap.getBoundingClientRect();
          const vv = window.visualViewport;
          let top = wr.top;
          const hd = document.getElementById('site-header');
          if (hd) { const hb = hd.getBoundingClientRect().bottom; if (hb > top) top = hb; }
          return {
            left: Math.max(wr.left, 0), right: Math.min(wr.right, vv ? vv.width : window.innerWidth),
            top: top, bottom: Math.min(wr.bottom, vv ? vv.height : window.innerHeight)
          };
        }

        function popupMaxHeight() {
          const base = Math.max(220, wrap.clientHeight - 130);
          if (!POPUP_FIT) return base;
          const a = visibleArea();
          return Math.max(160, Math.min(base, Math.floor(a.bottom - a.top - 2 * POP_MARGIN - POP_CHROME)));
        }

        // Side of the square desktop popup: 340px, smaller only when the window is too short to show it whole.
        const POP_SIDE = 340;
        function popupSide() { return Math.max(240, Math.min(POP_SIDE, popupMaxHeight() + 25)); }

        function fitPopup(p, pass) {
          const el = p.getElement();
          if (!el || !el.isConnected || p !== activePopup) return;
          const c = el.querySelector('.maplibregl-popup-content');
          if (!c) return;
          const r = c.getBoundingClientRect(), a = visibleArea(), m = POP_MARGIN;
          let dx = 0, dy = 0;
          if (r.bottom > a.bottom - m) dy = r.bottom - (a.bottom - m);
          if (r.top - dy < a.top + m)  dy = r.top - (a.top + m);        // the top of the popup always wins
          if (r.right > a.right - m)   dx = r.right - (a.right - m);
          if (r.left - dx < a.left + m) dx = r.left - (a.left + m);
          if (Math.abs(dx) < 2 && Math.abs(dy) < 2) return;
          map.panBy([dx, dy], { duration: 350 });
          if (pass < 2) map.once('moveend', () => setTimeout(() => fitPopup(p, pass + 1), 60));
        }

        function showPopup(coords, html, markerEl, key) {
          if (markerEl && key) markViewed(key, markerEl);
          if (useSheet()) { openSheet(key || 'misc', coords, html, markerEl); return; }
          if (stack.length) closeAllSheets();
          // long write-ups scroll inside the (square) popup instead of running off the map
          wrap.style.setProperty('--bb-popup-max', popupMaxHeight() + 'px');
          wrap.style.setProperty('--bb-pop-side', popupSide() + 'px');
          setActiveMarker(markerEl);
          const open = () => {
            const p = new maplibregl.Popup({ focusAfterOpen:false, offset:15, closeButton:false, maxWidth:'none' })
              .setHTML(html).setLngLat(coords).addTo(map);
            activePopup = p;
            setTimeout(() => { const el=p.getElement(); if(el) el.classList.add('bb-fade-in'); }, 50);
            if (POPUP_FIT) requestAnimationFrame(() => fitPopup(p, 0));
          };
          if (activePopup) {
            const el = activePopup.getElement();
            if (el) el.classList.remove('bb-fade-in');
            setTimeout(() => { if(activePopup) activePopup.remove(); open(); }, 400);
          } else { open(); }
        }

        function showRegionPopup(key, r, lngLat) {
          // own key per region: each region gets its own sheet, stacking over the others like the hostel sheets
          // (a second tap on the same region just brings its sheet to the front)
          showPopup([lngLat.lng, lngLat.lat], buildRegionPopup(r), undefined, 'region-' + key);
        }

        map.on('click', (e) => {
          if (e.clickHandled) return;
          if (!stack.length) setActiveMarker(null);          // open sheets stay put when empty map is tapped
          if (activePopup) {
            const el = activePopup.getElement();
            if (el) el.classList.remove('bb-fade-in');
            setTimeout(() => { if(activePopup) { activePopup.remove(); activePopup=null; } }, 400);
          }
        });

        // ── FILTER STATE ─────────────────────────────────────────────────
        let activeFilter = 'all';
        const allMarkers = []; // populated below — every page, national included

        // A hostel matches a filter if ANY of these hold:
        //   legacy boolean   properties.is_party === true
        //   numeric score    properties.scores.party >= threshold (default 7)
        //   yes/no tag       properties.tags includes 'camping'
        //   price band       properties.priceBand === 'budget'
        const FILTER_THRESHOLD = cfg.filterThreshold !== undefined ? cfg.filterThreshold : 7;
        // Button names that differ from the names used in hostels.json: 'surfers' button = 'surf' tag, and so on.
        // The earlier guest-review ratings use a 1-10 scale on which 5 or more is already a genuine party hostel
        // (the 8.5s are the big Barcelona party hostels) and only a handful of hostels in Spain reach 7. So these
        // three filters have their own cut-offs; every other score-based filter still uses the threshold above.
        const FILTER_THRESHOLDS = { party: 5, activities: 4, solo_women: 5 };
        const FILTER_ALIASES = { surfers: ['surf'], digital_nomad: ['digital_nomads'], digital_nomads: ['digital_nomad'], flashpackers: ['flashpacker'] };
        function featureMatches(p, key) {
          if (!key || key === 'all') return true;
          if (p[key] === true) return true;
          const base = String(key).replace(/^is_/, '');
          const names = [base].concat(FILTER_ALIASES[base] || []);
          return names.some(function (n) {
            if (p['is_' + n] === true) return true;
            if (p.priceBand === n) return true;
            if (Array.isArray(p.tags) && p.tags.indexOf(n) !== -1) return true;
            const s = p.scores && p.scores[n];
            const cut = FILTER_THRESHOLDS[n] !== undefined ? FILTER_THRESHOLDS[n] : FILTER_THRESHOLD;
            return typeof s === 'number' && s >= cut;
          });
        }

        // Several filters can be active at once and a hostel must match ALL of them
        // (e.g. 'party' + 'surfers' = party hostels that are also good for surfers).
        // Accepts an array, a comma-separated string ('party,surfers'), 'all' or empty.
        function normKeys(f) {
          const list = Array.isArray(f) ? f : String(f == null ? '' : f).split(',');
          return list.map(k => String(k).trim()).filter(k => k && k !== 'all');
        }
        function matchesAll(p, keys) { return keys.every(k => featureMatches(p, k)); }

        // Small public API for the host page (counts let it grey out empty filter buttons)
        window.BB_MAP_API = {
          count:  (f) => { const keys = normKeys(f); return allMarkers.filter(({ feature, nb }) => !nb && matchesAll(feature.properties, keys)).length; },
          filter: (f) => applyFilter(f),
          // phones: open the full-screen map (used by the loader after the first tap); false = not applicable
          openFullscreen: () => { if (!canFullscreen || fsActive || selectModeActive) return false; enterFullscreen(); return true; },
          // how many hostels here carry any filter data (ratings, tags or the old is_* flags) out of how many there are
          rated:  () => allMarkers.filter(({ feature, nb }) => { if (nb) return false; const p = feature.properties; return !!(p.scores || (Array.isArray(p.tags) && p.tags.length) || Object.keys(p).some(k => k.indexOf('is_') === 0)); }).length,
          total:  () => allMarkers.filter(m => !m.nb).length
        };

        // Returns how many pins are now showing
        function applyFilter(filterKey) {
          activeFilter = filterKey;
          const keys = normKeys(filterKey);
          let shown = 0;
          allMarkers.forEach(({ marker, feature, nb }) => {
            const show = matchesAll(feature.properties, keys);
            if (show && !nb) shown++;                // v5.7: the count returned is for this region's own pins
            marker.getElement().style.display = show ? '' : 'none';
          });
          return shown;
        }

        // Listen for postMessage filter instructions from parent page
        window.addEventListener('message', (e) => {
          if (e.data && e.data.type === 'BB_FILTER_MAP') {
            applyFilter(e.data.filter);
          }
        });

        // Listen for postMessage to open a specific hostel popup by ID
        // Sent by "FIND ON MAP" links in the parent regional page
        window.addEventListener('message', (e) => {
          if (e.data && e.data.type === 'BB_OPEN_HOSTEL') {
            let target = allMarkers.find(({ feature }) => feature.properties.id === e.data.id);
            if (!target && !nbBuilt) { buildNeighbourPins(); target = allMarkers.find(({ feature }) => feature.properties.id === e.data.id); }   // v5.7
            if (!target) return;
            if (target.nb) revealNeighbours();
            const coords = target.feature.geometry.coordinates;
            const html   = buildPopup(target.feature.properties);
            map.flyTo({ center: coords, zoom: Math.max(map.getZoom(), 14), duration: 800 });
            track('hostel_detail_open', hostelParams(target.feature.properties, { source: 'find_on_map', neighbouring: !!target.nb }));
            setTimeout(() => showPopup(coords, html, target.marker.getElement(), e.data.id), 850);
          }
        });

        // ── ITINERARY ROUTE LINE ─────────────────────────────────────────
        // Drawn on request from the itinerary builder once it has a
        // computed trip: a red dashed line through the chosen regions,
        // with a small numbered stage marker at the midpoint of each leg.
        // Clicking a stage marker shows "Day X — A to B" plus the chosen
        // transport mode, mirroring the builder's own route list.
        let routeStageMarkers = [];

        function clearRoute() {
          routeStageMarkers.forEach(m => m.remove());
          routeStageMarkers = [];
          if (map.getLayer('bb-route-line')) map.removeLayer('bb-route-line');
          if (map.getLayer('bb-route-line-casing')) map.removeLayer('bb-route-line-casing');
          if (map.getSource('bb-route')) map.removeSource('bb-route');
        }

        function drawRoute(legs) {
          clearRoute();
          if (!legs || !legs.length) return;

          const coordinates = [];
          legs.forEach((leg, i) => {
            if (!leg.fromCoords || !leg.toCoords) return;
            if (i === 0) coordinates.push(leg.fromCoords);
            coordinates.push(leg.toCoords);
          });
          if (coordinates.length < 2) return;

          map.addSource('bb-route', {
            type: 'geojson',
            data: { type: 'Feature', geometry: { type: 'LineString', coordinates }, properties: {} }
          });
          // White casing underneath so the dashed red line stays visible
          // over both light and dark map basemap areas.
          map.addLayer({
            id: 'bb-route-line-casing', type: 'line', source: 'bb-route',
            paint: { 'line-color': '#ffffff', 'line-width': 6, 'line-opacity': 0.9 }
          });
          map.addLayer({
            id: 'bb-route-line', type: 'line', source: 'bb-route',
            paint: { 'line-color': '#bc1d23', 'line-width': 3.5, 'line-dasharray': [2, 1.5] }
          });

          legs.forEach((leg, i) => {
            if (!leg.fromCoords || !leg.toCoords) return;
            const mid = [(leg.fromCoords[0] + leg.toCoords[0]) / 2, (leg.fromCoords[1] + leg.toCoords[1]) / 2];

            const el = document.createElement('div');
            el.className = 'bb-route-stage';
            el.setAttribute('role', 'button');
            el.setAttribute('tabindex', '0');
            el.textContent = String(i + 1);
            const label = `Day ${leg.departDay} — ${leg.fromName} to ${leg.toName}`;
            el.setAttribute('aria-label', `${label}. Click for travel details.`);

            const html = `
              <div class="bb-popup" role="region" aria-label="${label}">
                <h3>Day ${leg.departDay}</h3>
                <div class="bb-popup-field">${leg.fromName} → ${leg.toName}</div>
                <div class="bb-popup-field"><b>By:</b> ${leg.modeLabel || ''}</div>
                <div class="bb-popup-field"><b>Distance:</b> ~${leg.km}km</div>
              </div>`;

            const openStagePopup = ev => { if (ev) ev.stopPropagation(); showPopup(mid, html); };
            el.addEventListener('click', openStagePopup);
            el.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); openStagePopup(ev); } });

            const marker = new maplibregl.Marker({ element: el, anchor: 'center' }).setLngLat(mid).addTo(map);
            routeStageMarkers.push(marker);
          });

          // Frame the whole route so the person can see it all at once.
          try {
            const bounds = coordinates.reduce(
              (b, c) => b.extend(c),
              new maplibregl.LngLatBounds(coordinates[0], coordinates[0])
            );
            map.fitBounds(bounds, { padding: 60, duration: 800, maxZoom: 7 });
          } catch (err) { /* non-fatal — line still drawn even if framing fails */ }
        }

        window.addEventListener('message', (e) => {
          if (!e.data) return;
          if (e.data.type === 'BB_DRAW_ROUTE') drawRoute(e.data.legs);
          else if (e.data.type === 'BB_CLEAR_ROUTE') clearRoute();
        });

        // ── HOSTEL PINS (all pages, including national) ──────────────────
        // Same SVG pin markers everywhere — DOM-based maplibregl.Marker
        // elements, not GL circle layers. This used to be split into a
        // GL-circle path for the national page (for perf with 200+ points)
        // and a DOM-marker path for regional pages, but Geoff wants the
        // same real hostel-pin SVG icon used everywhere, so it's now one
        // path. DOM markers naturally call stopPropagation() on click,
        // which is what actually stops a region polygon underneath a pin
        // from also firing — simpler and more reliable than querying for
        // a pin under the click point from the polygon's own handler.
        // v5.7: where a neighbouring hostel's "More info" goes (a full-path anchor as is, else its region's page + #slug)
        function nbMoreHref(h) {
          const a = h.anchor || '';
          if (a.indexOf('/') !== -1) return a;
          const rk = h.region || (Array.isArray(h.regions) ? h.regions[0] : '');
          const base = (rk && regions[rk] && regions[rk].url) ? String(regions[rk].url).split('#')[0] : '';
          if (!base) return '';
          const i = a.indexOf('#');
          return base + (i !== -1 ? a.slice(i) : (a ? '#' + a : ''));
        }

        function addHostelPin(feature, nb) {
          const h      = feature.properties;
          const coords = feature.geometry.coordinates;
          const html   = nb ? buildPopup(h, nbMoreHref(h)) : buildPopup(h);

          const container = document.createElement('div');
          container.className = 'bb-marker' + (nb ? ' bb-marker--nb' : '');
          container.setAttribute('role','button');
          container.setAttribute('tabindex', nb ? '-1' : '0');
          container.setAttribute('aria-label',`${h.name} — click for details`);

          const icon = document.createElement('img');
          icon.src   = h.icon ? h.icon : h.is_best_overall ? '/assets/icons/hostel-pin-best.svg' : '/assets/icons/hostel-pin.svg';
          icon.className = 'bb-marker-icon';
          icon.alt   = '';
          icon.setAttribute('aria-hidden','true');
          icon.width = 32; icon.height = 32;
          icon.onerror = function() {
            this.style.cssText='width:18px;height:18px;border-radius:50%;background:#bc1d23;border:2px solid #fff;flex-shrink:0;display:block;';
            this.src='';
          };
          container.appendChild(icon);
          markerById[h.id] = container;

          // National view has 200+ pins on screen at once — name labels
          // for every one would be visual noise until zoomed in, so they
          // only show on hover/focus (same CSS as regional pages) rather
          // than changing behaviour here; regional pages have few enough
          // pins that this was already the right call.
          const label = document.createElement('div');
          label.className  = 'bb-marker-label';
          label.textContent = h.name;
          label.setAttribute('aria-hidden','true');
          container.appendChild(label);

          // During select mode (itinerary builder choosing regions), pins
          // yield entirely — no stopPropagation, no popup — so a click on
          // a pin sitting inside a region still reaches that region's
          // polygon handler underneath and toggles its selection.
          const openPopup = e => {
            if (selectModeActive) return;
            if(e) e.stopPropagation();
            track('hostel_marker_click', hostelParams(h, { neighbouring: !!nb }));
            track('hostel_detail_open', hostelParams(h, { source: 'pin', neighbouring: !!nb }));
            showPopup(coords, html, container, h.id);
          };
          container.addEventListener('click', openPopup);
          container.addEventListener('keydown', e => { if(e.key==='Enter'||e.key===' '){e.preventDefault();openPopup(e);} });

          const marker = new maplibregl.Marker({ element:container, anchor:'left' }).setLngLat(coords).addTo(map);
          allMarkers.push({ marker, feature, nb: !!nb });
          if (viewedIds.has(h.id)) paintViewed(container);       // remembered from earlier in this browser session
        }
        features.forEach(f => addHostelPin(f, false));

        // ── NEIGHBOURING REGIONS (v5.7) ──────────────────────────────────
        // A regional page opens showing only its own hostels. The first time the visitor pans the map or zooms out, the
        // other regions' hostels fade in, along with a faint outline and name for each other region. Nothing is fetched:
        // hostels.json already holds every hostel. The pins are built in idle time after the map has loaded (or at once
        // if they are needed sooner), so they are ready the moment the visitor moves.
        const nbRegionKeys = SHOW_NEIGHBOURS
          ? Object.keys(regions).filter(k => k !== REGION && regions[k] && regions[k].geom !== 'LineString' &&
              Array.isArray(regions[k].polygon) && regions[k].polygon.length >= 2)
          : [];
        let nbBuilt = false, nbRevealed = false, nbAuto = true;      // nbAuto: reveal on pan / zoom-out (off once the button has been used)
        const nbBtn = document.getElementById('bb-map-nearby');

        function syncNbBtn() {
          if (!nbBtn) return;
          nbBtn.textContent = nbRevealed ? 'Hide nearby regions' : 'Show nearby regions';
          nbBtn.setAttribute('aria-pressed', nbRevealed ? 'true' : 'false');
          nbBtn.setAttribute('aria-label', nbRevealed ? 'Hide hostels from nearby regions' : 'Show hostels from nearby regions');
        }

        function hideOutline(key) {
          if (!map.getLayer(`region-fill-${key}`)) return;
          map.setPaintProperty(`region-fill-${key}`, 'fill-opacity', 0);
          map.setPaintProperty(`region-line-${key}`, 'line-width', 0);
          if (map.getLayer(`region-label-${key}`)) map.setPaintProperty(`region-label-${key}`, 'text-opacity', 0);
        }

        // the region's own colours, just fainter and thinner than this page's own region
        function quietOutline(key) {
          const r = regions[key];
          if (!r || !map.getLayer(`region-fill-${key}`)) return;
          const base = r.fillOpacity !== undefined ? r.fillOpacity : 0.25;
          map.setPaintProperty(`region-fill-${key}`, 'fill-color', r.color || BRAND_RED);
          map.setPaintProperty(`region-fill-${key}`, 'fill-opacity', Math.min(base, 0.12));
          map.setPaintProperty(`region-line-${key}`, 'line-color', r.lineColor || r.color || BRAND_RED);
          map.setPaintProperty(`region-line-${key}`, 'line-width', 1.5);
          map.setPaintProperty(`region-line-${key}`, 'line-opacity', 0.55);
          if (map.getLayer(`region-label-${key}`)) map.setPaintProperty(`region-label-${key}`, 'text-opacity', 1);
        }

        function buildNeighbourPins() {
          if (nbBuilt) return;
          nbBuilt = true;
          const keys = normKeys(activeFilter);
          nbFeatures.forEach(f => {
            addHostelPin(f, true);
            const m = allMarkers[allMarkers.length - 1];
            // join in with whatever the map is doing right now: the active filter, and the itinerary builder's select mode
            const show = !selectModeActive && matchesAll(f.properties, keys);
            m.marker.getElement().style.display = show ? '' : 'none';
            if (nbRevealed) m.marker.getElement().classList.add('bb-nb-on');
          });
        }

        function revealNeighbours() {
          if (nbRevealed || !SHOW_NEIGHBOURS || selectModeActive) return;     // v5.9: the builder owns the outlines while select mode is on
          nbRevealed = true;
          syncNbBtn();
          buildNeighbourPins();
          nbRegionKeys.forEach(k => { drawRegionPolygon(k, true); hideOutline(k); });
          // two frames later, so the browser has painted the hidden state first and the fade really plays
          requestAnimationFrame(() => requestAnimationFrame(() => {
            allMarkers.forEach(m => { if (m.nb) m.marker.getElement().classList.add('bb-nb-on'); });
            if (!selectModeActive) nbRegionKeys.forEach(quietOutline);
          }));
        }

        function hideNeighbours() {
          if (!nbRevealed) return;
          nbRevealed = false;
          syncNbBtn();
          allMarkers.forEach(m => { if (m.nb) m.marker.getElement().classList.remove('bb-nb-on'); });
          nbRegionKeys.forEach(hideOutline);
        }

        if (SHOW_NEIGHBOURS && (nbFeatures.length || nbRegionKeys.length)) {
          // build the pins quietly once the map has settled
          map.once('idle', () => {
            const later = window.requestIdleCallback || (fn => setTimeout(fn, 300));
            later(buildNeighbourPins, { timeout: 3000 });
          });

          // Reveal on the visitor's own pan or zoom-out. Moves started by the page itself (a "find on map" fly-to, "My Location",
          // the itinerary builder) carry no originalEvent and do not count. Zooming in does not count either.
          let nbUserMove = false, nbStartZoom = 0, nbStartCentre = null;
          map.on('movestart', (e) => {
            if (nbRevealed || !nbAuto || !e || !e.originalEvent) return;
            nbUserMove = true; nbStartZoom = map.getZoom(); nbStartCentre = map.getCenter();
          });
          map.on('move', () => {
            if (!nbUserMove || nbRevealed || !nbAuto) return;
            const z = map.getZoom();
            if (z < nbStartZoom - 0.1) { revealNeighbours(); return; }
            if (z <= nbStartZoom + 0.1) {                          // not zooming in: a pan of more than ~30px counts
              const a = map.project(nbStartCentre), b = map.project(map.getCenter());
              if (Math.hypot(a.x - b.x, a.y - b.y) > 30) revealNeighbours();
            }
          });
          map.on('moveend', () => { nbUserMove = false; });
        }

        // "Show nearby regions" button: only on regional pages that actually have neighbours
        if (nbBtn) {
          if (!(SHOW_NEIGHBOURS && nbFeatures.length)) {
            if (nbBtn.parentNode) nbBtn.parentNode.removeChild(nbBtn);
          } else {
            // sits under the last of the other left-hand buttons (36px apart); "My Location" supplies the text settings, as the Satellite button does
            const stacked = ['bb-map-toggle', 'bb-map-locate', 'bb-map-sat'].filter(id => document.getElementById(id)).length;
            nbBtn.style.top = (10 + 36 * stacked) + 'px';
            const locBtn = document.getElementById('bb-map-locate');
            if (locBtn) {
              const cs = getComputedStyle(locBtn);
              [['color', cs.color], ['font-family', cs.fontFamily], ['font-size', cs.fontSize], ['font-weight', cs.fontWeight]]
                .forEach(([prop, val]) => nbBtn.style.setProperty(prop, val, 'important'));
              nbBtn.style.setProperty('-webkit-text-fill-color', cs.color, 'important');
              nbBtn.style.setProperty('opacity', '1', 'important');
            }
            nbBtn.style.display = '';
            syncNbBtn();
            nbBtn.addEventListener('click', () => {
              nbAuto = false;                                   // the visitor is now in charge: no more automatic reveal
              if (nbRevealed) { hideNeighbours(); return; }
              revealNeighbours();
              // the neighbours are usually just off the edge of the first view, so ease out a little to show them
              map.easeTo({ zoom: Math.max(map.getZoom() - 1.5, 5), duration: 900 });
            });
          }
        }

        // Inline style loads near-synchronously so MapLibre may not
        // schedule a render frame after all markers/layers are added.
        // triggerRepaint() ensures everything is visible without needing
        // a click or pan to force the first draw.
        map.triggerRepaint();

      }, err => { console.error('BB map error:',err); showOffline(err); });   // end of the map + data handler (a data download that fails ends here)

    } catch (err) { console.error('BB map error:',err); showOffline(err); }
  }

})();