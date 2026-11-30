/**
 * itinerary-builder.js — BackpackersBible.com "Build your own itinerary" tool (SPAIN)
 *
 * Lives at /spain/assets/js/itinerary-builder.js — a separate file from the South African
 * builder, which is untouched. Same look, same six steps, same map handshake.
 *
 * Loaded ONLY when the person clicks the "Build your own itinerary" button below the map —
 * never on page load — so it has no effect on initial page weight.
 *
 * Depends on:
 *   /spain/assets/data/regions.json      region names, centres, "best for" tags
 *   /spain/assets/data/hostels.json      hostels, with scores / tags where they have been rated
 *   /spain/assets/data/gyg-tours.json    GetYourGuide tours per region (optional — see build-gyg-tours.mjs)
 * and talks to the inline MapLibre map through the BB_* messages (BB_SELECT_MODE /
 * BB_REGION_TOGGLED / BB_DRAW_ROUTE / BB_CLEAR_ROUTE), exactly as the South African builder does.
 *
 * Usage (button + mount below the map on every page that has one):
 *   window.BB_ITINERARY_INIT({ mount: '#bb-itinerary-mount',
 *                              mapFrame: document.querySelector('.bb-map-iframe'),
 *                              currentRegion: 'catalonia' });   // null on pages with no home region
 *
 * What differs from the South African builder:
 *   - Euros only, and a Spanish cost model (COST_MODEL below — every price is in that one block).
 *   - Trains, coaches and self-drive replace minibus taxis and Baz Bus.
 *   - The Balearic Islands, Canary Islands, Ceuta and Melilla are reached by flight or ferry.
 *   - Hostel suggestions only use hostels that have been rated. A region with none yet gets a
 *     link to its hostel page instead of an arbitrary pick, and switches on by itself as ratings arrive.
 *   - GetYourGuide tours are suggested for each stop, with a link to GetYourGuide's Spain page.
 *   - The Camino routes are on the map but cannot be added as stops here.
 */
