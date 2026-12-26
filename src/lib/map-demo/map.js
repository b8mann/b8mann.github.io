// Everything that touches the map library (MapLibre GL) lives here, behind a
// small interface, so the rest of the app never deals with map internals.
// The dark basemap itself comes from the style URL in config.js.
//
// How places are drawn:
//   - Zoomed in, each place is a pin. Its colour and symbol come from its
//     type label (two types = two-colour pin); small corner dots show extra
//     main labels such as Veg friendly. Closer still, names appear beside pins.
//   - Zoomed out, pins that would overlap merge into a ring with a count. The
//     ring's colours show the mix of types inside it. Clicking it zooms in.
// Changes for the portfolio: MapLibre is imported, extra options can be passed, and `raw` is exposed.
import maplibregl from 'maplibre-gl';

import { iconMarkup } from './icons.js';

const FOCUS_ZOOM = 15.5;
const CLUSTER_BELOW_ZOOM = 14;   // at this zoom and closer, never merge pins
const CLUSTER_RADIUS = 36;       // pixels: pins closer than this merge
const NAMES_FROM_ZOOM = 14.6;    // show names beside pins from here

/** One colour fills the pin; two split it down the middle. */
function fill(colors) {
  const [a, b] = colors;
  return b ? `linear-gradient(135deg, ${a} 0 50%, ${b} 50% 100%)` : a;
}

function pinElement({ colors, icon, extras = [], faded, rank, draft, title }) {
  const wrap = document.createElement('div');
  wrap.className = 'pin-wrap';
  const pin = document.createElement('div');
  pin.className = ['pin', faded ? 'is-faded' : '', rank ? 'is-ranked' : '', draft ? 'is-draft' : ''].filter(Boolean).join(' ');
  pin.style.background = fill(draft ? ['#ffffff'] : colors);
  const inner = document.createElement('span');
  inner.className = 'pin-in';
  if (rank) {
    const b = document.createElement('b');
    b.textContent = String(rank);
    inner.append(b);
  } else {
    inner.innerHTML = iconMarkup(icon || 'pin', 13);
  }
  pin.append(inner);
  wrap.append(pin);
  extras.slice(0, 2).forEach((x, i) => {
    const dot = document.createElement('i');
    dot.className = `pin-extra pin-extra-${i}`;
    dot.style.background = x.color;
    dot.title = x.name;
    wrap.append(dot);
  });
  if (title) {
    const name = document.createElement('span');
    name.className = 'pin-name';
    name.textContent = title;
    wrap.append(name);
    wrap.title = title;
    wrap.setAttribute('aria-label', title);
  }
  if (rank) wrap.style.zIndex = String(10 - rank);
  return wrap;
}

/** A ring whose coloured segments show how many of each type are inside. */
function clusterElement(members) {
  const tally = new Map();
  members.forEach((m) => tally.set(m.item.colors[0], (tally.get(m.item.colors[0]) || 0) + 1));
  let from = 0;
  const stops = [...tally].sort((a, b) => b[1] - a[1]).map(([color, n]) => {
    const to = from + (n / members.length) * 100;
    const stop = `${color} ${from.toFixed(1)}% ${to.toFixed(1)}%`;
    from = to;
    return stop;
  });
  const el = document.createElement('button');
  el.type = 'button';
  el.className = 'cluster';
  el.style.background = `conic-gradient(${stops.join(', ')})`;
  const size = members.length >= 20 ? 46 : members.length >= 8 ? 40 : 34;
  el.style.width = `${size}px`;
  el.style.height = `${size}px`;
  const count = document.createElement('span');
  count.textContent = String(members.length);
  el.append(count);
  el.setAttribute('aria-label', `${members.length} places here. Zoom in.`);
  return el;
}

/**
 * @param {HTMLElement} el
 * @param {{center:number[], zoom:number, styleUrl:string, maxBounds?:number[][],
 *          popupFor:(id:string)=>Node,
 *          onLongPress:(pos:{lat:number,lng:number})=>void}} opts
 *   center is [lat, lng].
 */
