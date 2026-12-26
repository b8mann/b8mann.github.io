// Small shared helpers. No dependencies.

/** Great-circle distance in metres between two {lat, lng} points. */
export function distanceMeters(a, b) {
  const R = 6371000;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(s)));
}

export function formatDistance(m) {
  if (m == null || Number.isNaN(m)) return '';
  if (m < 950) return `${Math.max(10, Math.round(m / 10) * 10)} m`;
  if (m < 10000) return `${(m / 1000).toFixed(1)} km`;
  return `${Math.round(m / 1000)} km`;
}

/** Rough walking time at ~4.8 km/h, only shown for short distances. */
export function walkTime(m) {
  if (m == null || m > 3000) return '';
  return `${Math.max(1, Math.round(m / 80))} min walk`;
}

export function debounce(fn, ms) {
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), ms);
  };
}

export function newId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

/** Case-insensitive de-duplication that keeps the first spelling seen. */
export function uniq(list) {
  const seen = new Set();
  const out = [];
  for (const item of list) {
    const s = String(item ?? '').trim();
    const k = s.toLowerCase();
    if (!s || seen.has(k)) continue;
    seen.add(k);
    out.push(s);
  }
  return out;
}

export function isValidLatLng(lat, lng) {
  return (
    Number.isFinite(lat) && Number.isFinite(lng) &&
    Math.abs(lat) <= 90 && Math.abs(lng) <= 180 && !(lat === 0 && lng === 0)
  );
}

/**
 * Find a score such as "7.5/10", "9/10" or "4.8/5" in a piece of text and
 * return it on a 0–`max` scale (one decimal), or null if there is none.
 */
export function parseScore(text, max = 10) {
  const m = String(text || '').match(/(\d{1,2}(?:\.\d)?)\s*\/\s*(10|5)\b/);
  if (!m) return null;
  const value = Number(m[1]);
  const outOf = Number(m[2]);
  if (!(value >= 0 && value <= outOf)) return null;
  return Math.round((value / outOf) * max * 10) / 10;
}

/** A stored score, or null when missing or out of range. */
export function cleanScore(value, max = 10) {
  if (value === null || value === undefined || value === '') return null;
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 && n <= max ? Math.round(n * 10) / 10 : null;
}

/** 8 → "8", 7.5 → "7.5" */
export const formatScore = (n) => (n == null ? '' : String(Math.round(n * 10) / 10));

