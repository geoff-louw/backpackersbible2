(function(){
var B='/australia/assets/data/',maps=[],ready;
function el(t,a){var e=document.createElement(t);for(var k in a)e[k]=a[k];return e}
var BRAND_RED='#bc1d23';
document.head.appendChild(el('style',{textContent:"\n    .bb-marker { display:flex;align-items:center;cursor:pointer;filter:drop-shadow(0 1px 2px rgba(0,0,0,0.15)); }\n    .bb-marker-icon { width:32px;height:32px;display:block;flex-shrink:0; }\n    /* The name sits beside the pin without taking any room of its own (position:absolute), so the pin's clickable and hoverable\n       area is the icon alone; the name shows on mouse-over of the icon and can never be clicked or block a neighbouring pin. */\n    .bb-marker-label {\n      position:absolute;left:100%;top:50%;transform:translateY(-50%);\n      margin-left:8px;background:#fff;padding:2px 8px;border-radius:4px;\n      border:1px solid #FFD700;font-family:'Century Gothic',sans-serif;\n      font-size:11px;font-weight:bold;color:#333;white-space:nowrap;\n      box-shadow:2px 2px 5px rgba(0,0,0,0.1);\n      opacity:0;pointer-events:none;transition:opacity 0.25s ease-in-out;\n    }\n    .bb-marker:hover .bb-marker-label,\n    .bb-marker:focus-within .bb-marker-label { opacity:1; }\n    .bb-region-marker {\n      display:none;align-items:center;cursor:pointer;gap:8px;\n      filter:drop-shadow(0 3px 4px rgba(0,0,0,0.3));\n    }\n    .bb-region-marker.is-visible { display:flex; }\n    .bb-region-marker-dot {\n      width:22px;height:22px;border-radius:50%;flex-shrink:0;\n      background:#bc1d23;border:3px solid #fff;box-sizing:border-box;\n      transition:background 0.15s,border-color 0.15s;\n    }\n    .bb-region-marker.is-selected .bb-region-marker-dot,\n    .bb-region-marker.is-current .bb-region-marker-dot { background:#bc1d23; }\n    .bb-region-marker:not(.is-selected):not(.is-current) .bb-region-marker-dot { background:#666; }\n    .bb-region-marker-label {\n      background:#fff;padding:2px 8px;border-radius:4px;\n      border:1px solid #FFD700;font-family:'Century Gothic',sans-serif;\n      font-size:11px;font-weight:bold;color:#333;white-space:nowrap;\n      box-shadow:2px 2px 5px rgba(0,0,0,0.1);\n    }\n    .bb-region-marker:hover .bb-region-marker-dot,\n    .bb-region-marker:focus-visible .bb-region-marker-dot { outline:3px solid #FFD700;outline-offset:1px; }\n    .bb-route-stage {\n      width:26px;height:26px;border-radius:50%;\n      background:#bc1d23;color:#fff;border:2px solid #fff;\n      display:flex;align-items:center;justify-content:center;\n      font-family:'Century Gothic',sans-serif;font-size:13px;font-weight:bold;\n      cursor:pointer;box-shadow:0 2px 6px rgba(0,0,0,0.4);\n    }\n    .bb-route-stage:hover,\n    .bb-route-stage:focus { outline:3px solid #FFD700;outline-offset:1px; }\n    .maplibregl-popup { opacity:0;transition:opacity 0.4s ease-in-out;pointer-events:none; }\n    .maplibregl-popup.bb-fade-in { opacity:1;pointer-events:auto; }\n    .bb-popup { width:320px;font-family:'Century Gothic',sans-serif;font-size:13px;color:#333;overflow-wrap:break-word;word-break:break-word;box-sizing:border-box; }\n    .bb-popup h3 { margin:0 0 8px;font-size:16px;color:#bc1d23;border-bottom:1px solid #eee;padding-bottom:6px;line-height:1.3; }\n    .bb-popup-field { margin:3px 0;line-height:1.5; }\n    .bb-popup-field b { color:#555; }\n    .bb-popup-field a { color:#333;text-decoration:none; }\n    .bb-popup-field a:hover { text-decoration:underline; }\n    .bb-popup hr { border:none;border-top:1px solid #eee;margin:6px 0; }\n    .bb-popup-info { margin:4px 0;line-height:1.5;color:#444; }\n    .bb-popup-more { color:#bc1d23;font-weight:bold;text-decoration:none; }\n    .bb-popup-more:hover { text-decoration:underline; }\n    .bb-popup-btns { display:flex;flex-direction:column;gap:5px;margin-top:8px; }\n    .bb-popup-btn { display:block;width:100%;text-align:center;text-decoration:none;padding:8px 6px;border-radius:4px;font-family:'Century Gothic',sans-serif;font-size:13px;font-weight:bold;color:#fff;box-sizing:border-box; }\n    .bb-popup-btn:hover { opacity:0.88; }\n    .bb-btn-booking { background:#003580; }\n    .bb-btn-hostelworld { background:#f37022; }\n    .bb-region-tags { display:flex;flex-wrap:wrap;gap:5px;margin:6px 0; }\n    .bb-region-tag {\n      background:#FFD700;color:#333;font-weight:bold;font-size:10px;\n      padding:3px 8px;border-radius:10px;line-height:1.3;white-space:nowrap;\n    }\n    #bb-map-toggle:hover, #bb-map-sat:hover, #bb-map-nearby:hover { background:#fff9d6; }\n    #bb-map-nearby[aria-pressed=\"true\"] { background:#fff9d6; }\n    #bb-map-sat, #bb-map-sat:disabled { color:#333 !important;-webkit-text-fill-color:#333;opacity:1 !important; }\n    #bb-map-sat:disabled { cursor:not-allowed; }\n    #bb-map-sat[aria-pressed=\"true\"] { background:#fff9d6; }\n    .bbr-map:focus { outline:3px solid #FFD700;outline-offset:2px; }\n    #bb-map-zoom-hint {\n      position:absolute;top:50%;left:50%;z-index:20;\n      transform:translate(-50%,-50%);\n      display:flex;flex-direction:column;align-items:center;gap:6px;\n      box-sizing:border-box;max-width:calc(100% - 32px);padding:15px 20px;\n      border-radius:6px;background:rgba(25,25,25,0.88);color:#fff;\n      font-family:'Century Gothic',sans-serif;text-align:center;\n      box-shadow:0 2px 12px rgba(0,0,0,0.3);\n      opacity:0;visibility:hidden;pointer-events:none;\n      transition:opacity 0.2s ease,visibility 0.2s ease;\n    }\n    #bb-map-zoom-hint.bb-zoom-hint-visible { opacity:1;visibility:visible; }\n    #bb-map-zoom-hint strong { font-size:13px;font-weight:bold; }\n    #bb-map-zoom-hint span { color:#FFD700;font-size:16px;font-weight:bold;white-space:nowrap; }\n    #bb-map-zoom-hint small { font-size:11px;color:#ddd; }\n    @media (prefers-reduced-motion:reduce) { #bb-map-zoom-hint { transition:none; } }\n\n    /* v3 — a hovered / focused / selected pin rises above its neighbours so its name is never hidden */\n    .maplibregl-marker.bb-marker:hover,\n    .maplibregl-marker.bb-marker:focus-within,\n    .maplibregl-marker.bb-marker.bb-marker--active { z-index:1000 !important; }\n    .maplibregl-popup { z-index:1100; }\n    .bb-popup { max-height:var(--bb-popup-max,420px);overflow-y:auto;overscroll-behavior:contain;padding-right:4px; }\n    /* Desktop popups are square (height = width, set by --bb-pop-side) and the write-up scrolls inside them. */\n    .maplibregl-popup-content { box-sizing:border-box;width:var(--bb-pop-side,340px);height:var(--bb-pop-side,340px);overflow:hidden; }\n    .maplibregl-popup-content .bb-popup { width:auto;height:100%;max-height:none;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:#b5b5b5 #eeeeee; }\n    .maplibregl-popup-content .bb-popup::-webkit-scrollbar { width:8px; }\n    .maplibregl-popup-content .bb-popup::-webkit-scrollbar-track { background:#eeeeee;border-radius:4px; }\n    .maplibregl-popup-content .bb-popup::-webkit-scrollbar-thumb { background:#b5b5b5;border-radius:4px; }\n    .bb-popup-btns { margin:8px 0 6px; }\n\n    /* v3 — mobile bottom sheets (replace popups at <= 768px). Several can be open at once: the newest sits at\n       the bottom and earlier ones peek out above it as 44px strips; together they fill the lower half of the screen. */\n    .bb-sheet {\n      position:fixed;left:0;right:0;bottom:0;z-index:10000;box-sizing:border-box;\n      height:calc(50vh - var(--bb-strips,0) * 44px);height:calc(50dvh - var(--bb-strips,0) * 44px);\n      display:flex;flex-direction:column;background:#fff;border-radius:16px 16px 0 0;\n      box-shadow:0 -6px 22px rgba(0,0,0,0.30);font-family:'Century Gothic',sans-serif;color:#333;\n      transform:translateY(110%);visibility:hidden;\n      transition:transform 0.6s cubic-bezier(0.22,0.61,0.36,1),bottom 0.5s ease,height 0.5s ease,visibility 0s linear 0.6s;\n    }\n    .bb-sheet.is-open { transform:translateY(0);visibility:visible;transition:transform 0.6s cubic-bezier(0.22,0.61,0.36,1),bottom 0.5s ease,height 0.5s ease,visibility 0s; }\n    .bb-sheet:focus { outline:none; }\n    .bb-sheet-head { flex:0 0 44px;height:44px;position:relative;display:flex;align-items:center;gap:4px;padding:0 2px 0 14px;touch-action:none; }\n    .bb-sheet-grip { position:absolute;top:6px;left:50%;margin-left:-22px;width:44px;height:5px;border-radius:3px;background:#ccc; }\n    .bb-sheet-title {\n      flex:1 1 auto;min-width:0;border:0;background:transparent;text-align:left;cursor:pointer;\n      font:700 14px 'Century Gothic',sans-serif;color:#670000;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;\n      padding:0;height:44px;visibility:hidden;\n    }\n    .bb-sheet-closeall {\n      display:none;border:0;background:transparent;cursor:pointer;height:44px;padding:8px 8px 0;\n      font:700 13px 'Century Gothic',sans-serif;color:#005F8A;\n    }\n    .bb-sheet-close {\n      flex:0 0 44px;width:44px;height:44px;border:0;background:transparent;\n      font-size:30px;line-height:1;color:#555;cursor:pointer;padding:0;\n    }\n    .bb-sheet-close:focus-visible,.bb-sheet-closeall:focus-visible,.bb-sheet-title:focus-visible { outline:3px solid #FFD700;outline-offset:-3px; }\n    .bb-sheet.is-front.has-others .bb-sheet-closeall { display:block; }\n    .bb-sheet:not(.is-front) .bb-sheet-title { visibility:visible; }\n    .bb-sheet:not(.is-front) .bb-sheet-grip { display:none; }\n    .bb-sheet:not(.is-front) .bb-sheet-head { border-bottom:1px solid #eee; }\n    .bb-sheet:not(.is-front) .bb-sheet-body { visibility:hidden; }\n    .bb-sheet-body {\n      flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;\n      padding:0 18px calc(18px + env(safe-area-inset-bottom,0px));\n    }\n    .bb-sheet .bb-popup { width:auto;max-width:none;max-height:none;overflow:visible;font-size:15px;padding:0; }\n    .bb-sheet .bb-popup h3 { font-size:20px;margin-top:0; }\n    .bb-sheet .bb-popup-field { margin:6px 0; }\n    .bb-sheet .bb-popup-field a { display:inline-block;padding:3px 0; }\n    .bb-sheet .bb-popup-btns { gap:8px; }\n    .bb-sheet .bb-popup-btn { font-size:15px;padding:13px 6px; }\n    .bb-sheet .bb-popup-more { display:inline-block;padding:4px 0; }\n    @media (prefers-reduced-motion:reduce) { .bb-sheet,.bb-sheet.is-open { transition:none; } }\n\n    /* v4 — full-screen map on touch devices (the wrapper itself goes fixed; the page's filter bar is pinned above it) */\n    html.bb-map-locked, html.bb-map-locked body { overflow:hidden !important; overscroll-behavior:none; }\n    .bbr-map.bb-map--full {\n      position:fixed !important;left:0 !important;right:0 !important;bottom:0 !important;\n      width:auto !important;height:auto !important;max-height:none !important;min-height:0 !important;\n      margin:0 !important;border-radius:0 !important;z-index:9990 !important;\n    }\n    html.bb-map-locked .map-filter-bar {\n      position:fixed !important;top:0 !important;left:0 !important;right:0 !important;\n      width:auto !important;max-width:none !important;margin:0 !important;z-index:9999 !important;\n      box-sizing:border-box;border-top:env(safe-area-inset-top,0px) solid #000;\n      box-shadow:0 2px 8px rgba(0,0,0,0.35);\n    }\n    /* the map shell is its own stacking context (isolation:isolate) and the site header is z-index 9999, so the shell\n       must be lifted above the header while open; sheets (10000+) still sit above the map */\n    html.bb-map-locked .sa-hostel-map-shell { z-index:9999 !important; }\n    html.bb-map-locked #site-header { visibility:hidden; }\n    #bb-map-close { display:none; }\n    .bbr-map.bb-map--full #bb-map-close {\n      display:flex;align-items:center;justify-content:center;position:absolute;top:10px;right:10px;z-index:10;\n      width:36px;height:36px;padding:0;background:#fff;border:0;border-radius:50%;\n      font-size:0;line-height:0;color:#333;cursor:pointer;box-shadow:0 0 0 2px rgba(0,0,0,0.1);\n    }\n    /* the x is drawn as two bars (not a text glyph), so it is centred exactly whatever the font does */\n    .bbr-map.bb-map--full #bb-map-close::before,\n    .bbr-map.bb-map--full #bb-map-close::after {\n      content:\"\";position:absolute;left:50%;top:50%;width:16px;height:2px;margin:-1px 0 0 -8px;\n      background:#333;border-radius:1px;\n    }\n    .bbr-map.bb-map--full #bb-map-close::before { transform:rotate(45deg); }\n    .bbr-map.bb-map--full #bb-map-close::after  { transform:rotate(-45deg); }\n    #bb-map-close:focus-visible { outline:3px solid #ffd400;outline-offset:2px; }\n    .bbr-map.bb-map--full .maplibregl-ctrl-top-right { top:44px; }\n\n    /* v5.7 — pins from neighbouring regions: present from the start but invisible and untouchable until revealed */\n    .maplibregl-marker.bb-marker { z-index:1; }\n    .maplibregl-marker.bb-marker.bb-marker--nb { z-index:0;opacity:0;visibility:hidden;pointer-events:none;transition:opacity 0.45s ease,visibility 0s linear 0.45s; }\n    .maplibregl-marker.bb-marker.bb-marker--nb.bb-nb-on { opacity:1;visibility:visible;pointer-events:auto;transition:opacity 0.45s ease,visibility 0s; }\n    @media (prefers-reduced-motion:reduce) { .maplibregl-marker.bb-marker.bb-marker--nb,.maplibregl-marker.bb-marker.bb-marker--nb.bb-nb-on { transition:none; } }\n\n    /* v3 — pins whose details have been opened turn sky blue and show a small tick */\n    .bb-marker--viewed::after {\n      content:\"\";position:absolute;left:20px;top:-4px;width:11px;height:11px;border-radius:50%;\n      background:#2FA4E7 url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 10 10'%3E%3Cpath d='M2 5.2l2 2 4-4.4' fill='none' stroke='white' stroke-width='1.7' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E\") center/9px no-repeat;\n      border:2px solid #fff;pointer-events:none;\n    }\n  .bb-locate-dot {\n            width: 18px; height: 18px;\n            border-radius: 50%;\n            background: #2979ff;\n            border: 2px solid #ffffff;\n            box-shadow: 0 0 0 rgba(41,121,255,0.5);\n            animation: bb-locate-pulse 2s ease-out infinite;\n          }.bbr-map .bb-popup-field a,.bb-popup a{cursor:pointer}.bbr-map img.bb-marker-icon{width:24px!important;height:24px!important}.bbr-panel{position:absolute;left:10px;bottom:30px;width:300px;max-width:calc(100% - 20px);max-height:65%;display:flex;flex-direction:column;background:#fff;color:#000;border-radius:8px;box-shadow:0 2px 10px rgba(0,0,0,.3);z-index:6;font-size:13px}.bbr-panel-head{border:0;background:#670000;color:#fff;font:700 13px sans-serif;text-align:left;padding:10px 12px;border-radius:8px;cursor:pointer}.bbr-panel-body{overflow:auto;padding:10px 12px}.bbr-panel-body p,.bbr-panel-body ul{margin:0 0 8px!important}@media(max-width:767px){.bbr-panel{max-height:45%}}.bbr-seen{filter:hue-rotate(230deg)}.bbr-tag{background:#fff;color:#000;border:2px solid #670000;border-radius:4px;padding:2px 6px;font:700 11px sans-serif;white-space:nowrap;cursor:pointer}.bbr-map button.bbr-day{width:24px!important;height:24px!important;min-width:24px;min-height:24px;box-sizing:border-box;border:0;padding:0;border-radius:50%;cursor:pointer;background:#d40000 url(/assets/icons/pin-red.svg) center/100% 100% no-repeat;color:#fff;font:700 12px/24px \"Century Gothic\",sans-serif;text-align:center;filter:drop-shadow(0 1px 2px rgba(0,0,0,.3))}.bbr-day--rest{background-color:#ffb200;background-image:url(/assets/icons/pin-yellow.svg);color:#000}"}));
function telDigits(p) {
    const d = (p || '').replace(/\D/g, '');
    return ((p || '').trim().startsWith('+') || d.length >= 11) ? '+' + d : d;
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
function isThisPage(url) {
    try {
      const norm = p => p.replace(/\/index\.html$/, '/').replace(/\.html$/, '').replace(/\/+$/, '');
      return norm(new URL(url, window.location.href).pathname) === norm(window.location.pathname);
    } catch (e) { return false; }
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
const FILTER_THRESHOLD = 7;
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
function phone(){return matchMedia('(max-width:767px)').matches}
function esc(t){return String(t||'').replace(/[&<>"]/g,function(c){return '&#'+c.charCodeAt(0)+';'})}
function load(){return ready||(ready=new Promise(function(ok,no){
 document.head.appendChild(el('link',{rel:'stylesheet',href:'https://unpkg.com/maplibre-gl@4.1.3/dist/maplibre-gl.css'}));
 if(window.maplibregl)return ok();var s=el('script',{src:'https://unpkg.com/maplibre-gl@4.1.3/dist/maplibre-gl.js',onload:ok,onerror:no});document.head.appendChild(s)
}).then(function(){return Promise.all(['itineraries.json?v=2','hostels.json','regions.json','work.json'].map(function(f){return fetch(B+f).then(function(r){return r.json()})}))}))}
function stack(m){var n=m.sheets.length;document.documentElement.style.setProperty('--bb-strips',Math.max(0,n-1));m.sheets.forEach(function(x,i){x.style.height=x.style.maxHeight='';x.style.bottom=((n-1-i)*44)+'px';x.style.zIndex=10000+i;x.classList.toggle('is-front',i===n-1);x.classList.toggle('has-others',n>1)})}
function close(m){if(m.p){m.p.remove();m.p=null}(m.sheets||[]).forEach(function(s){s.remove()});m.sheets=[];document.documentElement.style.setProperty('--bb-strips',0)}
function pop(m,c,h){if(m.p){m.p.remove();m.p=null}if(!phone())close(m);if(m.panel)m.panel.set(false);
 if(h.indexOf('class="bb-popup"')<0)h='<div class="bb-popup">'+h+'</div>';
 if(phone()){var s=el('div',{className:'bb-sheet is-front'});s.setAttribute('role','dialog');
  s.innerHTML='<div class="bb-sheet-head"><div class="bb-sheet-grip" aria-hidden="true"></div><button type="button" class="bb-sheet-title"></button><button type="button" class="bb-sheet-close" aria-label="Close">&times;</button></div><div class="bb-sheet-body">'+h+'</div>';
  var drop=function(){s.remove();m.sheets=m.sheets.filter(function(x){return x!==s});stack(m)};
  s.querySelector('.bb-sheet-close').onclick=drop;
  var all=el('button',{type:'button',textContent:'Close all'});all.className='bb-sheet-closeall';var ti=s.querySelector('.bb-sheet-title'),h3=s.querySelector('h3');ti.textContent=h3?h3.textContent:'';ti.onclick=function(){m.sheets=m.sheets.filter(function(x){return x!==s}).concat(s);stack(m)};all.onclick=function(){close(m)};s.firstChild.insertBefore(all,s.firstChild.lastChild);
  var y=null,head=s.firstChild;head.addEventListener('touchstart',function(ev){y=ev.touches[0].clientY},{passive:true});head.addEventListener('touchend',function(ev){if(y!==null&&ev.changedTouches[0].clientY-y>80)drop();y=null});
  m.box.appendChild(s);m.sheets=(m.sheets||[]).concat(s);if(m.sheets.length>5)m.sheets.shift().remove();stack(m);requestAnimationFrame(function(){requestAnimationFrame(function(){s.classList.add('is-open')})});return}
 m.box.style.setProperty('--bb-popup-max','420px');
 m.p=new maplibregl.Popup({focusAfterOpen:false,offset:18,closeButton:false,maxWidth:'none',className:'bb-fade-in'}).setLngLat(c).setHTML(h).addTo(m.map);
 setTimeout(function(){var r=m.p&&m.p.getElement();if(!r)return;var a=r.getBoundingClientRect(),w=m.map.getContainer().getBoundingClientRect(),dy=a.top<w.top+8?a.top-w.top-8:a.bottom>w.bottom-8?a.bottom-w.bottom+8:0,dx=a.left<w.left+8?a.left-w.left-8:a.right>w.right-8?a.right-w.right+8:0;if(dx||dy)m.map.panBy([dx,dy])},60)}
function hostel(p){return buildPopup(p)}
function controls(m){
 var css="position:absolute;left:10px;z-index:10;background:#fff;border:0;border-radius:4px;padding:8.5px 12px;font-family:'Century Gothic',sans-serif;font-size:11px;font-weight:bold;color:#333;cursor:pointer;box-shadow:0 0 0 2px rgba(0,0,0,0.1);";
 function btn(t,top,label){var x=el('button',{type:'button',textContent:t});x.style.cssText=css+'top:'+top+'px';x.setAttribute('aria-label',label);m.box.appendChild(x);return x}
 var touch=matchMedia('(pointer:coarse)').matches,me;
 if(touch&&navigator.geolocation){var l=btn('My Location',10,'Show my location on the map');l.onclick=function(){l.textContent='Locating…';l.disabled=true;
  var done=function(){l.textContent='My Location';l.disabled=false};
  navigator.geolocation.getCurrentPosition(function(p){var c=[p.coords.longitude,p.coords.latitude];if(me)me.remove();var d=el('div',{className:'bb-locate-dot'});d.setAttribute('aria-label','Your location');me=new maplibregl.Marker({element:d}).setLngLat(c).addTo(m.map);
   if(c[0]>112&&c[0]<154&&c[1]>-44&&c[1]<-10)m.map.flyTo({center:c,zoom:Math.max(m.map.getZoom(),10)});done()},function(err){done();if(err.code!==1)alert('Could not get your location. Please check your device settings.')},{timeout:10000,maximumAge:60000})}}
 var sat=btn('Satellite',touch?46:10,'Switch map to satellite imagery'),on=false,changed=[];sat.setAttribute('aria-pressed','false');
 var base=m.map.getStyle().layers.filter(function(y){return !m.routes.some(function(r){return r.id===y.id})&&y.id.indexOf('rg-')});
 sat.onclick=function(){on=!on;sat.setAttribute('aria-pressed',on);sat.style.background=on?'#fff9d6':'#fff';
  if(on){m.map.addSource('esri',{type:'raster',tileSize:256,maxzoom:19,attribution:'Tiles © Esri',tiles:['https://ibasemaps-api.arcgis.com/arcgis/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}?token=AAPTamFHVrEf9zxt8n1GPoheQBg..bZv3-QfiJifUiQeQyM3pXO47eztKbb95jfxtBtNJzl319gr4-Qv_NmXKOOXFf8ChUYYi4lQviyIz1wk3Rpa69Pb2iltlAFf1MU5_iDbiqXIeRP7sUB3raC3mivce3axukBeoiuKssKI2rvflMzNf5GK47nOPgPlwsKPoEPYZZlLUCxOBw3k9nZFYiHkv57Dm7SRYAlRm612dJDve7isWPk6eJ77s5fU1wtpNRtsaTzRbbT4lgsEsG2ElAT1_TZLPnMqZ']});
   var f=base.find(function(y){return y.type==='line'||y.type==='symbol'});m.map.addLayer({id:'esri',type:'raster',source:'esri'},f&&f.id);
   base.forEach(function(y){var p=y.type==='fill'?'fill-opacity':y.type==='background'?'background-opacity':y.type==='line'&&m.map.getPaintProperty(y.id,'line-dasharray')?'line-opacity':0;if(p){changed.push([y.id,p,m.map.getPaintProperty(y.id,p)]);m.map.setPaintProperty(y.id,p,0)}})}
  else{m.map.removeLayer('esri');m.map.removeSource('esri');while(changed.length){var c=changed.pop();m.map.setPaintProperty(c[0],c[1],c[2])}}}}
function title(r){return '<h3><a class="blue-link" href="#'+r.id+'" data-go="'+r.id+'">'+esc(r.name)+' (whole route)</a></h3>'}
function top2(m,d){var f=function(x){return parseFloat(x.properties.googleRating||x.properties.rating)||0};
 var l=m.hostels.filter(function(x){var c=x.geometry.coordinates;return f(x)&&Math.hypot(c[0]-d.c[0],c[1]-d.c[1])<.15}).sort(function(a,b){return f(b)-f(a)}).slice(0,2);
 return (l.length?'Top rated: '+l.map(function(x){return '<a href="#route-map" data-hostel="'+x.properties.id+'">'+esc(x.properties.name)+'</a> ('+f(x)+'/5)'}).join(' and ')+', or ':'')+'<a href="#route-map" data-hostel="'+d.h+'">find hostel on map</a>'}
function segment(r,p){
 if(r.kml){var k=Math.cos(p.lat*Math.PI/180),n=0,at=0,low=1e9;r.line.forEach(function(l){l.forEach(function(q){var z=Math.hypot((q[0]-p.lng)*k,q[1]-p.lat);if(z<low){low=z;at=n}n++})});
  var j=r.days.findIndex(function(d){return d.km&&d.i>=at});if(j<0)j=r.days.length-1;return [r.days[j],r.days[Math.max(0,j-1)].place]}var best=r.days[0],from=best.place,min=1e9,k=Math.cos(p.lat*Math.PI/180);
 for(var i=1;i<r.days.length;i++){var a=r.days[i-1].c,b=r.days[i].c,x=(b[0]-a[0])*k,y=b[1]-a[1],l=x*x+y*y;if(!l)continue;
  var t=Math.max(0,Math.min(1,((p.lng-a[0])*k*x+(p.lat-a[1])*y)/l)),q=Math.hypot((p.lng-a[0])*k-t*x,p.lat-a[1]-t*y);if(q<min){min=q;best=r.days[i];from=r.days[i-1].place}}
 return [best,from]}
function day(r,d,m,from){
 var sofar=r.days.reduce(function(s,x){return x.n<=d.n?s+x.km:s},0),first=r.days.filter(function(x){return x.place===d.place&&x.about})[0];
 d=Object.assign({},d,{about:d.about||(first&&first.about)||''});var money=function(x){return 'A$'+x+' (€'+Math.round(x*.6)+')'},where=!d.h?'campsite or motel':r.id==='accessible-australia'?'<a href="#route-map" data-hostel="'+d.h+'">find hostel on map</a>':top2(m,d);
 return '<h3>Day '+d.n+': '+(from&&from!==d.place?esc(from)+' to ':'')+esc(d.place)+'</h3><p><a class="blue-link" href="#'+r.id+'" data-go="'+r.id+'">See the entire '+esc(r.name)+' itinerary</a></p><p>'+esc(d.act)+'</p><p>'+esc(d.about)+'</p><p><strong>Distance:</strong> '+d.km+' km (total so far: '+sofar.toLocaleString('en-GB')+' km)</p><p><strong>Cost before transport:</strong> '+money(d.cost)+', running total '+money(d.run)+'</p><p><strong>Stay:</strong> '+where+'</p>'}
var STATES=['new-south-wales','victoria','queensland','south-australia','western-australia','tasmania','northern-territory','east-coast'];
function inside(p,poly){for(var i=0,k=poly.length-1,c=false;i<poly.length;k=i++){var a=poly[i],b=poly[k];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])c=!c}return c}
function through(r,g){var flies=!r.kml&&/^(accessible-australia|flashpacker|road-less-travelled)$/.test(r.id),pts=r.kml?[].concat.apply([],r.line):[];
 r.days.forEach(function(d,i){pts.push(d.c);var a=i&&r.days[i-1].c;if(a&&!flies&&!r.kml)for(var t=1;t<20;t++)pts.push([a[0]+(d.c[0]-a[0])*t/20,a[1]+(d.c[1]-a[1])*t/20])});
 return pts.some(function(p){return g.geom==='LineString'?g.polygon.some(function(q){return Math.hypot(q[0]-p[0],q[1]-p[1])<.3}):inside(p,g.polygon)||g.polygon.some(function(q){return Math.hypot(q[0]-p[0],q[1]-p[1])<.25})})}
function regions(m,all){var font=['Noto Sans Regular'];(m.map.getStyle().layers||[]).some(function(l){var f=l.layout&&l.layout['text-font'];if(Array.isArray(f)&&typeof f[0]==='string'&&f[0].indexOf(' ')>0){font=f;return true}return false});m.regions=Object.keys(all).filter(function(k){var g=all[k];return g.polygon&&g.polygon.length>1}).sort(function(a,b){return (STATES.indexOf(b)>-1)-(STATES.indexOf(a)>-1)}).map(function(k){
 var g=all[k],line=g.geom==='LineString',pts=g.polygon.slice(),ids=['rg-line-'+k,'rg-name-'+k],col=g.lineColor||g.color||'#bc1d23',mid=pts[pts.length>>1];
 if(!line){pts.push(pts[0]);mid=[0,1].map(function(i){return g.polygon.reduce(function(s,p){return s+p[i]},0)/g.polygon.length})}
 m.map.addSource('rg-'+k,{type:'geojson',data:{type:'Feature',geometry:line?{type:'LineString',coordinates:g.polygon}:{type:'Polygon',coordinates:[pts]}}});
 if(!line){ids.push('rg-fill-'+k);m.map.addLayer({id:'rg-fill-'+k,type:'fill',source:'rg-'+k,paint:{'fill-color':g.color||col,'fill-opacity':g.fillOpacity===undefined?.25:g.fillOpacity}})}
 m.map.addLayer({id:ids[0],type:'line',source:'rg-'+k,paint:{'line-color':col,'line-width':line?4:2,'line-opacity':.8}});
 m.map.addSource('rg-at-'+k,{type:'geojson',data:{type:'Feature',geometry:{type:'Point',coordinates:mid}}});
 m.map.addLayer({id:ids[1],type:'symbol',source:'rg-at-'+k,layout:{'text-field':g.name,'text-font':font,'text-allow-overlap':false,'text-size':12,'text-max-width':8},paint:{'text-color':'#fff','text-halo-color':'rgba(0,0,0,0.65)','text-halo-width':2}});
 if(!line)m.map.on('click','rg-fill-'+k,function(e){var ids=m.routes.map(function(r){return r.id});if(e.point&&m.map.queryRenderedFeatures(e.point,{layers:ids}).length)return;var top=e.point&&m.map.queryRenderedFeatures(e.point,{layers:m.regions.map(function(x){return x.ids[2]}).filter(function(l){return l&&m.map.getLayer(l)})})[0];if(top&&top.layer.id!=='rg-fill-'+k)return;pop(m,e.lngLat,buildRegionPopup(g))});
 return {g:g,ids:ids,state:STATES.indexOf(k)>-1}})}
function states(m){m.regions.forEach(function(x){if(x.state)x.ids.forEach(function(l){m.map.setLayoutProperty(l,'visibility','visible')})})}
function panel(m,r){
 if(phone()){pop(m,null,'<h3>'+esc(r.name)+': start</h3>'+r.info);return null}
 var p=el('div',{className:'bbr-panel'}),b=el('button',{type:'button',className:'bbr-panel-head'}),body=el('div',{className:'bbr-panel-body',innerHTML:r.info});
 p.set=function(open){body.hidden=!open;b.setAttribute('aria-expanded',open);b.textContent=r.name+': start '+(open?'▾':'▸')};
 b.onclick=function(){if(body.hidden)close(m);p.set(body.hidden)};p.appendChild(b);p.appendChild(body);p.set(true);m.box.appendChild(p);return p}
function showWork(m,id){var tags=(id.split(':')[1]||'').split(',').filter(Boolean);close(m);if(m.panel){m.panel.remove();m.panel=null}
 m.marks.forEach(function(x){x.remove()});m.marks=[];m.sel=id;
 m.routes.forEach(function(r){lineVis(m,r.id,'none')});m.regions.forEach(function(x){x.ids.forEach(function(l){m.map.setLayoutProperty(l,'visibility','none')})});states(m);
 var b=new maplibregl.LngLatBounds();m.work.forEach(function(f){var p=f.properties,c=f.geometry.coordinates;if(!tags.every(function(t){return (p.tags||[]).indexOf(t)>-1}))return;b.extend(c);
  var box=el('div',{className:'bb-marker'}),img=el('img',{src:p.icon||'/assets/icons/work-pin.svg',className:'bb-marker-icon',alt:'',width:24,height:24});box.setAttribute('role','button');box.tabIndex=0;box.setAttribute('aria-label',p.name+', click for details');box.appendChild(img);
  box.onclick=function(ev){ev.stopPropagation();pop(m,c,buildPopup(p))};m.marks.push(new maplibregl.Marker({element:(box.classList.add('bbr-mine'),box)}).setLngLat(c).addTo(m.map))});
 if(m.marks.length)m.map.fitBounds(b,{padding:60,maxZoom:9,duration:700})}
var TI={surfing:'M17 2C9 6 5 13 5 20c7-1 12-8 12-18zM3 21h18v2H3z',hiking:'M13 2a2 2 0 1 1 0 4 2 2 0 0 1 0-4zM10 7h4l2 4 3 1v2l-5-1-1-2-1 4 3 3v5h-2v-4l-4-3-2 7H5l3-13z','horse riding':'M6 3a9 11 0 0 0 2 18h2v-4H9C6 12 7 7 12 7s6 5 3 10h-1v4h2A9 11 0 0 0 18 3z','ocean tours':'M11 2v13H3zM13 6l7 9h-7zM2 17h20l-3 4H5z',beach:'M3 11a9 9 0 0 1 18 0zM11 11h2v8h-2zM4 20h16v2H4z',viewpoint:'M2 20 9 7l4 7 2-3 7 9z',waterfall:'M5 3h14v3H5zM7 7h2v11H7zM11 7h2v14h-2zM15 7h2v11h-2z',museum:'M12 2 2 8h20zM4 10h3v8H4zM10 10h4v8h-4zM17 10h3v8h-3zM2 20h20v2H2z',gallery:'M3 4h18v16H3zm2 12h14l-5-7-4 5-2-2z',historic:'M4 21V3h3v3h3V3h4v3h3V3h3v18h-6v-6h-4v6z',cave:'M2 20C2 2 22 2 22 20h-6c0-9-8-9-8 0z',other:'M12 2l3 7h7l-6 4 3 8-7-5-7 5 3-8-6-4h7z'};
function things(m,cat){
 if(!m.things){m.things=fetch(B+'attractions.json').then(function(r){return r.ok?r.json():{features:[]}}).catch(function(){return {features:[]}})}
 m.things.then(function(g){if(m.sel!=='things:'+cat)return;m.marks.forEach(function(x){x.remove()});m.marks=[];
  g.features.forEach(function(f){var p=f.properties,k=String(p.category).toLowerCase();if(cat&&k!==cat)return;
   var c=f.geometry.coordinates,web=/^https?:/.test(p.website||'')?p.website:'',box=el('div',{className:'bb-marker bbr-mine',innerHTML:'<svg width="26" height="26" viewBox="-6 -6 36 36"><circle cx="12" cy="12" r="17" fill="#0047AB" stroke="#fff" stroke-width="2"/><path fill="#fff" d="'+(TI[k]||TI.other)+'"/></svg>'});
   function a(u,x){return '<p><a style="color:#005F8A;text-decoration:underline;font-weight:bold" href="'+esc(u)+'" target="_blank" rel="noopener">'+x+' &#8599;</a></p>'}
   box.setAttribute('role','button');box.tabIndex=0;box.setAttribute('aria-label',p.name);
   box.onclick=function(ev){ev.stopPropagation();pop(m,c,'<h3>'+esc(p.name)+'</h3><p><strong>'+esc(p.subtitle||p.category)+'</strong></p><p>'+esc(p.description||'')+'</p>'+(web?a(web,'Website'):'')+(p.wikiUrl?a(p.wikiUrl,'Wikipedia'):'')+'<p style="margin:16px 0 12px">Find top-rated day trips on</p><a class="bb-popup-btn" style="display:block;text-align:center;margin:0 0 8px;background:#FF5533;color:#fff;font-weight:bold;padding:10px;border-radius:6px;text-decoration:none" href="https://www.getyourguide.com/s/?q='+encodeURIComponent(p.region||'Australia')+'" target="_blank" rel="noopener sponsored">GetYourGuide.com</a>')};
   m.marks.push(new maplibregl.Marker({element:box}).setLngLat(c).addTo(m.map))})})}
function lineVis(m,id,v){m.map.setLayoutProperty(id,'visibility',v);m.map.setLayoutProperty('edge-'+id,'visibility',v)}
function show(m,id){
 if(m.map.getLayer&&m.map.getLayer('things'))m.map.setLayoutProperty('things','visibility','none');
 if(id.indexOf('things')===0){show(m,'none');var cat=id.split(':')[1]||'';states(m);m.sel='things:'+cat;return things(m,cat)}
 if(id.indexOf('hosts')===0){var keys=(id.split(':')[1]||'').split(',').filter(Boolean);show(m,'none');m.hostels.filter(function(f){return keys.every(function(k){return featureMatches(f.properties,k)})}).forEach(function(f){var c=f.geometry.coordinates,p=f.properties,box=el('div',{className:'bb-marker bbr-mine'}),img=el('img',{src:p.icon||(p.is_best_overall?'/assets/icons/hostel-pin-best.svg':'/assets/icons/hostel-pin.svg'),className:'bb-marker-icon',alt:'',width:24,height:24});
  seen(box,p.id);
  box.setAttribute('role','button');box.tabIndex=0;box.setAttribute('aria-label',p.name+', click for details');box.appendChild(img);box.onclick=function(ev){ev.stopPropagation();pop(m,c,hostel(p))};m.marks.push(new maplibregl.Marker({element:box}).setLngLat(c).addTo(m.map))});
  m.sel='hosts';m.regions.forEach(function(x){x.ids.forEach(function(l){m.map.setLayoutProperty(l,'visibility','visible')})});if(m.box.hasAttribute('data-auto'))m.map.easeTo({center:[134,-27],zoom:phone()?2.6:3.4,duration:800});return}
 if(id==='none'){close(m);if(m.panel){m.panel.remove();m.panel=null}m.marks.forEach(function(x){x.remove()});m.marks=[];
  m.routes.forEach(function(r){lineVis(m,r.id,'none')});m.regions.forEach(function(x){x.ids.forEach(function(l){m.map.setLayoutProperty(l,'visibility','none')})});return}
 if(id.indexOf('work')===0)return showWork(m,id);
 if(m.panel){m.panel.remove();m.panel=null}
 m.sel=id;(m.ends||[]).forEach(function(p){p.remove()});m.ends=[];
 m.marks.forEach(function(x){x.remove()});m.marks=[];close(m);
 var sel=m.routes.filter(function(r){return id==='all'||r.id===id}),b=new maplibregl.LngLatBounds();
 m.regions.forEach(function(x){var on=x.state||id==='all'||through(sel[0],x.g);x.ids.forEach(function(l){m.map.setLayoutProperty(l,'visibility',on?'visible':'none')})});
 m.routes.forEach(function(r){lineVis(m,r.id,sel.indexOf(r)<0?'none':'visible')});
 function put(e,c,label,html,opt){e.setAttribute('aria-label',label);e.onclick=function(ev){ev.stopPropagation();e.classList.add('bbr-seen');pop(m,c,html)};e.classList.add('bbr-mine');opt.element=e;m.marks.push(new maplibregl.Marker(opt).setLngLat(c).addTo(m.map))}
 function mark(c,txt,label,rest,html,off){put(el('button',{type:'button',className:'bbr-day'+(rest?' bbr-day--rest':''),textContent:txt}),c,label,html,{offset:off||[0,0]})}
 m.hostels.forEach(function(f){var c=f.geometry.coordinates,p=f.properties;if(id==='all'||!sel[0].days.some(function(d){return Math.hypot(d.c[0]-c[0],d.c[1]-c[1])<.15}))return;
  var box=el('div',{className:'bb-marker'}),img=el('img',{src:p.icon||(p.is_best_overall?'/assets/icons/hostel-pin-best.svg':'/assets/icons/hostel-pin.svg'),className:'bb-marker-icon',alt:'',width:32,height:32});
  seen(box,p.id);
  box.setAttribute('role','button');box.tabIndex=0;box.appendChild(img);box.appendChild(el('div',{className:'bb-marker-label',textContent:p.name}));put(box,c,p.name+', click for details',hostel(p),{anchor:'left'})});
 var pinOff={};sel.forEach(function(r){var prev,i=0;if(r.kml)r.line.forEach(function(l){l.forEach(function(q){b.extend(q)})});r.days.forEach(function(d){b.extend(d.c);var c=d.c,off;if(d.spot){}else if(d.km&&prev)c=d.at||[(prev[0]+d.c[0])/2,(prev[1]+d.c[1])/2];else{off=[28*(i%4)-42,-28-28*Math.floor(i/4)];i++}
  pinOff[d.n]=off||[0,0];if(d.km)i=0;prev=d.c;if(id!=='all')mark(c,d.n,'Day '+d.n+', '+d.place,!d.km&&d.n>1,day(r,d,m),off)})});
 var tags={};sel.forEach(function(r){[[r.days[0],'Start'],[r.days[r.days.length-1],'Finish']].forEach(function(e){var d=e[0],k=id==='all'?d.place:e[1];
  var t=tags[k]||(tags[k]={c:d.c,off:[0,id==='all'?20:4],words:[],html:''});
  if(id!=='all'&&!(d.km&&!d.spot))t.off=[pinOff[d.n][0],pinOff[d.n][1]+24];
  if(t.words.indexOf(e[1])<0)t.words.push(e[1]);
  t.html+=id==='all'?'<p><strong>'+e[1]+': '+esc(d.place)+'</strong> '+title(r)+r.days.length+' days</p>':day(r,d,m)})});
 Object.keys(tags).forEach(function(k){var t=tags[k],w=t.words.join(' · ');put(el('button',{type:'button',className:'bbr-tag',textContent:w}),t.c,w+' of route, click for details',t.html,{offset:t.off,anchor:'top'})});
 if(id!=='all')m.panel=panel(m,sel[0]);
 m.map.fitBounds(b,{padding:{top:60,right:60,left:id!=='all'&&!phone()?340:60,bottom:id!=='all'&&phone()?250:60},maxZoom:13,duration:700})}
function draw(m,res){regions(m,res[2]);m.routes.slice().sort(function(x,y){return y.days.length-x.days.length}).forEach(function(r){m.map.addSource(r.id,{type:'geojson',data:{type:'Feature',geometry:r.kml?{type:'MultiLineString',coordinates:r.line}:{type:'LineString',coordinates:r.line}}});m.map.addLayer({id:'edge-'+r.id,type:'line',source:r.id,paint:{'line-color':'#222','line-width':7.5},layout:{'line-cap':'round','line-join':'round'}});m.map.addLayer({id:r.id,type:'line',source:r.id,paint:{'line-color':r.color,'line-width':5},layout:{'line-cap':'round','line-join':'round'}});
    m.map.on('click',r.id,function(e){var s=segment(r,e.lngLat);return pop(m,e.lngLat,day(r,s[0],m,s[1]));pop(m,e.lngLat,title(r)+''+r.info+r.days.map(function(x){return '<p>Day '+x.n+': '+esc(x.place)+', '+x.km+' km. '+esc(x.act)+'. A$'+x.cost+' (€'+Math.round(x.cost*.6)+') '+esc(x.about)+'</p>'}).join(''))})});
   }
function attach(map,box){
 return box.m||(box.m=load().then(function(res){return new Promise(function(ok){
  var m={box:box,routes:res[0],hostels:res[1].features,work:res[3].features,marks:[],map:map};
  function go(){draw(m,res);ok(m)}
  if(map.isStyleLoaded())go();else map.once('idle',go)})}))}
function full(m){var b=m.box,d=document.documentElement,bar=document.querySelector('.map-filter-bar');
 if(b.classList.contains('bb-map--full')){b.style.setProperty('top',(bar?bar.offsetHeight:0)+'px','important');m.map.resize();return}
 [].forEach.call(b.querySelectorAll('.bbr-reopen'),function(q){q.remove()});
 var x=el('button',{id:'bb-map-close',type:'button'});x.setAttribute('aria-label','Close full-screen map');
 d.classList.add('bb-map-locked');b.classList.add('bb-map--full');b.appendChild(x);m.map.cooperativeGestures.disable();
 function fit(){b.style.setProperty('top',(bar?bar.offsetHeight:0)+'px','important');m.map.resize()}fit();setTimeout(fit,300);
 x.onclick=function(){close(m);d.classList.remove('bb-map-locked');b.classList.remove('bb-map--full');b.style.removeProperty('top');
  b.m=null;m.map.remove();b.innerHTML=b._poster;b.scrollIntoView({block:'center'});document.dispatchEvent(new Event('bbr-closed'))}}
window.BBR_full=full;
if(!document.getElementById('bbr-fullcss')){var fc=document.createElement('style');fc.id='bbr-fullcss';fc.textContent='.bbr-map.bb-map--full{background:#fff}.bbr-map.bb-map--full .bbr-live{height:100%!important}';document.head.appendChild(fc)}
function seen(box,id){if(!id)return;var k='bb-viewed-hostels',get=function(){try{return JSON.parse(sessionStorage.getItem(k)||'[]')}catch(e){return []}};
 function paint(){box.classList.add('bb-marker--viewed');var i=box.querySelector('.bb-marker-icon'),v=i&&i.getAttribute('src').replace(/(-viewed)?\.svg$/,'-viewed.svg'),t=new Image();if(v){t.onload=function(){i.src=v};t.src=v}}
 if(get().indexOf(id)>-1)setTimeout(paint);
 box.addEventListener('click',function(){var a=get();if(a.indexOf(id)<0){a.push(id);try{sessionStorage.setItem(k,JSON.stringify(a))}catch(e){}}paint()})}
function make(box){
 if(box.m)return box.m;
 if(box._poster===undefined)box._poster=box.innerHTML;
 return box.m=load().then(function(res){return new Promise(function(ok){
  var d=el('div',{className:'bbr-live'});d.setAttribute('role','region');d.setAttribute('aria-label','Interactive itinerary map of Australia with daily distances, costs, activities and hostels. The routes are also written out on this page.');box.innerHTML='';box.appendChild(d);
  var m={box:box,routes:res[0],work:res[3].features,hostels:res[1].features,marks:[],map:new maplibregl.Map({container:d,style:'https://tiles.openfreemap.org/styles/liberty',center:[134,-26],zoom:3,attributionControl:false,cooperativeGestures:matchMedia('(pointer:coarse)').matches})};
  m.map.scrollZoom.setWheelZoomRate(1/120);m.map.scrollZoom.setZoomRate(1/40);
  var tip=el('div',{textContent:'Hold Ctrl and scroll'}),timer;tip.style.cssText='position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);background:rgba(0,0,0,.75);color:#fff;padding:10px 16px;border-radius:8px;z-index:5;pointer-events:none;display:none';box.appendChild(tip);
  d.addEventListener('wheel',function(e){if(e.ctrlKey||e.metaKey){tip.style.display='none';return}if(!(e.deltaMode===1||(!e.deltaX&&Number.isInteger(e.deltaY)&&Math.abs(e.deltaY)>=40))){e.stopPropagation();tip.style.display='block';clearTimeout(timer);timer=setTimeout(function(){tip.style.display='none'},1500)}},{capture:true,passive:true});
  m.map.addControl(new maplibregl.NavigationControl());
  m.map.addControl(new maplibregl.AttributionControl({compact:true}),'bottom-right');
  function shut(){[].forEach.call(d.querySelectorAll('.maplibregl-ctrl-attrib'),function(a){a.classList.remove('maplibregl-compact-show');a.removeAttribute('open')})}
  m.map.on('load',shut);m.map.once('idle',shut);
  m.map.on('load',function(){draw(m,res);controls(m);show(m,box.dataset.route);ok(m)})})})}
var hero=document.querySelector('[data-auto]');
window.BBR={make:make,show:show,attach:attach};
function press(id){document.querySelectorAll('[data-r]').forEach(function(x){var on=x.dataset.r===id;x.classList.toggle('map-filter-btn--active',on);x.setAttribute('aria-pressed',on)})}
document.addEventListener('click',function(e){
 var t=e.target.closest('.load-map-btn,[data-r],[data-hostel],[data-go]');if(!t||(!hero&&!t.closest('.bbr-map')))return;
 if(t.matches('.load-map-btn')){var h=t.parentNode,p=make(h);if(h===hero&&phone())p.then(full);return p}
 e.preventDefault();
 var box=t.closest('.bbr-map')||hero;
 if(t.dataset.hostel&&!t.closest('.bbr-map'))hero.scrollIntoView();
 make(box).then(function(m){
  if(t.dataset.hostel){var f=m.hostels.find(function(x){return x.properties.id===t.dataset.hostel});if(f){close(m);m.map.jumpTo({center:f.geometry.coordinates,zoom:12});pop(m,f.geometry.coordinates,hostel(f.properties))}return}
  var id=t.dataset.r||t.dataset.go;show(m,id);if(box===hero)press(id)})});
if(window.innerWidth>=1024&&'IntersectionObserver' in window){
 var ev=['pointermove','pointerdown','wheel','keydown','touchstart','scroll'],queue=[],go=false;
 var run=function(){if(go)queue.splice(0).forEach(function(b){io.unobserve(b);make(b)})};
 var io=new IntersectionObserver(function(es){es.forEach(function(x){var i=queue.indexOf(x.target);if(x.isIntersecting&&i<0)queue.push(x.target);if(!x.isIntersecting&&i>-1)queue.splice(i,1)});run()},{rootMargin:'200px'});
 var first=function(){go=true;ev.forEach(function(n){window.removeEventListener(n,first)});run()};
 ev.forEach(function(n){window.addEventListener(n,first,{passive:true})});
 document.querySelectorAll('.bbr-map').forEach(function(b){io.observe(b)});
}
})();