(function () {
  'use strict';

  // ───────────────────────────────────────────────────────────────────────
  // BRAND / DESIGN TOKENS — same values as the South African builder.
  // ───────────────────────────────────────────────────────────────────────
  const BRAND_RED    = '#bc1d23';
  const BRAND_YELLOW = '#FFD700';
  const GOLD         = '#c9961f';
  const BLUE_LINK    = '#0000e0';
  const FONT_STACK   = "'Century Gothic', 'CenturyGothic', AppleGothic, sans-serif";

  // ───────────────────────────────────────────────────────────────────────
  // URLS
  // ───────────────────────────────────────────────────────────────────────
  const URLS = {
    regions:     '/spain/assets/data/regions.json',
    hostels:     '/spain/assets/data/hostels.json',
    tours:       '/spain/assets/data/gyg-tours.json',
    itineraries: '/spain/en/itineraries/',
    camino:      '/spain/en/regions/camino-de-santiago',
    disclosure:  '/misc/affiliate-links-disclosure'
  };
  const GYG_SPAIN = 'https://www.getyourguide.com/spain-l169003/';
  function hostelPageUrl(regionKey) { return '/spain/en/hostels/' + regionKey; }

  // Same rule as the map's filter buttons (hostel-map.js): a numeric score counts at 7 or more.
  const FILTER_THRESHOLD = 7;

  function eur(n) { return '€' + Math.round(n).toLocaleString('en-GB'); }
  function money(n) { return eur(n); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  // ───────────────────────────────────────────────────────────────────────
  // COST MODEL — all figures researched November 2026, in euros.
  // Everything lives in this one block, so updating a price is a one-line edit.
  // They are realistic averages, not live fares.
  // ───────────────────────────────────────────────────────────────────────
  const COST_MODEL = {

    // ── Accommodation (per person, per night) ──────────────────────────
    // Hostel dorms mostly sit at €20–30 a night, with Barcelona and Madrid higher.
    // July–August dorm prices run roughly a fifth above winter, hence peakFactor.
    accommodation: {
      camping:      { label: 'Camping (own tent)',         price: 12 },
      dorm:         { label: 'Dorm bed',                   price: 28 },
      privateRoom:  { label: 'Double private room (pp)',   price: 35 }   // €70 a room ÷ 2 people
    },
    peakFactor: 1.2,   // applied to dorm beds and private rooms in peak season

    // ── Food (per person, per day) ─────────────────────────────────────
    // A menú del día is typically €12–15 at lunch; drinks are a separate line item.
    food: {
      frugal: { label: 'Frugal — self-cater, bocadillos and the odd menú del día', price: 20 },
      mid:    { label: 'Mixed — menú del día at lunch, self-cater the rest',        price: 35 },
      flash:  { label: 'Flashpacker — restaurants, tapas and wine with dinner',     price: 60 }
    },

    // ── Drinks (per person, per day) — driven by the "what's the vibe?" slider
    // (0–4: Chill → Let's party). Hostel-bar and bar prices: caña or glass of wine
    // €3.50, soft drink €2, shot €4. "Let's party" = 6 beers/wines + 4 shots + 4 soft
    // drinks a day; "Chill" = no drinks. The three stages between are a straight split.
    // Clubs (Ibiza especially) cost far more than this.
    drinks: {
      prices: { beerOrWine: 3.5, softDrink: 2, shot: 4 },
      partyDayTotal: 6 * 3.5 + 4 * 4 + 4 * 2, // 45
      stages: [
        { label: 'Chill — no drinks' },
        { label: 'Mostly chill' },
        { label: 'Balanced' },
        { label: 'Mostly party' },
        { label: "Let's party" }
      ],
      priceForStage(stage) {
        return Math.round((stage / 4) * this.partyDayTotal);
      }
    },

    // ── Tours (one-off prices) ─────────────────────────────────────────
    // `average` is the mean "from" price of the six tours on the Spain front page
    // (Sagrada Família, Caminito del Rey, Alhambra, Segovia, Nerja kayak, Montanejos).
    // Spain has a great deal for free (beaches, walks, old towns, free museum evenings),
    // so frugal travellers pay for none.
    tours: {
      average: 40,
      perWeek: { frugal: 0, mid: 1, flash: 2.5 },
      labels: {
        frugal: 'Free stuff only — beaches, walks, old towns',
        mid:    'About one paid tour a week',
        flash:  '2–3 paid tours a week'
      }
    },

    // ── Transport ───────────────────────────────────────────────────────
    transport: {
      // High-speed and regional trains (Renfe, Ouigo, Iryo, Avlo). Fares are yield-managed:
      // Madrid–Barcelona runs from about €9 booked early to €50+ on the day, with an
      // average nearer €30–45. Base fee plus a per-km rate gives a realistic average.
      train: {
        offPeak: { base: 6,  perKm: 0.05 },
        peak:    { base: 10, perKm: 0.08 }
      },
      // Long-distance coaches (Alsa, FlixBus, Avanza) — slower than trains but often cheaper
      // and the only option on many routes.
      coach: {
        offPeak: { base: 3, perKm: 0.035 },
        peak:    { base: 5, perKm: 0.05 }
      },
      // Car hire (small/economy car). Under-25s usually pay a young-driver surcharge on top.
      carHire: {
        dailyRate: 38,
        peakDailyRate: 60,
        fuelPricePerLitre: 1.68,       // 95 petrol, November 2026
        fuelConsumptionL100km: 6.0,    // small car, combined cycle
        tollAllowancePerKm: 0.02,      // blended — most backpackers use the free autovías, not the AP toll roads
        get fuelCostPerKm() { return (this.fuelConsumptionL100km / 100) * this.fuelPricePerLitre; }
      },
      // Flights — used automatically for the Canary Islands, and as an option to the Balearics,
      // Ceuta and Melilla; flashpackers can also add their own on the mainland (step 5).
      flights: {
        base: 25,
        offPeakPerKm: 0.07,
        peakPerKm: 0.14,
        minFare: 30
      },
      // Foot-passenger ferries (per person, one way, average of the cheap and mid-price fares).
      ferries: {
        'balearic-islands': { from: ['catalonia', 'barcelona', 'valencia'], offPeak: 55, peak: 90,
                              note: 'Overnight ferry (about 7–8 hours from Barcelona) — saves a night of accommodation.' },
        'ceuta-melilla':    { from: ['andalusia', 'seville'], offPeak: 50, peak: 75,
                              note: 'Short crossing from Algeciras (Ceuta) or Málaga (Melilla) — remember your passport.' }
      }
    }
  };

  // Airports for flight price estimates (lng, lat) — the real airport, not the region centre.
  const AIRPORTS = {
    'madrid':       { name: 'Madrid–Barajas',               coords: [-3.5676, 40.4936] },
    'barcelona':    { name: 'Barcelona–El Prat',            coords: [2.0785, 41.2974] },
    'malaga':       { name: 'Málaga–Costa del Sol',         coords: [-4.4991, 36.6749] },
    'seville':      { name: 'Seville',                      coords: [-5.8931, 37.4180] },
    'valencia':     { name: 'Valencia',                     coords: [-0.4816, 39.4893] },
    'alicante':     { name: 'Alicante–Elche',               coords: [-0.5582, 38.2822] },
    'bilbao':       { name: 'Bilbao',                       coords: [-2.9106, 43.3011] },
    'santiago':     { name: 'Santiago de Compostela',       coords: [-8.4151, 42.8963] },
    'palma':        { name: 'Palma de Mallorca',            coords: [2.7388, 39.5517] },
    'ibiza':        { name: 'Ibiza',                        coords: [1.3731, 38.8729] },
    'tenerife':     { name: 'Tenerife South',               coords: [-16.5725, 28.0445] },
    'gran-canaria': { name: 'Gran Canaria',                 coords: [-15.3866, 27.9319] }
  };

  function haversineKm([lng1, lat1], [lng2, lat2]) {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) ** 2 +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLng / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  // Road and rail distances are longer than the straight line between two region centres.
  const ROAD_FACTOR = 1.25;
  function roadKm(a, b) { return haversineKm(a, b) * ROAD_FACTOR; }

  // ───────────────────────────────────────────────────────────────────────
  // WHICH REGIONS CAN BE STOPS
  // ───────────────────────────────────────────────────────────────────────
  // The three Camino routes are lines on the map (not areas) and are not stops here.
  const CAMINO_KEYS = ['camino-frances', 'camino-portugues', 'camino-ingles'];

  function isExcludedRegion(key, regionsData) {
    if (CAMINO_KEYS.indexOf(key) !== -1) return true;
    const r = regionsData && regionsData[key];
    return !!(r && r.geom === 'LineString');
  }

  // Regions that cannot be reached by road or rail. Ferry origins are checked per leg.
  const ISLANDS = {
    'balearic-islands': true,
    'canary-islands':   true,
    'ceuta-melilla':    true
  };

  // ───────────────────────────────────────────────────────────────────────
  // TRAVEL TIME — how many calendar days a leg consumes. Legs under 250 km are
  // treated as same-day with the next stop's first night. Island legs are a
  // flight or an overnight ferry, so they cost no extra day.
  // ───────────────────────────────────────────────────────────────────────
  const DAILY_TRAVEL_KM = {
    'High-speed train':               700,
    'Coach (Alsa / FlixBus)':         500,
    'Self-drive (small rental car)':  500
  };
  const SAME_DAY_KM = 250;
  function travelDaysForLeg(km, mode) {
    const perDay = DAILY_TRAVEL_KM[mode] || 500;
    return Math.max(1, Math.ceil(km / perDay));
  }

  // ───────────────────────────────────────────────────────────────────────
  // SEASON — "peak" = July–August, Christmas to Epiphany (20 Dec–6 Jan) and Semana Santa
  // (the week before Easter Sunday plus Easter Monday), when trains, flights, ferries,
  // car hire and beds all cost more. Judged from the start date.
  // ───────────────────────────────────────────────────────────────────────
  function easterSunday(y) {
    const a = y % 19, b = Math.floor(y / 100), c = y % 100;
    const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
    const g = Math.floor((b - f + 1) / 3);
    const h = (19 * a + b - d - g + 15) % 30;
    const i = Math.floor(c / 4), k = c % 4;
    const l = (32 + 2 * e + 2 * i - h - k) % 7;
    const m = Math.floor((a + 11 * h + 22 * l) / 451);
    const month = Math.floor((h + l - 7 * m + 114) / 31);
    const day = ((h + l - 7 * m + 114) % 31) + 1;
    return new Date(y, month - 1, day);
  }

  function isPeakSeason(dateStr) {
    if (!dateStr) return false;
    const d = new Date(dateStr + 'T00:00:00');
    if (isNaN(d.getTime())) return false;
    const month = d.getMonth(), day = d.getDate();
    if (month === 6 || month === 7) return true;            // July, August
    if (month === 11 && day >= 20) return true;             // Christmas
    if (month === 0 && day <= 6) return true;               // up to Epiphany
    const easter = easterSunday(d.getFullYear());
    const DAY = 86400000;
    const diff = Math.round((d.getTime() - easter.getTime()) / DAY);
    return diff >= -7 && diff <= 1;                         // Semana Santa
  }

  // ───────────────────────────────────────────────────────────────────────
  // TRANSPORT LEG COSTING
  // ───────────────────────────────────────────────────────────────────────
  function mainlineLegOptions(km, peak) {
    const T = COST_MODEL.transport;
    const opts = [];

    const tr = peak ? T.train.peak : T.train.offPeak;
    opts.push({
      mode: 'High-speed train',
      price: Math.round(tr.base + km * tr.perKm),
      notes: peak
        ? 'Holiday-season pricing — book early, the cheap fares sell out first.'
        : 'Book a few weeks ahead for the cheapest fares — Ouigo, Iryo and Avlo often undercut Renfe.'
    });

    const cr = peak ? T.coach.peak : T.coach.offPeak;
    opts.push({
      mode: 'Coach (Alsa / FlixBus)',
      price: Math.round(cr.base + km * cr.perKm),
      notes: 'Slower than the train but often cheaper, and it reaches towns the trains skip.'
    });

    const car = T.carHire;
    opts.push({
      mode: 'Self-drive (small rental car)',
      price: Math.round(km * (car.fuelCostPerKm + car.tollAllowancePerKm)),
      notes: `Fuel and tolls only, this leg. Daily rental (${eur(peak ? car.peakDailyRate : car.dailyRate)}/day) is on top, split between however many people share the car.`
    });

    return opts.sort((a, b) => a.price - b.price);
  }

  // Budget fares don't rise in a straight line with distance: the first 600 km carry the full
  // per-km rate and the rest 40% of it, which keeps Madrid–Canaries realistic.
  function flightFare(km, peak) {
    const fl = COST_MODEL.transport.flights;
    const rate = peak ? fl.peakPerKm : fl.offPeakPerKm;
    const fare = fl.base + rate * Math.min(km, 600) + rate * 0.4 * Math.max(0, km - 600);
    return Math.round(Math.max(fl.minFare, fare));
  }

  // Legs that start or end in the Balearics, Canaries, Ceuta or Melilla: flight, or ferry where one runs.
  function islandLegOptions(fromKey, toKey, a, b, peak) {
    const T = COST_MODEL.transport;
    const km = a && b ? haversineKm(a, b) : 800;

    const islandKey = ISLANDS[fromKey] ? fromKey : toKey;
    const otherKey = islandKey === fromKey ? toKey : fromKey;
    const ferry = T.ferries[islandKey];
    const ferryRuns = !!(ferry && !ISLANDS[otherKey] && ferry.from.indexOf(otherKey) !== -1);
    const ferryOpt = ferryRuns ? { mode: 'Ferry', price: peak ? ferry.peak : ferry.offPeak, notes: ferry.note } : null;

    // Ceuta has no airport for visitors and only Melilla has scheduled flights, so from Andalusia
    // these two are a ferry. From further afield, the flight is to Melilla.
    if (islandKey === 'ceuta-melilla') {
      if (ferryOpt) return [ferryOpt];
      return [{ mode: 'Flight', price: flightFare(km, peak), notes: 'Scheduled flights go to Melilla only — Ceuta is reached by ferry from Algeciras.' }];
    }

    const opts = [{
      mode: 'Flight',
      price: flightFare(km, peak),
      notes: 'Budget airlines (Ryanair, Vueling, Binter) — hand luggage only is cheapest.'
    }];
    if (ferryOpt) opts.push(ferryOpt);
    return opts.sort((x, y) => x.price - y.price);
  }

  function legOptions(fromKey, toKey, km, peak, a, b) {
    if (ISLANDS[fromKey] || ISLANDS[toKey]) return islandLegOptions(fromKey, toKey, a, b, peak);
    return mainlineLegOptions(km, peak);
  }

  // ───────────────────────────────────────────────────────────────────────
  // ROUTE SEQUENCING — start region + "must visit" regions, ordered into a sensible loop by
  // nearest-neighbour on the regions.json centres. endKey (optional) is pinned as the final stop.
  // ───────────────────────────────────────────────────────────────────────
  function sequenceRoute(startKey, selectedKeys, regionsData, endKey) {
    const isOpenJaw = endKey && endKey !== startKey;
    const remaining = new Set(selectedKeys.filter(k => k !== startKey && k !== endKey));
    const route = [startKey];
    let current = startKey;
    while (remaining.size) {
      let nearest = null, nearestDist = Infinity;
      for (const key of remaining) {
        const a = regionsData[current] && regionsData[current].center;
        const b = regionsData[key] && regionsData[key].center;
        if (!a || !b) continue;
        const d = roadKm(a, b);
        if (d < nearestDist) { nearestDist = d; nearest = key; }
      }
      if (nearest === null) { nearest = remaining.values().next().value; }
      route.push(nearest);
      remaining.delete(nearest);
      current = nearest;
    }
    if (isOpenJaw) {
      if (route[route.length - 1] !== endKey) route.push(endKey);
    } else if (route.length > 1) {
      route.push(startKey);
    }
    return route;
  }

  // ───────────────────────────────────────────────────────────────────────
  // HOSTEL SUGGESTIONS
  // Only hostels that carry rating data (scores or tags) are ever suggested. Matching follows the
  // map's own rule: legacy is_* flag, yes/no tag, or a score of 7 or more.
  // Ranking blends the Top Picks tag, the vibe slider (party score / peaceful and social tags),
  // value for a frugal trip, any traveller profile ticked, and the Google rating as a tie-break.
  // ───────────────────────────────────────────────────────────────────────
  function regionsOf(p) {
    if (Array.isArray(p.regions) && p.regions.length) return p.regions;
    return p.region ? [p.region] : [];
  }
  function hasTag(p, t) { return Array.isArray(p.tags) && p.tags.indexOf(t) !== -1; }
  function scoreOf(p, k) { return p.scores && typeof p.scores[k] === 'number' ? p.scores[k] : null; }
  function isRated(p) {
    return !!(p.scores || (Array.isArray(p.tags) && p.tags.length) || Object.keys(p).some(k => k.indexOf('is_') === 0));
  }
  function profileHit(p, key) {
    if (p['is_' + key] === true || hasTag(p, key)) return true;
    const s = scoreOf(p, key);
    return s !== null && s >= FILTER_THRESHOLD;
  }
  function googleNum(p) {
    const m = String(p.googleRating || '').match(/[\d.]+/);
    return m ? parseFloat(m[0]) : 0;
  }

  const TAG_LABELS = {
    best_overall: 'Top pick', best_value: 'Best value', peaceful: 'Peaceful', social: 'Very social',
    solo_women: 'Solo women', surfers: 'Surfers', digital_nomad: 'Digital nomads', camping: 'Camping',
    accessible: 'Accessible', cyclists: 'Cyclists', eco: 'Eco-friendly', groups: 'Groups welcome',
    near_airport: 'Near the airport'
  };
  function hostelLabels(p) {
    const out = [];
    const order = ['best_overall', 'best_value', 'social', 'peaceful', 'solo_women', 'surfers', 'digital_nomad', 'camping'];
    const party = scoreOf(p, 'party');
    if (party !== null && party >= FILTER_THRESHOLD) out.push('Party hostel');
    order.forEach(t => { if (hasTag(p, t) || (t !== 'best_overall' && scoreOf(p, t) !== null && scoreOf(p, t) >= FILTER_THRESHOLD)) out.push(TAG_LABELS[t]); });
    return out.slice(0, 2);
  }

  function rankScore(p, ctx) {
    let s = 0;
    if (hasTag(p, 'best_overall')) s += 3;
    if (hasTag(p, 'best_value')) s += ctx.style === 'frugal' ? 2 : 0.5;

    const party = scoreOf(p, 'party');
    if (ctx.vibeStage >= 3) {
      if (party !== null) s += party * (ctx.vibeStage === 4 ? 0.6 : 0.3);
      if (hasTag(p, 'social')) s += 1;
    } else if (ctx.vibeStage <= 1) {
      if (hasTag(p, 'peaceful')) s += ctx.vibeStage === 0 ? 3 : 1.5;
      if (party !== null) s -= party * (ctx.vibeStage === 0 ? 0.4 : 0.2);
    }

    if (ctx.accomKey === 'camping' && hasTag(p, 'camping')) s += 5;
    if (ctx.soloWoman && profileHit(p, 'solo_women')) s += 4;
    if (ctx.surfer && profileHit(p, 'surfers')) s += 4;
    if (ctx.digitalNomad && profileHit(p, 'digital_nomad')) s += 4;

    return s + googleNum(p) / 10;
  }

  // Returns { picks: [hostel properties, up to 2], total, rated } for a region.
  // `usedIds` stops the same hostel being suggested at two stops (e.g. Catalonia and Barcelona).
  function suggestHostelsForRegion(regionKey, hostelIndex, ctx, usedIds) {
    const inRegion = hostelIndex[regionKey] || [];
    const rated = inRegion.filter(p => isRated(p) && !usedIds.has(p.id));
    const ranked = rated
      .map(p => ({ p, s: rankScore(p, ctx) }))
      .sort((x, y) => y.s - x.s)
      .slice(0, 2)
      .map(x => x.p);
    ranked.forEach(p => usedIds.add(p.id));
    return { picks: ranked, total: inRegion.length, rated: inRegion.filter(isRated).length };
  }

  function buildHostelIndex(hostelsGeoJSON) {
    const idx = {};
    (hostelsGeoJSON.features || []).forEach(f => {
      const p = f.properties;
      regionsOf(p).forEach(r => { (idx[r] = idx[r] || []).push(p); });
    });
    return idx;
  }

  // ───────────────────────────────────────────────────────────────────────
  // FULL TRIP COST AGGREGATOR
  // ───────────────────────────────────────────────────────────────────────
  function computeTrip(answers, regionsData) {
    const { startKey, endKey, selectedRegions, totalDays, style, accomType, transportPref, travelDate, groupSize, flights, vibeStage: vibeStageInput } = answers;
    const peak = isPeakSeason(travelDate);
    const fullRoute = sequenceRoute(startKey, selectedRegions, regionsData, endKey);

    // A round trip's route ends with the start again purely so the leg home gets costed;
    // that repeated stop needs no nights of its own.
    const isRoundTrip = fullRoute.length > 1 && fullRoute[fullRoute.length - 1] === startKey && fullRoute[fullRoute.length - 2] !== startKey;
    const nightsRoute = isRoundTrip ? fullRoute.slice(0, -1) : fullRoute;

    const nStops = nightsRoute.length;
    const usableNightsRoute = nStops > totalDays ? nightsRoute.slice(0, Math.max(1, totalDays)) : nightsRoute;
    const usableRoute = isRoundTrip ? [...usableNightsRoute, startKey] : usableNightsRoute;

    // The person picks ONE primary mode in step 4; island legs always use a flight or ferry,
    // and very short hops fall back to local transport.
    const modeMap = {
      train: 'High-speed train',
      bus:   'Coach (Alsa / FlixBus)',
      drive: 'Self-drive (small rental car)'
    };
    const preferredMode = modeMap[transportPref] || modeMap.train;

    const legBasics = [];
    for (let i = 0; i < usableRoute.length - 1; i++) {
      const fromKey = usableRoute[i], toKey = usableRoute[i + 1];
      const a = regionsData[fromKey] && regionsData[fromKey].center;
      const b = regionsData[toKey] && regionsData[toKey].center;
      const isIslandLeg = !!(ISLANDS[fromKey] || ISLANDS[toKey]);
      const km = isIslandLeg
        ? (a && b ? haversineKm(a, b) : 800)
        : (a && b ? roadKm(a, b) : 300);
      const options = legOptions(fromKey, toKey, km, peak, a, b);

      let chosen;
      if (isIslandLeg) {
        chosen = options[0];                         // cheapest of flight / ferry
      } else if (km < 15) {
        chosen = { mode: 'Local bus or metro', price: 3, notes: 'Same city — use local transport.' };
        options.push(chosen);
      } else {
        chosen = options.find(o => o.mode === preferredMode) || options[0];
      }
      legBasics.push({ fromKey, toKey, fromCoords: a || null, toCoords: b || null, km, options, chosen, isIslandLeg });
    }

    // ── Travel days ──
    const travelDaysPerLeg = legBasics.map(l => (l.isIslandLeg || l.km < SAME_DAY_KM) ? 0 : travelDaysForLeg(l.km, l.chosen.mode));
    const totalTravelDays = travelDaysPerLeg.reduce((s, d) => s + d, 0);

    // Days left for actually staying somewhere — always at least one night per stop.
    const nightsAvailable = Math.max(usableNightsRoute.length, totalDays - totalTravelDays);
    const daysPerStop = Math.max(1, Math.floor(nightsAvailable / usableNightsRoute.length));
    const extraDays = Math.max(0, nightsAvailable - daysPerStop * usableNightsRoute.length);
    const tripTooShortForTravel = totalTravelDays > 0 && (totalDays - totalTravelDays) < usableNightsRoute.length;

    // ── Accommodation ──
    // privateRoom is per person assuming two share a double; a solo traveller pays the whole room.
    const accomKey = accomType || (style === 'frugal' ? 'camping' : style === 'flash' ? 'privateRoom' : 'dorm');
    const group = Math.max(1, groupSize || 1);
    let accomRate = COST_MODEL.accommodation[accomKey].price;
    if (accomKey === 'privateRoom' && group === 1) accomRate = accomRate * 2;
    if (peak && accomKey !== 'camping') accomRate = Math.round(accomRate * COST_MODEL.peakFactor);
    // A night "on the road" (a long leg that eats a day) is charged at 60% of a dorm bed.
    const onRoadNightRate = Math.round(COST_MODEL.accommodation.dorm.price * 0.6);
    const accomTotal = accomRate * nightsAvailable + onRoadNightRate * totalTravelDays;

    // ── Food ──
    const foodRate = COST_MODEL.food[style].price;
    const foodTotal = foodRate * totalDays;

    // ── Drinks ──
    const vibeStage = Math.max(0, Math.min(4, vibeStageInput !== null && vibeStageInput !== undefined ? vibeStageInput : 2));
    const drinksRate = COST_MODEL.drinks.priceForStage(vibeStage);
    const drinksTotal = drinksRate * totalDays;

    // ── Tours ──
    const weeks = totalDays / 7;
    const perWeek = COST_MODEL.tours.perWeek[style] || 0;
    const tourCount = perWeek === 0 ? 0 : Math.max(1, Math.round(perWeek * weeks));
    const toursTotal = COST_MODEL.tours.average * tourCount;

    // ── Transport between stops ──
    const legs = legBasics.map((l, i) => ({
      from: regionsData[l.fromKey] ? regionsData[l.fromKey].name : l.fromKey,
      to: regionsData[l.toKey] ? regionsData[l.toKey].name : l.toKey,
      fromKey: l.fromKey, toKey: l.toKey,
      fromCoords: l.fromCoords,
      toCoords: l.toCoords,
      departDay: (() => {
        let d = 0;
        for (let s = 0; s <= i; s++) d += daysPerStop + (s < extraDays ? 1 : 0);
        return d;
      })(),
      km: Math.round(l.km),
      options: l.options,
      chosen: l.chosen,
      isIslandLeg: l.isIslandLeg,
      travelDays: travelDaysPerLeg[i]
    }));
    let transportTotal = legs.reduce((sum, l) => sum + l.chosen.price, 0);

    // A rental car is kept for the whole mainland part of the trip (not re-hired per leg), split
    // across the group. Nights spent on an island stop are left out — you won't take the car there.
    const usesCarHire = legs.some(l => l.chosen.mode === 'Self-drive (small rental car)');
    let carRentalTotal = 0, carRentalDays = 0;
    if (usesCarHire) {
      let islandNights = 0;
      usableNightsRoute.forEach((key, i) => {
        if (ISLANDS[key]) islandNights += daysPerStop + (i < extraDays ? 1 : 0);
      });
      carRentalDays = Math.max(1, totalDays - islandNights);
      const daily = peak ? COST_MODEL.transport.carHire.peakDailyRate : COST_MODEL.transport.carHire.dailyRate;
      carRentalTotal = (daily * carRentalDays) / group;
      transportTotal += carRentalTotal;
    }

    // ── Optional extra flights (flashpackers) ──
    const flightLegs = [];
    if (flights && flights.length) {
      flights.forEach(([fromAirport, toAirport]) => {
        const a = AIRPORTS[fromAirport], b = AIRPORTS[toAirport];
        if (!a || !b) return;
        const km = haversineKm(a.coords, b.coords);
        flightLegs.push({ from: a.name, to: b.name, km: Math.round(km), price: flightFare(km, peak) });
      });
      transportTotal += flightLegs.reduce((s, f) => s + f.price, 0);
    }

    const grandTotal = accomTotal + foodTotal + drinksTotal + toursTotal + transportTotal;

    return {
      route: usableRoute, daysPerStop, extraDays, peak,
      totalTravelDays, nightsAvailable, tripTooShortForTravel,
      tooManyStops: nStops > totalDays,
      droppedStops: nStops > totalDays ? nightsRoute.slice(usableNightsRoute.length) : [],
      isRoundTrip,
      accomKey, accomRate, accomTotal,
      foodRate, foodTotal,
      vibeStage, drinksRate, drinksTotal,
      tourCount, toursTotal,
      legs, transportTotal,
      carRentalTotal, carRentalDays, usesCarHire,
      flightLegs,
      grandTotal,
      perDay: grandTotal / totalDays,
      groupSize: group
    };
  }

  function injectStyles() {
    if (document.getElementById('bb-itinerary-styles')) return;
    const css = document.createElement('style');
    css.id = 'bb-itinerary-styles';
    css.textContent = `
      .bb-itinerary-panel {
        font-family: ${FONT_STACK};
        color: #000;
        background: ${BRAND_YELLOW};
        border: none;
        border-bottom: 3px solid #000;
        border-radius: 0;
        padding: 32px 36px;
        margin: 0 0 36px;
        position: relative;
        overflow: hidden;
      }
      .bb-it-header {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 12px;
        margin-bottom: 18px;
        padding-right: 36px;
        position: relative;
        z-index: 1;
      }
      .bb-it-header h2 {
        font-size: 28px;
        margin: 0;
        color: #000;
        white-space: nowrap;
      }
      .bb-it-close {
        background: ${BRAND_RED};
        border: none;
        border-radius: 0;
        font-size: 22px;
        line-height: 1;
        color: #fff;
        cursor: pointer;
        width: 36px;
        height: 36px;
        display: flex;
        align-items: center;
        justify-content: center;
        position: absolute;
        top: 0;
        right: 0;
        z-index: 2;
      }
      .bb-it-close:hover { background: #9c1318; }

      .bb-it-inline-remove {
        background: none;
        border: none;
        font-size: 16px;
        line-height: 1;
        color: #000;
        cursor: pointer;
        vertical-align: middle;
        padding: 0 4px;
      }
      .bb-it-inline-remove:hover { color: ${BRAND_RED}; }

      .bb-it-steps {
        display: flex;
        gap: 6px;
        margin-bottom: 20px;
        flex-wrap: wrap;
        position: relative;
        z-index: 1;
      }
      .bb-it-step-dot {
        width: 28px; height: 28px;
        border-radius: 50%;
        background: #fff;
        color: #000;
        display: flex; align-items: center; justify-content: center;
        font-size: 13px; font-weight: bold;
        border: 2px solid ${BRAND_RED};
      }
      .bb-it-step-dot.is-active { background: ${BRAND_RED}; border-color: ${BRAND_RED}; color: #fff; }
      .bb-it-step-dot.is-done { background: ${BRAND_RED}; border-color: ${BRAND_RED}; color: #fff; }

      .bb-it-field { margin-bottom: 20px; position: relative; z-index: 1; }
      fieldset.bb-it-field { border: none; padding: 0; margin: 0 0 20px; min-width: 0; }
      .bb-it-region-fallback { margin-top: 10px; text-align: left; }
      .bb-it-region-fallback summary { cursor: pointer; font-weight: bold; }
      .bb-it-region-fallback .bb-it-choice-row {
        max-width: 380px;
        margin-left: 12px;
        align-items: flex-start;
        text-align: left;
      }
      .bb-it-field label, .bb-it-field legend {
        display: block;
        font-weight: bold;
        margin-bottom: 8px;
        font-size: 16px;
        color: #000;
        padding: 0;
      }
      .bb-it-field .bb-it-hint { font-weight: normal; color: #000; font-size: 13px; display: block; margin-top: 2px; }

      .bb-it-field select,
      .bb-it-field input[type="number"],
      .bb-it-field input[type="date"] {
        font-family: ${FONT_STACK};
        font-size: 15px;
        padding: 10px 12px;
        border: 2px solid ${BRAND_RED};
        border-radius: 0;
        width: 100%;
        max-width: 360px;
        box-sizing: border-box;
        background: #fff;
        color: #000;
      }
      .bb-it-field select:focus,
      .bb-it-field input:focus { outline: 3px solid ${BRAND_YELLOW}; outline-offset: 1px; border-color: ${BRAND_RED}; }

      .bb-it-choice-row {
        display: flex;
        flex-direction: column;
        gap: 14px;
      }
      .bb-it-choice {
        border: none;
        border-radius: 0;
        padding: 4px 0;
        cursor: pointer;
        background: none;
        color: #000;
        font-size: 14px;
        line-height: 1.4;
        display: flex;
        align-items: flex-start;
        gap: 10px;
        text-align: left;
        transition: color 0.15s;
      }
      .bb-it-choice span { text-align: left; }
      .bb-it-choice:hover { color: ${BRAND_RED}; }
      .bb-it-choice input { margin: 3px 0 0; flex-shrink: 0; }
      .bb-it-choice.is-checked strong { color: ${BRAND_RED}; }
      .bb-it-choice strong { display: block; margin-bottom: 3px; }
      .bb-it-best-for { font-weight: normal; color: #333; font-size: 13px; }

      .bb-it-vibe-row {
        display: flex;
        align-items: center;
        gap: 14px;
        max-width: 480px;
      }
      .bb-it-vibe-row input[type="range"] {
        flex: 1;
        accent-color: ${BRAND_RED};
        height: 6px;
      }
      .bb-it-vibe-end {
        font-size: 12px;
        font-weight: bold;
        letter-spacing: 0.03em;
        text-transform: uppercase;
        color: #000;
        white-space: nowrap;
      }
      .bb-it-choice span.price { color: ${BRAND_RED}; font-weight: bold; }

      .bb-it-map-hint {
        background: #fff;
        border: 2px solid ${BRAND_RED};
        border-radius: 0;
        padding: 12px 16px;
        font-size: 14px;
        margin-bottom: 14px;
        color: #000;
        position: relative;
        z-index: 1;
      }
      .bb-it-selected-tags {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin-top: 10px;
      }
      .bb-it-tag {
        background: ${BRAND_RED};
        color: #fff;
        font-size: 13px;
        font-weight: bold;
        padding: 5px 10px;
        border-radius: 14px;
        display: inline-flex;
        align-items: center;
        gap: 6px;
      }
      .bb-it-tag button {
        background: none; border: none; color: #fff; cursor: pointer;
        font-size: 14px; line-height: 1; padding: 0;
      }

      .bb-it-nav {
        display: flex;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 10px;
        margin-top: 24px;
        position: relative;
        z-index: 1;
      }
      .bb-it-btn {
        font-family: ${FONT_STACK};
        font-weight: bold;
        font-size: 14px;
        padding: 11px 22px;
        border-radius: 0;
        cursor: pointer;
        border: none;
        background: ${BRAND_RED};
        color: #fff;
      }
      .bb-it-btn:hover { background: #f7d6d8; color: ${BRAND_RED}; }
      .bb-it-btn.primary { background: ${BRAND_RED}; color: #fff; }
      .bb-it-btn.primary:hover { background: #f7d6d8; color: ${BRAND_RED}; }
      .bb-it-btn.secondary { background: ${BRAND_RED}; color: #fff; }
      .bb-it-btn.secondary:hover { background: #f7d6d8; color: ${BRAND_RED}; }
      .bb-it-btn:disabled { opacity: 0.45; cursor: not-allowed; }

      .bb-it-results { position: relative; z-index: 1; }
      .bb-it-total-card {
        background: ${BRAND_RED};
        color: #fff;
        border-radius: 0;
        border: 2px solid ${BRAND_RED};
        padding: 20px 24px;
        margin-bottom: 22px;
        display: flex;
        flex-wrap: wrap;
        gap: 18px;
        justify-content: space-between;
        align-items: center;
      }
      .bb-it-total-card .bb-it-total-figure { font-size: 30px; font-weight: bold; line-height: 1.1; color: #fff; }
      .bb-it-total-card .bb-it-eur { font-size: 16px; font-weight: normal; color: #fff; }
      .bb-it-total-card .bb-it-perday { font-size: 14px; color: #fff; }

      .bb-it-breakdown { margin-bottom: 22px; }
      .bb-it-breakdown-row {
        display: flex;
        justify-content: space-between;
        padding: 10px 0;
        border-bottom: 1px solid ${BRAND_RED};
        font-size: 15px;
      }
      .bb-it-breakdown-row strong { color: ${BRAND_RED}; }
      .bb-it-eur { color: #000; font-size: 0.85em; }

      .bb-it-route-list { list-style: none; margin: 0 0 18px; padding: 0; }
      .bb-it-route-stop {
        display: flex;
        gap: 12px;
        padding: 10px 0;
        border-bottom: 1px dashed ${BRAND_RED};
        align-items: flex-start;
      }
      .bb-it-route-num {
        background: ${BRAND_RED};
        color: #fff;
        font-weight: bold;
        border-radius: 50%;
        width: 26px; height: 26px;
        display: flex; align-items: center; justify-content: center;
        font-size: 13px;
        flex-shrink: 0;
      }
      .bb-it-route-stop-name { font-weight: bold; }
      .bb-it-route-stop-days { color: #000; font-size: 13px; }
      .bb-it-leg {
        font-size: 13px;
        color: #000;
        margin: 4px 0 0 38px;
        padding: 6px 10px;
        background: #f7f7f7;
        border-radius: 6px;
        display: inline-block;
      }

      .bb-it-hostel-suggestion {
        margin: 6px 0 0 38px;
        font-size: 13px;
      }
      .bb-it-hostel-suggestion a { color: ${BLUE_LINK}; font-weight: bold; text-decoration: none; }
      .bb-it-hostel-suggestion a:hover { text-decoration: underline; }

      .bb-it-disclaimer {
        font-size: 12.5px;
        color: #000;
        border-top: 1px solid ${BRAND_RED};
        padding-top: 14px;
        margin-top: 18px;
        line-height: 1.5;
      }

      .bb-it-loading {
        text-align: center;
        padding: 40px 0;
        font-size: 15px;
        color: #000;
      }

      @media (max-width: 600px) {
        .bb-itinerary-panel { padding: 24px 20px; }
        .bb-it-header { padding-right: 44px; }
        .bb-it-header h2 { font-size: 22px; }
        .bb-it-total-card { flex-direction: column; align-items: flex-start; }

        body.bb-split-active {
          overflow: hidden;
        }
        body.bb-split-active .sa-hostel-map-shell {
          position: fixed !important;
          top: 0;
          left: 0;
          width: 100%;
          height: 50vh !important;
          z-index: 9000;
        }
        body.bb-split-active #bb-itinerary-mount {
          position: fixed;
          top: 50vh;
          left: 0;
          width: 100%;
          height: 50vh;
          z-index: 9001;
          overflow-y: auto;
          background: #fff;
          margin: 0;
        }
        body.bb-split-active #bb-itinerary-mount .bb-itinerary-panel {
          margin: 0;
          min-height: 100%;
          box-sizing: border-box;
        }
      }

      /* ── Spain additions: GetYourGuide tours (same tokens as the rest of the builder) ── */
      .bb-it-tour-suggestion a { color: ${BLUE_LINK}; }
      .bb-it-tours { margin: 0 0 22px; }
      .bb-it-tour-list { margin: 0 0 12px; padding-left: 20px; font-size: 14px; }
      .bb-it-tour-list li { margin: 0 0 4px; }
      .bb-it-tour-list a { color: ${BLUE_LINK}; font-weight: bold; text-decoration: none; }
      .bb-it-tour-list a:hover { text-decoration: underline; }
      .bb-it-gyg-btn { display: inline-block; text-decoration: none; }
      .bb-it-gyg-btn:hover { text-decoration: none; }
    `;
    document.head.appendChild(css);
  }

  // ───────────────────────────────────────────────────────────────────────
  // SMALL HELPERS FOR THE CONTROLLER
  // ───────────────────────────────────────────────────────────────────────
  const SMALL_WORDS = ['de', 'del', 'la', 'las', 'los', 'el', 'y', 'i', 'en', 'a', 'the', 'and', 'of'];
  // Some hostel names are stored in capitals — show those in normal title case.
  function niceName(name) {
    const s = String(name || '');
    if (s !== s.toUpperCase()) return s;
    return s.toLowerCase().replace(/(^|[\s\-\/(])([a-zà-ÿ])/g, (m, a, b, off) => {
      const word = s.slice(off + a.length).split(/[\s\-\/()]/)[0].toLowerCase();
      return (off > 0 && SMALL_WORDS.indexOf(word) !== -1) ? m : a + b.toUpperCase();
    });
  }

  // Cleans up after a previous BB_ITINERARY_INIT (message listeners, Esc handler) so that closing
  // and re-opening the builder never stacks duplicate listeners.
  let activeCleanup = null;

  // ───────────────────────────────────────────────────────────────────────
  // MAIN CONTROLLER
  // ───────────────────────────────────────────────────────────────────────
  window.BB_ITINERARY_INIT = function (opts) {
    const mount = typeof opts.mount === 'string' ? document.querySelector(opts.mount) : opts.mount;
    const mapFrame = opts.mapFrame || null;
    const currentRegion = opts.currentRegion || null;
    if (!mount) return;

    if (activeCleanup) { activeCleanup(); activeCleanup = null; }

    injectStyles();

    // The tour guide character can sit invisible-but-clickable over parts of the page, so it is
    // suspended while the wizard is open (see closePanel() for the matching resume()).
    if (window.BB_TourGuide) window.BB_TourGuide.suspend();

    const urls = {
      regions: opts.regionsUrl || URLS.regions,
      hostels: opts.hostelsUrl || URLS.hostels,
      tours:   opts.toursUrl   || URLS.tours
    };

    let regionsData = null;
    let hostelIndex = null;
    let toursData = null;
    let dataReady = false;

    const state = {
      step: 1,
      startKey: currentRegion,
      endKey: null,
      selectedRegions: [],
      totalDays: 14,
      style: 'mid',
      accomType: null,
      transportPref: null,
      vibeStage: null,
      travelDate: '',
      groupSize: 2,
      soloWoman: false,
      surfer: false,
      digitalNomad: false,
      flights: [],
      regionListOpen: !mapFrame,   // no map on the page → the tick-list is the way in, so show it
      notice: ''
    };

    // Arrival points offered first in the start/end drop-downs.
    const GATEWAY_KEYS = ['barcelona', 'madrid', 'andalusia', 'seville', 'valencia', 'balearic-islands', 'canary-islands'];
    const DEFAULT_START = 'madrid';

    function selectableKeys() {
      return Object.keys(regionsData).filter(k => !isExcludedRegion(k, regionsData) && regionsData[k].center);
    }
    function regionName(key) {
      return regionsData && regionsData[key] ? regionsData[key].name : key;
    }
    function bestForLabel(key) {
      const bf = regionsData && regionsData[key] && regionsData[key].bestFor;
      return bf && bf.length ? bf.join(', ') : '';
    }
    function vibeReadout(stage) {
      const s = COST_MODEL.drinks.stages[stage];
      const price = COST_MODEL.drinks.priceForStage(stage);
      if (stage === 0) return `${s.label} — no extra drinks cost.`;
      return `${s.label} — about ${eur(price)}/day on drinks.`;
    }

    function renderLoading() {
      mount.innerHTML = `<div class="bb-itinerary-panel"><div class="bb-it-loading">Loading the itinerary builder…</div></div>`;
    }

    function loadData() {
      renderLoading();
      Promise.all([
        fetch(urls.regions).then(r => r.json()),
        fetch(urls.hostels).then(r => r.json()),
        // The tours file is optional: without it the builder simply shows no tours.
        fetch(urls.tours).then(r => r.ok ? r.json() : null).catch(() => null)
      ]).then(([regions, hostels, tours]) => {
        regionsData = regions;
        hostelIndex = buildHostelIndex(hostels);
        toursData = tours;
        dataReady = true;
        if (!state.startKey || !regionsData[state.startKey] || isExcludedRegion(state.startKey, regionsData)) {
          state.startKey = regionsData[DEFAULT_START] ? DEFAULT_START : selectableKeys()[0];
        }
        enterSelectMode();
        renderStep();
      }).catch(() => {
        mount.innerHTML = `<div class="bb-itinerary-panel"><p>Sorry — the itinerary builder couldn’t load. Please check your connection and try again.</p></div>`;
      });
    }

    // ── Map handshake ──
    function postToMap(msg) {
      try { if (mapFrame && mapFrame.contentWindow) mapFrame.contentWindow.postMessage(msg, '*'); } catch (e) { /* map not available */ }
    }
    function sendSelectMode() {
      postToMap({ type: 'BB_SELECT_MODE', active: true, selected: state.selectedRegions, current: state.startKey });
    }

    let mapReady = false;
    function enterSelectMode() {
      if (!mapFrame) return;
      if (window.BB_WakeUpMap) window.BB_WakeUpMap();
      if (mapReady) { sendSelectMode(); return; }
      // The map may have finished loading before this listener existed, so ask it to say so again.
      postToMap({ type: 'BB_MAP_READY_CHECK' });
    }
    function exitSelectMode() {
      postToMap({ type: 'BB_SELECT_MODE', active: false });
    }
    function clearRouteFromMap() {
      postToMap({ type: 'BB_CLEAR_ROUTE' });
    }

    function onMessage(e) {
      if (e.origin !== window.location.origin) return;
      const d = e.data;
      if (!d || typeof d !== 'object') return;
      if (d.type === 'BB_MAP_READY') {
        mapReady = true;
        if (dataReady) sendSelectMode();
      } else if (d.type === 'BB_REGION_TOGGLED') {
        const picked = d.selected || [];
        const blocked = picked.filter(k => isExcludedRegion(k, regionsData || {}));
        if (blocked.length) {
          // A Camino line was tapped. It can't be a stop here, so drop it and put the map back as it was.
          state.selectedRegions = picked.filter(k => blocked.indexOf(k) === -1);
          state.notice = 'camino';
          sendSelectMode();
        } else {
          state.selectedRegions = picked;
          state.notice = '';
        }
        if (state.step === 1) renderStep();
      }
    }
    window.addEventListener('message', onMessage);

    function handleEscapeKey(e) {
      if (e.key === 'Escape') closePanel();
    }
    document.addEventListener('keydown', handleEscapeKey);

    function onResize() { updateSplitScreen(); }
    window.addEventListener('resize', onResize, { passive: true });

    activeCleanup = function () {
      window.removeEventListener('message', onMessage);
      document.removeEventListener('keydown', handleEscapeKey);
      window.removeEventListener('resize', onResize);
    };

    const TOTAL_STEPS = 6;

    function stepDots() {
      let html = '<div class="bb-it-steps">';
      for (let i = 1; i <= TOTAL_STEPS; i++) {
        const cls = i < state.step ? 'is-done' : i === state.step ? 'is-active' : '';
        html += `<div class="bb-it-step-dot ${cls}">${i < state.step ? '✓' : i}</div>`;
      }
      html += '</div>';
      return html;
    }

    function panelShell(innerHTML) {
      const isFirstRender = !mount.querySelector('.bb-itinerary-panel');
      mount.innerHTML = `
        <div class="bb-itinerary-panel" role="region" aria-label="Itinerary builder">
          <div class="bb-it-header">
            <h2 tabindex="-1" id="bb-it-heading">Build your own itinerary — step ${state.step} of ${TOTAL_STEPS}</h2>
            <button class="bb-it-close" aria-label="Close itinerary builder" id="bb-it-close-btn">&times;</button>
          </div>
          ${stepDots()}
          ${innerHTML}
        </div>`;
      const closeBtn = document.getElementById('bb-it-close-btn');
      if (closeBtn) closeBtn.addEventListener('click', closePanel);
      if (!isFirstRender) {
        const heading = document.getElementById('bb-it-heading');
        if (heading) heading.focus();
      }
    }

    function closePanel() {
      exitSelectMode();
      clearRouteFromMap();
      mount.innerHTML = '';
      mount.style.display = 'none';
      document.body.classList.remove('bb-split-active');
      if (window.BB_TourGuide) window.BB_TourGuide.resume();
      if (activeCleanup) { activeCleanup(); activeCleanup = null; }
      const openBtn = document.getElementById('bb-it-open-btn');
      if (openBtn) { openBtn.style.display = ''; openBtn.setAttribute('aria-expanded', 'false'); openBtn.focus(); }
    }

    // ── STEP 1: Starting point + regions to visit ──────────────────────
    function renderStep1() {
      const allKeys = selectableKeys();
      const byName = (a, b) => regionsData[a].name.localeCompare(regionsData[b].name);
      const gateways = GATEWAY_KEYS.filter(k => allKeys.indexOf(k) !== -1);
      const otherKeys = allKeys.filter(k => gateways.indexOf(k) === -1).sort(byName);
      const visitKeys = [...allKeys].sort(byName);

      const optionList = (selectedKey) => [
        `<optgroup label="Main arrival points">`,
        ...gateways.map(k => `<option value="${k}" ${selectedKey === k ? 'selected' : ''}>${esc(regionsData[k].name)}</option>`),
        `</optgroup>`,
        `<optgroup label="All other regions">`,
        ...otherKeys.map(k => `<option value="${k}" ${selectedKey === k ? 'selected' : ''}>${esc(regionsData[k].name)}</option>`),
        `</optgroup>`
      ].join('');

      const tagsHTML = state.selectedRegions.length
        ? `<div class="bb-it-selected-tags">${state.selectedRegions.map(k =>
            `<span class="bb-it-tag">${esc(regionName(k))}<button type="button" data-remove-region="${k}" aria-label="Remove ${esc(regionName(k))}">&times;</button></span>`
          ).join('')}</div>`
        : `<p class="bb-it-hint">No regions selected yet${mapFrame ? ' — click the coloured areas on the map above to add them' : ' — tick them in the list below'}.</p>`;

      const noticeHTML = state.notice === 'camino'
        ? `<div class="bb-it-map-hint">The Camino routes can’t be added as stops here. <a href="${URLS.camino}" style="color:${BRAND_RED};font-weight:bold;">See our Camino de Santiago guide →</a></div>`
        : '';

      const mapInstructions = mapFrame
        ? `<div class="bb-it-map-hint" id="bb-it-map-instructions">👆 Click a coloured region on the map above to add it to your trip — a pop-up will also show you what it’s best for (beaches, nightlife, hiking and more). Click it again to remove it. Your starting region is highlighted on the map. The blue Camino lines are there for reference.</div>`
        : '';

      panelShell(`
        <div class="bb-it-field">
          <label for="bb-it-start">Where are you starting from?</label>
          <select id="bb-it-start">${optionList(state.startKey)}</select>
          <span class="bb-it-hint">Pick the region you’re arriving in — change it if you’re flying in somewhere else.</span>
        </div>
        <div class="bb-it-field">
          <label for="bb-it-end">Where do you need to end up?</label>
          <select id="bb-it-end">
            <option value="" ${!state.endKey ? 'selected' : ''}>Same as starting point (round trip)</option>
            ${optionList(state.endKey)}
          </select>
          <span class="bb-it-hint">Most people fly home from where they started — but if you’re flying out from somewhere else (e.g. in at Barcelona, out from Seville), pick it here.</span>
        </div>
        <div class="bb-it-field">
          <strong id="bb-it-regions-heading">Which other regions do you want to visit?</strong>
          ${mapInstructions}
          ${noticeHTML}
          ${tagsHTML}
          <details class="bb-it-region-fallback" ${state.regionListOpen ? 'open' : ''}>
            <summary>${mapFrame ? 'Can’t use the map? Pick regions from this list instead' : 'Pick your regions from this list'}</summary>
            <div class="bb-it-choice-row" style="margin-top:10px;" role="group" aria-label="Regions to visit">
              ${visitKeys.map(k => `
                <label class="bb-it-choice">
                  <input type="checkbox" data-region-checkbox="${k}" ${state.selectedRegions.includes(k) ? 'checked' : ''}>
                  <span>${esc(regionsData[k].name)}${bestForLabel(k) ? ` <span class="bb-it-best-for">— best for ${esc(bestForLabel(k))}</span>` : ''}</span>
                </label>`).join('')}
            </div>
          </details>
        </div>
        <div class="bb-it-nav">
          <span></span>
          <button class="bb-it-btn primary" id="bb-it-next" ${state.selectedRegions.length ? '' : 'disabled aria-describedby="bb-it-next-hint"'}>Next: trip length & style →</button>
          ${state.selectedRegions.length ? '' : '<span class="bb-it-hint" id="bb-it-next-hint" style="display:block;text-align:right;">Select at least one region above to continue.</span>'}
        </div>
      `);

      document.getElementById('bb-it-start').addEventListener('change', (e) => {
        state.startKey = e.target.value;
        state.selectedRegions = state.selectedRegions.filter(k => k !== state.startKey);
        state.notice = '';
        enterSelectMode();
        if (mapReady) sendSelectMode();
        renderStep();
      });
      document.getElementById('bb-it-end').addEventListener('change', (e) => {
        state.endKey = e.target.value || null;
        renderStep();
      });
      mount.querySelectorAll('[data-remove-region]').forEach(btn => {
        btn.addEventListener('click', () => {
          const key = btn.getAttribute('data-remove-region');
          state.selectedRegions = state.selectedRegions.filter(k => k !== key);
          sendSelectMode();
          renderStep();
        });
      });
      mount.querySelectorAll('[data-region-checkbox]').forEach(cb => {
        cb.addEventListener('change', (e) => {
          const key = cb.getAttribute('data-region-checkbox');
          if (e.target.checked) {
            if (!state.selectedRegions.includes(key)) state.selectedRegions.push(key);
          } else {
            state.selectedRegions = state.selectedRegions.filter(k => k !== key);
          }
          sendSelectMode();
          renderStep();
        });
      });
      const regionDetails = mount.querySelector('details');
      if (regionDetails) regionDetails.addEventListener('toggle', () => { state.regionListOpen = regionDetails.open; });
      const nextBtn = document.getElementById('bb-it-next');
      if (nextBtn) nextBtn.addEventListener('click', () => { state.step = 2; renderStep(); });
    }

    // ── STEP 2: Trip length, travel dates, group size, overall style ────
    function renderStep2() {
      const styles = [
        { key: 'frugal', label: 'Frugal', desc: 'Self-cater, camp or dorm, free activities only' },
        { key: 'mid',    label: 'Mixed',  desc: 'Menú del día at lunch, the occasional treat & tour' },
        { key: 'flash',  label: 'Flashpacker', desc: 'Restaurants and tapas, several tours, maybe flights' }
      ];
      const styleHTML = styles.map(s => `
        <label class="bb-it-choice ${state.style === s.key ? 'is-checked' : ''}">
          <input type="radio" name="bb-it-style" value="${s.key}" ${state.style === s.key ? 'checked' : ''}>
          <strong>${s.label}</strong>${s.desc}
        </label>`).join('');

      panelShell(`
        <div class="bb-it-field">
          <label for="bb-it-days">How many days is your trip?</label>
          <input type="number" id="bb-it-days" min="3" max="120" value="${state.totalDays}">
        </div>
        <div class="bb-it-field">
          <label for="bb-it-date">Roughly when are you travelling?</label>
          <input type="date" id="bb-it-date" value="${state.travelDate}">
          <span class="bb-it-hint">This lets us check whether you’ll be travelling in peak season (July–August, Christmas to Epiphany, Semana Santa), when trains, flights, ferries, car hire and beds cost noticeably more.</span>
        </div>
        <div class="bb-it-field">
          <label for="bb-it-group">How many people are travelling together?</label>
          <input type="number" id="bb-it-group" min="1" max="12" value="${state.groupSize}">
          <span class="bb-it-hint">Used to split car hire costs, and to work out private room rates if you’re sharing.</span>
        </div>
        ${state.groupSize === 1 ? `
        <div class="bb-it-field">
          <label class="bb-it-choice">
            <input type="checkbox" id="bb-it-solo-woman" ${state.soloWoman ? 'checked' : ''}>
            <span>Are you a solo woman traveller?<br>
            <span class="bb-it-hint">If so, we’ll favour hostels we’ve rated as “best for solo women” in your accommodation suggestions.</span></span>
          </label>
        </div>` : ''}
        <div class="bb-it-field">
          <label class="bb-it-choice" style="margin-bottom:8px;">
            <input type="checkbox" id="bb-it-surfer" ${state.surfer ? 'checked' : ''}>
            <span>Are you a surfer?<br>
            <span class="bb-it-hint">We’ll favour hostels we’ve rated as surfer-friendly.</span></span>
          </label>
          <label class="bb-it-choice">
            <input type="checkbox" id="bb-it-digital-nomad" ${state.digitalNomad ? 'checked' : ''}>
            <span>Are you a digital nomad?<br>
            <span class="bb-it-hint">We’ll favour hostels we’ve rated for good wifi and workspaces for remote working.</span></span>
          </label>
        </div>
        <fieldset class="bb-it-field">
          <legend>Overall travel style</legend>
          <div class="bb-it-choice-row">${styleHTML}</div>
        </fieldset>
        <div class="bb-it-field">
          <label for="bb-it-vibe">What’s the vibe?</label>
          <div class="bb-it-vibe-row">
            <span class="bb-it-vibe-end">Chill</span>
            <input type="range" id="bb-it-vibe" min="0" max="4" step="1" value="${state.vibeStage !== null ? state.vibeStage : 2}" aria-describedby="bb-it-vibe-readout">
            <span class="bb-it-vibe-end">Let’s party</span>
          </div>
          <span class="bb-it-hint" id="bb-it-vibe-readout">${vibeReadout(state.vibeStage !== null ? state.vibeStage : 2)}</span>
          <span class="bb-it-hint">This also shapes the hostels we suggest — party-leaning picks at one end, quieter ones at the other.</span>
        </div>
        <div class="bb-it-nav">
          <button class="bb-it-btn secondary" id="bb-it-back">← Back</button>
          <button class="bb-it-btn primary" id="bb-it-next">Next: accommodation →</button>
        </div>
      `);

      document.getElementById('bb-it-days').addEventListener('input', e => { state.totalDays = parseInt(e.target.value, 10) || 14; });
      document.getElementById('bb-it-date').addEventListener('input', e => { state.travelDate = e.target.value; });
      document.getElementById('bb-it-group').addEventListener('input', e => {
        state.groupSize = parseInt(e.target.value, 10) || 1;
      });
      document.getElementById('bb-it-group').addEventListener('change', () => {
        if (state.groupSize !== 1) state.soloWoman = false;
        renderStep2(); // only re-renders once the field is committed, so typing "1" then "2" doesn't steal focus mid-edit
      });
      const soloWomanCb = document.getElementById('bb-it-solo-woman');
      if (soloWomanCb) soloWomanCb.addEventListener('change', e => { state.soloWoman = e.target.checked; });
      document.getElementById('bb-it-surfer').addEventListener('change', e => { state.surfer = e.target.checked; });
      document.getElementById('bb-it-digital-nomad').addEventListener('change', e => { state.digitalNomad = e.target.checked; });
      document.getElementById('bb-it-vibe').addEventListener('input', e => {
        state.vibeStage = parseInt(e.target.value, 10);
        document.getElementById('bb-it-vibe-readout').textContent = vibeReadout(state.vibeStage);
      });
      mount.querySelectorAll('input[name="bb-it-style"]').forEach(r => r.addEventListener('change', e => {
        state.style = e.target.value;
        if (!state.accomType) {
          state.accomType = state.style === 'frugal' ? 'camping' : state.style === 'flash' ? 'privateRoom' : 'dorm';
        }
        if (!state.transportPref) {
          state.transportPref = state.style === 'frugal' ? 'bus' : 'train';
        }
        if (state.vibeStage === null) {
          state.vibeStage = state.style === 'frugal' ? 0 : state.style === 'flash' ? 4 : 2;
        }
        renderStep2();
      }));
      document.getElementById('bb-it-back').addEventListener('click', () => { state.step = 1; renderStep(); });
      document.getElementById('bb-it-next').addEventListener('click', () => { state.step = 3; renderStep(); });
    }

    // ── STEP 3: Accommodation type ───────────────────────────────────────
    function renderStep3() {
      if (!state.accomType) state.accomType = state.style === 'frugal' ? 'camping' : state.style === 'flash' ? 'privateRoom' : 'dorm';
      const A = COST_MODEL.accommodation;
      const solo = state.groupSize === 1;
      const options = [
        { key: 'camping', ...A.camping },
        { key: 'dorm', ...A.dorm },
        { key: 'privateRoom', ...A.privateRoom, price: solo ? A.privateRoom.price * 2 : A.privateRoom.price,
          label: solo ? 'Private room (whole room, travelling solo)' : A.privateRoom.label }
      ];
      const html = options.map(o => `
        <label class="bb-it-choice ${state.accomType === o.key ? 'is-checked' : ''}">
          <input type="radio" name="bb-it-accom" value="${o.key}" ${state.accomType === o.key ? 'checked' : ''}>
          <strong>${o.label}</strong>
          <span class="price">${money(o.price)} pp/night</span>
        </label>`).join('');

      panelShell(`
        <fieldset class="bb-it-field">
          <legend>Where will you mostly be sleeping?</legend>
          <div class="bb-it-choice-row">${html}</div>
          <span class="bb-it-hint">Camping is priced as a pitch at a campsite. Dorm and private-room prices rise in peak season. We’ll point to hostels with camping where we’ve tagged them.</span>
        </fieldset>
        <div class="bb-it-nav">
          <button class="bb-it-btn secondary" id="bb-it-back">← Back</button>
          <button class="bb-it-btn primary" id="bb-it-next">Next: how will you get around? →</button>
        </div>
      `);

      mount.querySelectorAll('input[name="bb-it-accom"]').forEach(r => r.addEventListener('change', e => {
        state.accomType = e.target.value;
        renderStep3();
      }));
      document.getElementById('bb-it-back').addEventListener('click', () => { state.step = 2; renderStep(); });
      document.getElementById('bb-it-next').addEventListener('click', () => { state.step = 4; renderStep(); });
    }

    // ── STEP 4: Transport preference ─────────────────────────────────────
    function renderStep4() {
      if (!state.transportPref) state.transportPref = state.style === 'frugal' ? 'bus' : 'train';
      const prefs = [
        { key: 'train', label: 'Train', desc: 'Renfe, Ouigo, Iryo and Avlo — fast and comfortable, and often cheap if you book ahead' },
        { key: 'bus',   label: 'Coach', desc: 'Alsa, FlixBus and others — slower, usually cheaper, and reaches towns the trains skip' },
        { key: 'drive', label: 'Self-drive', desc: 'Small rental car — most freedom for villages and national parks, and splits well between a group' }
      ];
      const html = prefs.map(p => `
        <label class="bb-it-choice ${state.transportPref === p.key ? 'is-checked' : ''}">
          <input type="radio" name="bb-it-transport" value="${p.key}" ${state.transportPref === p.key ? 'checked' : ''}>
          <strong>${p.label}</strong>${p.desc}
        </label>`).join('');

      panelShell(`
        <fieldset class="bb-it-field">
          <legend>How do you want to get between regions?</legend>
          <span class="bb-it-hint">We’ll use this for every leg of your trip on the mainland. Trips to the Balearic Islands, Canary Islands, Ceuta or Melilla use a flight or a ferry for that leg, whatever you pick here.</span>
          <div class="bb-it-choice-row" style="margin-top:10px;">${html}</div>
        </fieldset>
        <div class="bb-it-nav">
          <button class="bb-it-btn secondary" id="bb-it-back">← Back</button>
          <button class="bb-it-btn primary" id="bb-it-next">Next: review your trip →</button>
        </div>
      `);

      mount.querySelectorAll('input[name="bb-it-transport"]').forEach(r => r.addEventListener('change', e => {
        state.transportPref = e.target.value;
        renderStep4();
      }));
      document.getElementById('bb-it-back').addEventListener('click', () => { state.step = 3; renderStep(); });
      document.getElementById('bb-it-next').addEventListener('click', () => { state.step = 5; renderStep(); });
    }

    // ── STEP 5: Extra flights (flashpackers only) ────────────────────────
    function renderStep5_flights() {
      if (state.style !== 'flash') {
        state.step = 6;
        renderStep();
        return;
      }

      const airportOptions = Object.keys(AIRPORTS)
        .map(k => `<option value="${k}">${esc(AIRPORTS[k].name)}</option>`).join('');

      const flightRows = state.flights.map((f, i) => `
        <div class="bb-it-leg" style="display:block;margin:6px 0;">
          ${esc(AIRPORTS[f[0]] ? AIRPORTS[f[0]].name : f[0])} → ${esc(AIRPORTS[f[1]] ? AIRPORTS[f[1]].name : f[1])}
          <button type="button" data-remove-flight="${i}" class="bb-it-inline-remove" aria-label="Remove this flight">&times;</button>
        </div>`).join('');

      panelShell(`
        <div class="bb-it-field">
          <strong>Any extra flights?</strong>
          <span class="bb-it-hint">Optional — worth it for flashpackers covering big distances quickly (say Barcelona to Seville). Flights to the islands are already included automatically. Peak or off-peak pricing comes from your travel date.</span>
          <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:10px;">
            <select id="bb-it-flight-from" aria-label="Flight departure airport" style="max-width:220px;"><option value="">From…</option>${airportOptions}</select>
            <select id="bb-it-flight-to" aria-label="Flight destination airport" style="max-width:220px;"><option value="">To…</option>${airportOptions}</select>
            <button class="bb-it-btn secondary" id="bb-it-add-flight" type="button">+ Add flight</button>
          </div>
          ${flightRows}
        </div>
        <div class="bb-it-nav">
          <button class="bb-it-btn secondary" id="bb-it-back">← Back</button>
          <button class="bb-it-btn primary" id="bb-it-next">Next: review →</button>
        </div>
      `);

      document.getElementById('bb-it-add-flight').addEventListener('click', () => {
        const from = document.getElementById('bb-it-flight-from').value;
        const to = document.getElementById('bb-it-flight-to').value;
        if (from && to && from !== to) {
          state.flights.push([from, to]);
          renderStep5_flights();
        }
      });
      mount.querySelectorAll('[data-remove-flight]').forEach(btn => {
        btn.addEventListener('click', () => {
          state.flights.splice(parseInt(btn.getAttribute('data-remove-flight'), 10), 1);
          renderStep5_flights();
        });
      });
      document.getElementById('bb-it-back').addEventListener('click', () => { state.step = 4; renderStep(); });
      document.getElementById('bb-it-next').addEventListener('click', () => { state.step = 6; renderStep(); });
    }

    // ── GetYourGuide blocks ──────────────────────────────────────────────
    function gygLink(url, text) {
      return `<a href="${esc(url)}" target="_blank" rel="sponsored noopener">${text}<span class="sr-only"> (opens in a new tab)</span></a>`;
    }
    function regionTours(key) {
      const info = toursData && toursData.regions && toursData.regions[key];
      if (!info) return null;
      const tours = (info.tours || []).filter(t => t && t.url && t.title);
      if (!tours.length && !info.page) return null;
      return { tours, page: info.page || '' };
    }
    function tourSuggestionsHTML(key) {
      const info = regionTours(key);
      if (!info) return '';
      const list = info.tours.slice(0, 3).map(t =>
        `<div class="bb-it-hostel-suggestion bb-it-tour-suggestion">→ ${gygLink(t.url, esc(t.title))}</div>`
      ).join('');
      const more = info.page
        ? `<div class="bb-it-hostel-suggestion bb-it-tour-suggestion">→ ${gygLink(info.page, `More tours in ${esc(regionName(key))} on GetYourGuide`)}</div>`
        : '';
      return list + more;
    }
    function nationalToursHTML(route) {
      // Only needed when none of the stops has its own tours yet.
      const anyRegional = route.some(k => regionTours(k));
      const national = toursData && toursData.spain;
      const picks = (!anyRegional && national && Array.isArray(national.tours)) ? national.tours.filter(t => t && t.url && t.title).slice(0, 3) : [];
      const page = (national && national.page) || GYG_SPAIN;
      const list = picks.length
        ? `<ul class="bb-it-tour-list">${picks.map(t => `<li>${gygLink(t.url, esc(t.title))}</li>`).join('')}</ul>`
        : '';
      return `
        <h3 style="color:${BRAND_RED};margin:0 0 10px;font-size:20px;">Tours and activities</h3>
        <div class="bb-it-tours">
          ${list}
          <p style="margin:0 0 10px;">Skip-the-line tickets, day trips and activities for every region, all on GetYourGuide.</p>
          <a class="bb-it-btn secondary bb-it-gyg-btn" href="${esc(page)}" target="_blank" rel="sponsored noopener">Tours across Spain on GetYourGuide<span class="sr-only"> (opens in a new tab)</span></a>
          <p class="bb-it-hint" style="margin:10px 0 0;font-size:12.5px;">If you find this guide useful, please book through us. We use affiliate links to help keep the guide going, and will receive a small commission, at no extra cost to you, when you use the GetYourGuide buttons. <a href="${URLS.disclosure}" style="color:${BLUE_LINK};">More info…</a></p>
        </div>`;
    }

    // Island legs show the chosen option's note, plus the ferry as an alternative when a flight was the cheaper pick.
    function legNote(leg) {
      let note = leg.chosen.notes || '';
      const ferry = leg.options.find(o => o.mode === 'Ferry');
      if (ferry && leg.chosen.mode !== 'Ferry') {
        note += ` A ferry also runs (about ${eur(ferry.price)}) — ${ferry.notes.charAt(0).toLowerCase() + ferry.notes.slice(1)}`;
      }
      return note;
    }

    // ── STEP 6: Results ──────────────────────────────────────────────────
    function renderStep6() {
      const answers = {
        startKey: state.startKey,
        endKey: state.endKey,
        selectedRegions: state.selectedRegions,
        totalDays: state.totalDays,
        style: state.style,
        accomType: state.accomType,
        transportPref: state.transportPref,
        vibeStage: state.vibeStage,
        travelDate: state.travelDate,
        groupSize: state.groupSize,
        flights: state.style === 'flash' ? state.flights : []
      };
      const trip = computeTrip(answers, regionsData);

      // Draw the route on the map: a dashed line through the chosen regions with a numbered,
      // clickable stage marker per leg showing "Day X — A to B" and the chosen transport mode.
      const routeLegs = trip.legs
        .filter(l => l.fromCoords && l.toCoords)
        .map(l => ({
          fromCoords: l.fromCoords, toCoords: l.toCoords,
          fromName: l.from, toName: l.to,
          departDay: l.departDay, km: l.km,
          modeLabel: l.chosen.mode
        }));
      postToMap({ type: 'BB_DRAW_ROUTE', legs: routeLegs });

      const hostelCtx = {
        style: state.style,
        accomKey: trip.accomKey,
        vibeStage: state.vibeStage !== null ? state.vibeStage : 2,
        soloWoman: state.groupSize === 1 && state.soloWoman,
        surfer: state.surfer,
        digitalNomad: state.digitalNomad
      };
      const usedIds = new Set();

      const routeHTML = trip.route.map((key, i) => {
        const isReturnLeg = trip.isRoundTrip && i === trip.route.length - 1;

        let suggestionsHTML = '';
        let toursHTML = '';
        if (!isReturnLeg) {
          const sug = suggestHostelsForRegion(key, hostelIndex, hostelCtx, usedIds);
          suggestionsHTML = sug.picks.map(h => {
            const labels = hostelLabels(h);
            return `<div class="bb-it-hostel-suggestion">→ <a href="${esc(h.anchor || hostelPageUrl(key))}">${esc(niceName(h.name))}</a>${labels.length ? ` <span class="bb-it-best-for">(${esc(labels.join(' · '))})</span>` : ''}</div>`;
          }).join('');

          const pageUrl = hostelPageUrl(key);
          if (sug.picks.length) {
            suggestionsHTML += `<div class="bb-it-hostel-suggestion">→ <a href="${pageUrl}">All ${sug.total} hostels in ${esc(regionName(key))}</a></div>`;
          } else if (sug.total > 0) {
            suggestionsHTML += `<div class="bb-it-hostel-suggestion">We’re still rating the hostels here — <a href="${pageUrl}">browse all ${sug.total} in ${esc(regionName(key))} →</a></div>`;
          } else {
            suggestionsHTML += `<div class="bb-it-hostel-suggestion"><a href="${pageUrl}">Find places to stay in ${esc(regionName(key))} →</a></div>`;
          }
          toursHTML = tourSuggestionsHTML(key);
        }

        const leg = trip.legs[i];
        const legHTML = (i < trip.legs.length && leg)
          ? `<div class="bb-it-leg">Then: ${esc(leg.chosen.mode)} to ${esc(regionName(trip.route[i + 1]))} (~${leg.km}km${leg.travelDays > 0 ? `, ~${leg.travelDays} day${leg.travelDays !== 1 ? 's' : ''} travelling` : ''}) — ${money(leg.chosen.price)}${leg.chosen.mode.includes('Self-drive') ? ' fuel and tolls' : ''}${leg.isIslandLeg ? `<br><span class="bb-it-best-for">${esc(legNote(leg))}</span>` : ''}</div>`
          : '';

        const daysLabel = isReturnLeg
          ? `<span class="bb-it-route-stop-days">— fly home from here</span>`
          : (() => {
              const extra = i < trip.extraDays ? 1 : 0;
              const days = trip.daysPerStop + extra;
              return `<span class="bb-it-route-stop-days">— ${days} night${days !== 1 ? 's' : ''}</span>`;
            })();

        return `
          <li class="bb-it-route-stop" style="display:block;">
            <div style="display:flex;gap:12px;align-items:flex-start;">
              <span class="bb-it-route-num">${i + 1}</span>
              <div>
                <span class="bb-it-route-stop-name">${esc(regionName(key))}${isReturnLeg ? ' (back where you started)' : ''}</span>
                ${daysLabel}
                ${suggestionsHTML}
                ${toursHTML}
              </div>
            </div>
            ${legHTML}
          </li>`;
      }).join('');

      const flightTotal = trip.flightLegs.reduce((s, f) => s + f.price, 0);
      const legsOnlyTotal = trip.transportTotal - flightTotal - trip.carRentalTotal;

      const flightHTML = trip.flightLegs.length
        ? `<div class="bb-it-breakdown-row"><span>Extra flights (${trip.flightLegs.length})</span><strong>${money(flightTotal)}</strong></div>`
        : '';
      const carRentalHTML = trip.carRentalTotal > 0
        ? `<div class="bb-it-breakdown-row"><span>Car rental (${eur(trip.peak ? COST_MODEL.transport.carHire.peakDailyRate : COST_MODEL.transport.carHire.dailyRate)}/day × ${trip.carRentalDays} days ÷ ${trip.groupSize} ${trip.groupSize === 1 ? 'person' : 'people'})</span><strong>${money(trip.carRentalTotal)}</strong></div>`
        : '';

      const keptStopsCount = trip.isRoundTrip ? trip.route.length - 1 : trip.route.length;
      const tooManyHTML = trip.tooManyStops
        ? `<div class="bb-it-map-hint">You picked more regions than you have days for at roughly a night each. We’ve kept the first ${keptStopsCount} stops on your route and left out ${trip.droppedStops.map(k => esc(regionName(k))).join(', ')} — add more days or remove a region to fit them in.</div>`
        : '';
      const travelDaysHTML = trip.totalTravelDays > 0
        ? `<div class="bb-it-map-hint">${trip.totalTravelDays} of your ${state.totalDays} days ${trip.totalTravelDays === 1 ? 'is' : 'are'} spent travelling between regions (including the journey back to ${esc(regionName(trip.route[0]))} at the end) rather than at a stop — that’s already factored into the nights below.${trip.tripTooShortForTravel ? ' Your trip is quite tight on time for this route — consider adding a few more days, dropping a region, or choosing a faster way to travel.' : ''}</div>`
        : '';

      panelShell(`
        <div class="bb-it-results">
          ${tooManyHTML}
          ${travelDaysHTML}
          <div class="bb-it-total-card">
            <div>
              <div class="bb-it-total-figure">${eur(trip.grandTotal)}</div>
              <div class="bb-it-perday">≈ ${eur(trip.perDay)}/day per person, ${state.totalDays} days${trip.peak ? ' — travelling in PEAK season' : ' — travelling off-peak'}</div>
            </div>
          </div>

          <h3 style="color:${BRAND_RED};margin:0 0 10px;font-size:20px;">Cost breakdown</h3>
          <div class="bb-it-breakdown">
            <div class="bb-it-breakdown-row"><span>Accommodation (${COST_MODEL.accommodation[trip.accomKey].label}, ${trip.nightsAvailable} night${trip.nightsAvailable !== 1 ? 's' : ''}${trip.totalTravelDays > 0 ? ` + ${trip.totalTravelDays} on the road` : ''})</span><strong>${money(trip.accomTotal)}</strong></div>
            <div class="bb-it-breakdown-row"><span>Food (${COST_MODEL.food[state.style].label})</span><strong>${money(trip.foodTotal)}</strong></div>
            <div class="bb-it-breakdown-row"><span>Drinks (${COST_MODEL.drinks.stages[trip.vibeStage].label})</span><strong>${money(trip.drinksTotal)}</strong></div>
            <div class="bb-it-breakdown-row"><span>Tours & activities (${COST_MODEL.tours.labels[state.style]})</span><strong>${money(trip.toursTotal)}</strong></div>
            <div class="bb-it-breakdown-row"><span>Transport between stops</span><strong>${money(legsOnlyTotal)}</strong></div>
            ${carRentalHTML}
            ${flightHTML}
          </div>

          <h3 style="color:${BRAND_RED};margin:0 0 10px;font-size:20px;">Suggested route</h3>
          <ul class="bb-it-route-list">${routeHTML}</ul>

          ${nationalToursHTML(trip.route)}

          <div class="bb-it-disclaimer">
            All prices researched November 2026 and are realistic averages, not live fares — actual prices vary by operator, booking date and demand. Train and flight fares especially can swing well above or below these figures depending on how far ahead you book, and clubs (Ibiza above all) cost far more than the drinks estimate. Car hire is priced for a small car; drivers under 25 usually pay an extra daily surcharge. Hostel suggestions come from the hostels we have rated so far — regions still being rated link to the full hostel list instead. Use this as a planning guide, then check exact prices closer to your travel dates.
          </div>

          <div class="bb-it-map-hint" style="text-align:center;">
            Not sure this is the trip for you? <a href="${URLS.itineraries}" style="color:${BRAND_RED};font-weight:bold;">See our pre-built suggested itineraries →</a>
          </div>

          <div class="bb-it-nav">
            <button class="bb-it-btn secondary" id="bb-it-back">← Adjust answers</button>
            <a class="bb-it-btn secondary" id="bb-it-email" href="#" aria-label="Email me this itinerary" style="text-decoration:none;display:inline-flex;align-items:center;">✉ Email me this itinerary</a>
            <button class="bb-it-btn secondary" id="bb-it-restart">Start over</button>
          </div>
        </div>
      `);

      document.getElementById('bb-it-back').addEventListener('click', () => { state.step = state.style === 'flash' ? 5 : 4; renderStep(); });
      document.getElementById('bb-it-restart').addEventListener('click', () => {
        state.step = 1; state.selectedRegions = []; state.flights = []; state.notice = '';
        clearRouteFromMap();
        enterSelectMode();
        if (mapReady) sendSelectMode();
        renderStep();
      });

      // ── Email me this itinerary ──
      // A plain mailto: link — no backend, works everywhere, and the person edits the message in
      // their own mail client. The body stays compact because mail clients limit mailto: length.
      document.getElementById('bb-it-email').addEventListener('click', function (e) {
        e.preventDefault();

        const lines = [];
        lines.push(`My Backpackers Bible itinerary — ${state.totalDays} days, ${eur(trip.grandTotal)} total, ~${eur(trip.perDay)}/day pp`);
        lines.push('');
        lines.push('ROUTE:');
        trip.route.forEach((key, i) => {
          const isReturnLeg = trip.isRoundTrip && i === trip.route.length - 1;
          if (isReturnLeg) {
            lines.push(`${i + 1}. ${regionName(key)} — back where you started`);
          } else {
            const extra = i < trip.extraDays ? 1 : 0;
            const nights = trip.daysPerStop + extra;
            lines.push(`${i + 1}. ${regionName(key)} (${nights} night${nights !== 1 ? 's' : ''})`);
          }
        });
        if (trip.totalTravelDays > 0) {
          lines.push(`(${trip.totalTravelDays} day${trip.totalTravelDays !== 1 ? 's' : ''} of travel between stops, included above)`);
        }
        lines.push('');
        lines.push('COST BREAKDOWN:');
        lines.push(`Accommodation: ${eur(trip.accomTotal)} | Food: ${eur(trip.foodTotal)} | Drinks: ${eur(trip.drinksTotal)}`);
        lines.push(`Tours: ${eur(trip.toursTotal)} | Transport: ${eur(legsOnlyTotal)}${trip.carRentalTotal > 0 ? ` | Car rental: ${eur(trip.carRentalTotal)}` : ''}${flightTotal > 0 ? ` | Flights: ${eur(flightTotal)}` : ''}`);
        lines.push('');
        lines.push('See the full breakdown at backpackersbible.com — prices researched November 2026, real fares vary by operator and date.');

        const body = lines.join('\n');
        const subject = `My ${state.totalDays}-day Spain backpacking itinerary`;
        const mailto = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

        // Some mail clients choke on long mailto: links — fail gracefully rather than produce a dead link.
        if (mailto.length > 1500) {
          alert('This itinerary is a bit long to email directly — try screenshotting this page instead, or removing a few stops to shorten it.');
          return;
        }
        window.location.href = mailto;
      });
    }

    function isMobileViewport() {
      return window.innerWidth <= 600;
    }

    function updateSplitScreen() {
      const shouldSplit = isMobileViewport() && state.step === 1 && !!mapFrame;
      document.body.classList.toggle('bb-split-active', shouldSplit);
    }

    function renderStep() {
      if (!dataReady) { loadData(); return; }
      updateSplitScreen();
      if (state.step === 1) renderStep1();
      else if (state.step === 2) renderStep2();
      else if (state.step === 3) renderStep3();
      else if (state.step === 4) renderStep4();
      else if (state.step === 5) renderStep5_flights();
      else renderStep6();
    }

    mount.style.display = '';
    renderStep();

    const heading = document.getElementById('bb-it-heading');
    if (heading) heading.focus();
  };

})();