export function createMap(el, { center, zoom, styleUrl, maxBounds, popupFor, onLongPress, options = {} }) {
  const map = new maplibregl.Map({
    container: el,
    style: styleUrl,
    center: [center[1], center[0]],
    zoom,
    attributionControl: { compact: true },
    dragRotate: false,
    pitchWithRotate: false,
    ...options,
    ...(maxBounds ? { maxBounds } : {}), // [[west, south], [east, north]]: the map cannot be dragged past this
  });
  map.touchZoomRotate.disableRotation();
  map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'bottom-right');

  const markers = new Map(); // id → { marker, item, element }
  let clusters = [];         // cluster markers currently on the map
  const popup = new maplibregl.Popup({ offset: 40, maxWidth: '290px', focusAfterOpen: false });
  let openId = null;
  let meMarker = null;
  let spotMarker = null;
  let draftMarker = null;
  let bottomCover = 0;

  popup.on('close', () => { openId = null; });

  function openPopup(id) {
    const entry = markers.get(id);
    if (!entry) return;
    popup.setLngLat([entry.item.lng, entry.item.lat]).setDOMContent(popupFor(id));
    if (!popup.isOpen()) popup.addTo(map);
    openId = id;
  }

  /** Decide, for the current zoom, which pins merge and which names fit. */
  function layout() {
    clusters.forEach((c) => c.remove());
    clusters = [];
    const z = map.getZoom();
    const entries = [...markers.values()];
    entries.forEach((e) => { e.element.style.display = ''; e.element.classList.remove('show-name'); });

    if (z < CLUSTER_BELOW_ZOOM) {
      const groups = [];
      for (const e of entries) {
        if (e.item.rank || e.item.id === openId) continue; // the nearest three and the open pin always stand alone
        const p = map.project([e.item.lng, e.item.lat]);
        const g = groups.find((x) => Math.hypot(x.x - p.x, x.y - p.y) < CLUSTER_RADIUS);
        if (g) {
          g.members.push(e);
          g.x += (p.x - g.x) / g.members.length;
          g.y += (p.y - g.y) / g.members.length;
        } else groups.push({ x: p.x, y: p.y, members: [e] });
      }
      for (const g of groups) {
        if (g.members.length < 2) continue;
        g.members.forEach((e) => { e.element.style.display = 'none'; });
        const lat = g.members.reduce((s, e) => s + e.item.lat, 0) / g.members.length;
        const lng = g.members.reduce((s, e) => s + e.item.lng, 0) / g.members.length;
        const element = clusterElement(g.members);
        element.addEventListener('click', (ev) => {
          ev.stopPropagation();
          const bounds = new maplibregl.LngLatBounds();
          g.members.forEach((e) => bounds.extend([e.item.lng, e.item.lat]));
          map.fitBounds(bounds, {
            maxZoom: 16.5,
            padding: { top: 90, bottom: bottomCover + 60, left: 70, right: 70 },
            duration: 500,
          });
        });
        clusters.push(new maplibregl.Marker({ element, anchor: 'center' }).setLngLat([lng, lat]).addTo(map));
      }
      return;
    }

    if (z < NAMES_FROM_ZOOM) return;
    // Names: nearest-ranked pins first, then the rest; skip any that would overlap.
    const box = map.getContainer();
    const taken = [];
    const ordered = [...entries].sort((a, b) => (b.item.rank ? 1 : 0) - (a.item.rank ? 1 : 0));
    for (const e of ordered) {
      const p = map.project([e.item.lng, e.item.lat]);
      if (p.x < -20 || p.y < 0 || p.x > box.clientWidth || p.y > box.clientHeight + 40) continue;
      const w = Math.min(170, e.item.title.length * 6.6 + 12);
      const rect = { l: p.x + 14, t: p.y - 30, r: p.x + 14 + w, b: p.y - 12 };
      const pinRect = { l: p.x - 15, t: p.y - 38, r: p.x + 15, b: p.y };
      const clash = taken.some((o) => rect.l < o.r && rect.r > o.l && rect.t < o.b && rect.b > o.t);
      taken.push(pinRect);
      if (clash) continue;
      taken.push(rect);
      e.element.classList.add('show-name');
    }
  }
  map.on('moveend', layout);

  // Right-click on desktop; press-and-hold on phones (iOS sends no contextmenu
  // event, so the hold is timed by hand).
  let lastLongPress = 0;
  const longPress = (lngLat) => {
    if (Date.now() - lastLongPress < 1000) return;
    lastLongPress = Date.now();
    onLongPress?.({ lat: lngLat.lat, lng: lngLat.lng });
  };
  map.on('contextmenu', (e) => longPress(e.lngLat));
  let holdTimer = null;
  let holdStart = null;
  const cancelHold = () => { clearTimeout(holdTimer); holdTimer = null; };
  map.on('touchstart', (e) => {
    cancelHold();
    if (e.originalEvent?.touches?.length !== 1) return;
    holdStart = e.point;
    const at = e.lngLat;
    holdTimer = setTimeout(() => longPress(at), 650);
  });
  map.on('touchmove', (e) => {
    if (!holdTimer || !holdStart) return;
    if (Math.hypot(e.point.x - holdStart.x, e.point.y - holdStart.y) > 10) cancelHold();
  });
  map.on('touchend', cancelHold);
  map.on('touchcancel', cancelHold);

  return {
    raw: map,
    /**
     * Replace all pins.
     * `items` = [{id, lat, lng, title, colors:[..], icon, extras:[{name,color}], faded, rank}]
     */
    setPlaces(items) {
      const keepOpen = openId;
      markers.forEach(({ marker }) => marker.remove());
      markers.clear();
      // Ranked pins are added last so they sit on top.
      const ordered = [...items].sort((a, b) => (a.rank ? 1 : 0) - (b.rank ? 1 : 0));
      for (const item of ordered) {
        const element = pinElement(item);
        element.addEventListener('click', (e) => {
          e.stopPropagation();
          if (openId === item.id) popup.remove();
          else openPopup(item.id);
        });
        const marker = new maplibregl.Marker({ element, anchor: 'bottom' })
          .setLngLat([item.lng, item.lat])
          .addTo(map);
        markers.set(item.id, { marker, item, element });
      }
      // Keep an open popup open (and fresh) across re-renders.
      if (keepOpen && markers.has(keepOpen)) openPopup(keepOpen);
      else if (popup.isOpen()) popup.remove();
      layout();
    },

    /**
     * Tell the map how much of its bottom edge is covered by the phone's
     * bottom sheet, so pins and popups are placed in the part you can see.
     */
    setBottomCover(px) {
      bottomCover = Math.max(0, px || 0);
    },

    /** Centre on a pin and open its popup. */
    focus(id) {
      const entry = markers.get(id);
      if (!entry) return;
      openPopup(id);
      map.easeTo({
        center: [entry.item.lng, entry.item.lat],
        zoom: Math.max(map.getZoom(), FOCUS_ZOOM),
        offset: [0, 80 - bottomCover / 2], // leaves room for the popup above the pin
        duration: 450,
      });
    },

    closePopups() {
      if (popup.isOpen()) popup.remove();
    },

    /** Blue "you are here" dot. Pass null to remove. */
    setMe(me) {
      if (!me) {
        meMarker?.remove();
        meMarker = null;
        return;
      }
      if (!meMarker) {
        const dot = document.createElement('div');
        dot.className = 'me-dot';
        dot.title = 'You are here';
        meMarker = new maplibregl.Marker({ element: dot, anchor: 'center' }).setLngLat([me.lng, me.lat]).addTo(map);
      } else {
        meMarker.setLngLat([me.lng, me.lat]);
      }
    },

    /** A marker for the spot distances are being measured from (not your own location). Pass null to remove. */
    setSpot(pos) {
      spotMarker?.remove();
      spotMarker = null;
      if (!pos) return;
      const el = document.createElement('div');
      el.className = 'spot-dot';
      el.title = `Measuring from ${pos.name || 'here'}`;
      spotMarker = new maplibregl.Marker({ element: el, anchor: 'center' }).setLngLat([pos.lng, pos.lat]).addTo(map);
    },

    /** Temporary pin shown while a new place is being added. Pass null to remove. */
    setDraft(pos) {
      draftMarker?.remove();
      draftMarker = null;
      if (!pos) return;
      const element = pinElement({ colors: ['#ffffff'], icon: 'pin', draft: true });
      element.style.zIndex = '20';
      element.style.pointerEvents = 'none';
      draftMarker = new maplibregl.Marker({ element, anchor: 'bottom' }).setLngLat([pos.lng, pos.lat]).addTo(map);
    },

    /** Zoom so that all given {lat, lng} points are visible. */
    fit(points, { maxZoom = 15.5 } = {}) {
      if (!points.length) return;
      if (points.length === 1) {
        this.setView(points[0], Math.min(maxZoom, 15));
        return;
      }
      const bounds = new maplibregl.LngLatBounds();
      points.forEach((p) => bounds.extend([p.lng, p.lat]));
      map.fitBounds(bounds, {
        maxZoom,
        padding: { top: 70, bottom: bottomCover + 40, left: 50, right: 50 },
        duration: 500,
      });
    },

    setView(pos, z) {
      map.easeTo({
        center: [pos.lng, pos.lat],
        zoom: z ?? map.getZoom(),
        offset: [0, -bottomCover / 2],
        duration: 0,
      });
    },

    /** Keep the map within [[west, south], [east, north]]; null lets it roam. */
    setBounds(bounds) {
      map.setMaxBounds?.(bounds || null);
    },

    getCenter() {
      const c = map.getCenter();
      return { lat: c.lat, lng: c.lng };
    },

    /** Call after the map's container changes size. */
    resized() {
      map.resize();
    },
  };
}
