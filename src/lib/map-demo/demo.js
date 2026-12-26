// The Cafe Finder demo. Reading, labels, hours, pins and clusters are the app's own modules;
// this file only wires them to a smaller screen with made-up places.
import 'maplibre-gl/dist/maplibre-gl.css';
import maplibregl from 'maplibre-gl';
import { createMap } from './map.js';
import { mainOf } from './categories.js';
import { openFor, clock } from './details.js';
import { distanceMeters, formatDistance, formatScore, h } from './util.js';
import { readPlaces } from './read.js';

// Most of the island: near enough to tell the pins apart, with the south coast still in view.
const ISLAND = [[103.665, 1.22], [104.032, 1.45]];
// The score is shown on its own, so leave it out of the note.
const noteOnly = (p) => p.note.replace(/^\d{1,2}(\.\d)?\s*\/\s*(5|10)(\.\s*)?/, '');

function mapStyle(data) {
  const line = (w) => ['interpolate', ['linear'], ['zoom'], 10, w, 15, w * 3];
  const names = (filter, minzoom, size) => ({
    type: 'symbol', source: 'stations', minzoom, filter,
    layout: { 'text-field': ['get', 'name'], 'text-font': ['Barlow'], 'text-size': size, 'text-anchor': 'top', 'text-offset': [0, 0.5], 'text-max-width': 7 },
    paint: { 'text-color': '#6f635a', 'text-halo-color': '#fbf5ea', 'text-halo-width': 1.4 },
  });
  return {
    version: 8,
    sources: {
      land: { type: 'geojson', data: data.land, attribution: 'Land: data.gov.sg. Rail: <a href="https://github.com/cheeaun/sgraildata">sgraildata</a> (ODbL)' },
      rail: { type: 'geojson', data: data.rail },
      stations: { type: 'geojson', data: data.stations },
      near: { type: 'geojson', data: { type: 'FeatureCollection', features: [] } },
    },
    layers: [
      // No sea: the land lies straight on whatever is behind the map.
      { id: 'land', type: 'fill', source: 'land', paint: { 'fill-color': '#fbf5ea' } },
      { id: 'coast', type: 'line', source: 'land', paint: { 'line-color': '#b9703f', 'line-width': 1 } },
      { id: 'rail', type: 'line', source: 'rail', layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': ['get', 'color'], 'line-width': line(1.6), 'line-opacity': 0.5 } },
      { id: 'stops', type: 'circle', source: 'stations', minzoom: 11.4, paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 11, 1.6, 15, 4.5], 'circle-color': '#fbf5ea', 'circle-stroke-color': '#a4968a', 'circle-stroke-width': 1.2 } },
      { id: 'near', type: 'line', source: 'near', layout: { 'line-cap': 'round' }, paint: { 'line-color': '#1f6fd6', 'line-width': 2.5, 'line-dasharray': [0.2, 2] } },
      { id: 'names-big', ...names(['>', ['get', 'n'], 1], 11, 11.5) },
      { id: 'names', ...names(['==', ['get', 'n'], 1], 12.6, 11) },
    ],
  };
}

export async function mountMapDemo(root) {
  const $ = (name) => root.querySelector(`[data-${name}]`);
  const note = $('note');
  const state = { me: { lat: 1.2968, lng: 103.8462 } };
  let read = readPlaces(note.value);
  let map = null;

  // Closest first. Places marked as not worth going back to stay off the map, as in the app.
  const shown = () => read.places.filter((p) => p.status !== 'done')
    .map((p) => ({ ...p, meters: distanceMeters(state.me, p) })).sort((a, b) => a.meters - b.meters);
  const look = (p) => {
    const m = mainOf(p.labels);
    return { colors: m.types.map((t) => t.color), icon: m.types[0]?.icon, extras: m.extras || [] };
  };

  function render() {
    const list = shown();
    $('closest').replaceChildren(...(list.length ? ['Closest to you: ', h('b', list[0].name), `, ${formatDistance(list[0].meters)}`] : ['No places in the note yet']));
    map?.setPlaces(list.map((p, i) => ({ id: p.id, lat: p.lat, lng: p.lng, title: p.name, ...look(p), rank: i < 3 ? i + 1 : 0 })));
    const first = list[0];
    map?.raw.getSource('near')?.setData({ type: 'FeatureCollection', features: first ? [{ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: [[state.me.lng, state.me.lat], [first.lng, first.lat]] } }] : [] });
  }

  function renderRead() {
    const { places, missing } = read;
    const skip = places.filter((p) => p.status === 'done').length;
    $('read').textContent = missing.length
      ? `Not in this sample: ${missing.slice(0, 2).join(', ')}${missing.length > 2 ? ` and ${missing.length - 2} more` : ''}. The real app would search the map.`
      : `Found ${places.length} place${places.length === 1 ? '' : 's'}${skip ? `, ${skip} not worth going back to` : ''}. Edit the note and watch the map.`;
  }
  const reread = () => { read = readPlaces(note.value); renderRead(); render(); };

  let timer = 0;
  note.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(reread, 120); });

  renderRead(); render();

  const msg = $('map-msg');
  try {
    const data = (await import('./singapore.json')).default;
    const hoursNow = (p) => { const o = openFor(p.details, { now: true }); return { open: o.open, text: `${o.open ? 'Open' : 'Closed'} now${o.until != null ? `, till ${clock(o.until)}` : ''}` }; };
    map = createMap($('map'), {
      center: [1.3, 103.862], zoom: 11.3, styleUrl: mapStyle(data), maxBounds: [[103.35, 0.9], [104.35, 1.75]],
      options: { minZoom: 8.6, maxZoom: 16, cooperativeGestures: true, fadeDuration: 0 },
      popupFor: (id) => {
        const p = read.places.find((x) => x.id === id);
        const o = hoursNow(p);
        return h('div', h('b', p.name), h('p', [p.area, ...p.labels.slice(0, 4)].join(' · ')), h('p', { class: o.open ? 'open' : '' }, o.text),
          p.rating != null && h('p', `Your score: ${formatScore(p.rating)}/10`), noteOnly(p) && h('p', `“${noteOnly(p)}”`));
      },
    });
    await new Promise((ok, no) => { map.raw.once('load', ok); map.raw.once('error', (e) => no(e.error)); });
    const dot = h('div.me-dot', { title: 'You are here. Drag me.' });
    const me = new maplibregl.Marker({ element: dot, draggable: true }).setLngLat(state.me).addTo(map.raw);
    dot.style.zIndex = '15';
    let frame = 0;
    me.on('drag', () => { frame ||= requestAnimationFrame(() => { frame = 0; const at = me.getLngLat(); state.me = { lat: at.lat, lng: at.lng }; render(); }); });
    msg.hidden = true;
    render();
    map.raw.fitBounds(ISLAND, { padding: { top: 8, bottom: 8, left: 14, right: 22 }, duration: 0 });
  } catch (error) {
    console.warn(error);
    map = null;
    msg.textContent = 'The map could not start in this browser.';
  }
}