/** Ray-casting test. `polygon` is a list of [lng, lat] corners. */
export function pointInPolygon(lat, lng, polygon) {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i, i += 1) {
    const [xi, yi] = polygon[i];
    const [xj, yj] = polygon[j];
    if ((yi > lat) !== (yj > lat) && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/**
 * Is a point inside the home region? Uses the region's outline when it has
 * one (a box around Singapore would also take in Johor Bahru and Batam),
 * otherwise its bounding box. A region with neither accepts everything.
 */
export function inRegion(region, point) {
  if (!point || !isValidLatLng(point.lat, point.lng)) return false;
  if (region?.outline?.length >= 3) return pointInPolygon(point.lat, point.lng, region.outline);
  if (region?.bbox?.length === 4) {
    const [w, s, e, n] = region.bbox;
    return point.lng >= w && point.lng <= e && point.lat >= s && point.lat <= n;
  }
  return true;
}

/**
 * Tiny DOM builder: h('button.primary', { onclick }, 'Save').
 * Text is always inserted as text nodes, so place names and notes coming from
 * other people or from map data can never inject HTML.
 */
export function h(spec, attrs, ...children) {
  const [tag, ...classes] = spec.split('.');
  const el = document.createElement(tag || 'div');
  if (classes.length) el.className = classes.join(' ');
  if (attrs && (typeof attrs !== 'object' || attrs instanceof Node || Array.isArray(attrs))) {
    children.unshift(attrs);
    attrs = null;
  }
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className += ` ${v}`;
    else if (k === 'dataset') Object.assign(el.dataset, v);
    else if (k in el && k !== 'list') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat(Infinity)) {
    if (c == null || c === false || c === '') continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}

/** Google Maps directions link to a place (opens the app on phones). */
export function directionsUrl(place) {
  const p = new URLSearchParams({ api: '1', destination: `${place.lat},${place.lng}` });
  if (place.sourceId?.startsWith('google:')) {
    p.set('destination', place.name);
    p.set('destination_place_id', place.sourceId.slice(7));
  }
  return `https://www.google.com/maps/dir/?${p}`;
}

/** Link that shows the place itself on Google Maps. */
export function viewUrl(place) {
  if (place.link && /^https:\/\//.test(place.link)) return place.link;
  const p = new URLSearchParams({ api: '1', query: [place.name, place.address].filter(Boolean).join(', ') });
  if (place.sourceId?.startsWith('google:')) p.set('query_place_id', place.sourceId.slice(7));
  return `https://www.google.com/maps/search/?${p}`;
}

// ── status ───────────────────────────────────────────────────────────────
// A place is one of: 'new' (not been), 'again' (been, would go again: stays
// on the map with a tick) or 'done' (been, finished with it: hidden unless
// asked for). It is saved in the place's `status` field, with a matching tag
// kept alongside so older copies of the app still understand it.
export const STATUSES = ['new', 'again', 'done'];
export const STATUS_TAG = { new: 'Not been', again: 'Will go again', done: 'Been' };

/**
 * A place's status. Places saved before the `status` field existed only have
 * tags, and there a plain "Been" was ambiguous, so the score settles it:
 * a score below `goAgainFrom` (in the score field or written in the note)
 * means done; otherwise a place you have been to stays on the map.
 */
export function statusOf(place, goAgainFrom = 7) {
  if (STATUSES.includes(place?.status)) return place.status;
  const tags = (place?.tags || []).map((t) => String(t).trim().toLowerCase());
  if (tags.includes('will go again')) return 'again';
  if (tags.includes('been')) {
    const score = cleanScore(place.rating) ?? parseScore(place.note);
    return score != null && score < goAgainFrom ? 'done' : 'again';
  }
  return 'new';
}

// ── one document per place ───────────────────────────────────────────────
function hash36(text) {
  let x = 0x811c9dc5;
  for (const ch of String(text)) {
    x ^= ch.codePointAt(0);
    x = Math.imul(x, 0x01000193) >>> 0;
  }
  return x.toString(36);
}

/**
 * The id a place is stored under. It is worked out from the place itself (its
 * map-data id, or failing that its name and position), so saving the same
 * place twice writes the same record instead of making a copy.
 */
export function placeKey(place) {
  const sid = String(place?.sourceId || '').trim();
  if (sid) return `s_${sid.replace(/[^\w-]/g, '_').slice(0, 180)}`;
  const name = String(place?.name || '').trim().toLowerCase().replace(/\s+/g, ' ');
  const cell = (n) => Math.round(Number(n) * 10000); // about 11 m
  return `m_${hash36(name)}_${cell(place?.lat)}_${cell(place?.lng)}`.replace(/-/g, 'n');
}

/**
 * Groups of places that are the same place saved more than once: the same
 * map-data id, or close together with (nearly) the same name.
 * @param {(a: string, b: string) => number} similarity  0..1 name likeness
 * @returns {object[][]} each group has two or more places, best one first
 */
export function duplicateGroups(places, similarity) {
  const groups = [];
  for (const p of places) {
    const home = groups.find((g) => g.some((q) => (p.sourceId && p.sourceId === q.sourceId)
      || (distanceMeters(p, q) < 80 && similarity(p.name, q.name) >= 0.85)));
    if (home) home.push(p); else groups.push([p]);
  }
  // Keep the copy someone has put work into; failing that, the oldest.
  const worth = (p) => (p.note ? 2 : 0) + (cleanScore(p.rating) != null ? 2 : 0)
    + (statusOf(p) !== 'new' ? 1 : 0) + ((p.updatedAt || 0) > (p.createdAt || 0) ? 1 : 0);
  return groups.filter((g) => g.length > 1)
    .map((g) => g.sort((a, b) => worth(b) - worth(a) || (a.createdAt || 0) - (b.createdAt || 0)));
}
