// The Cafe Finder demo. Reading, labels, hours, pins and clusters are the app's own modules;
// this file only wires them to a smaller screen with made-up places.
import 'maplibre-gl/dist/maplibre-gl.css';
import maplibregl from 'maplibre-gl';
import { createMap } from './map.js';
import { mainOf, inMain, groupOf } from './categories.js';
import { iconMarkup } from './icons.js';
import { openFor, clock, dayName } from './details.js';
import { distanceMeters, formatDistance, walkTime, formatScore, h } from './util.js';
import { mainLabels } from './labels.js';
import { readPlaces } from './read.js';
import { SAMPLES } from './sample.js';

const FRIDAY = 5;
const STATUS = [['new', 'Haven’t been'], ['again', 'Would go back'], ['done', 'Wouldn’t go back']];
// The score is shown on its own, so leave it out of the note.
const noteOnly = (p) => p.note.replace(/^\d{1,2}(\.\d)?\s*\/\s*(5|10)(\.\s*)?/, '');
const svg = (name, size) => { const s = document.createElement('span'); s.innerHTML = iconMarkup(name, size); return s.firstChild; };

function mapStyle(data) {
  const line = (w) => ['interpolate', ['linear'], ['zoom'], 10, w, 15, w * 3];
  const names = (filter, minzoom, size) => ({
    type: 'symbol', source: 'stations', minzoom, filter,
    layout: { 'text-field': ['get', 'name'], 'text-font': ['Barlow'], 'text-size': size, 'text-anchor': 'top', 'text-offset': [0, 0.5], 'text-max-width': 7 },
    paint: { 'text-color': '#8b94ad', 'text-halo-color': '#12151d', 'text-halo-width': 1.4 },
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
      { id: 'sea', type: 'background', paint: { 'background-color': '#0a0d13' } },
      { id: 'land', type: 'fill', source: 'land', paint: { 'fill-color': '#181c27' } },
      { id: 'coast', type: 'line', source: 'land', paint: { 'line-color': '#39425c', 'line-width': 1 } },
      { id: 'rail', type: 'line', source: 'rail', layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': ['get', 'color'], 'line-width': line(1.6), 'line-opacity': 0.62 } },
      { id: 'stops', type: 'circle', source: 'stations', minzoom: 11.4, paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 11, 1.6, 15, 4.5], 'circle-color': '#181c27', 'circle-stroke-color': '#a3abc1', 'circle-stroke-width': 1.2 } },
      { id: 'near', type: 'line', source: 'near', layout: { 'line-cap': 'round' }, paint: { 'line-color': '#4da3ff', 'line-width': 2.5, 'line-dasharray': [0.2, 2] } },
      { id: 'names-big', ...names(['>', ['get', 'n'], 1], 11, 11.5) },
      { id: 'names', ...names(['==', ['get', 'n'], 1], 12.6, 11) },
    ],
  };
}

export async function mountMapDemo(root) {
  const $ = (name) => root.querySelector(`[data-${name}]`);
  const note = $('note');
  const state = { types: new Set(), labels: new Set(), status: new Set(['new', 'again']), open: null, me: { lat: 1.2968, lng: 103.8462 } };
  let read = readPlaces(note.value);
  let map = null;

  // Within a row, a place needs to match any choice; across rows, it has to pass them all.
  const flip = (set, k) => (set.has(k) ? set.delete(k) : set.add(k));
  const openChoice = () => (state.open == null ? null : { day: FRIDAY, minute: state.open });
  const passes = (p, skip) =>
    (skip === 'type' || !state.types.size || [...state.types].some((t) => inMain(p.labels, t)))
    && (skip === 'label' || !state.labels.size || [...state.labels].some((l) => p.labels.includes(l)))
    && (skip === 'status' || state.status.has(p.status))
    && (skip === 'open' || state.open == null || openFor(p.details, openChoice()).open);
  const shown = () => read.places.filter((p) => passes(p))
    .map((p) => ({ ...p, meters: distanceMeters(state.me, p) })).sort((a, b) => a.meters - b.meters);
  const look = (p) => {
    const m = mainOf(p.labels);
    return { colors: m.types.map((t) => t.color), icon: m.types[0]?.icon, extras: m.extras || [] };
  };

  function toggles(el, items) {
    const had = el.contains(document.activeElement) ? document.activeElement.dataset.k : null;
    el.replaceChildren(...items.map((i) => {
      const b = h('button', { type: 'button', onclick: () => { i.pick(); render(); } }, i.icon && svg(i.icon, 18), i.text, i.n != null && h('span', String(i.n)));
      b.dataset.k = i.text;
      b.setAttribute('aria-pressed', String(i.on));
      if (i.color) b.style.setProperty('--c', i.color);
      return b;
    }));
    if (had) [...el.children].find((b) => b.dataset.k === had)?.focus({ preventScroll: true });
  }

  function renderFilters() {
    const { places } = read;
    toggles($('types'), [
      { text: 'All', icon: 'all', color: '#e9ebf2', on: !state.types.size, pick: () => state.types.clear() },
      ...mainLabels.filter((m) => places.some((p) => inMain(p.labels, m.name))).map((m) => (
        { text: { Restaurants: 'Food' }[m.tab] || m.tab, icon: m.icon, color: m.color, on: state.types.has(m.name), pick: () => flip(state.types, m.name) })),
    ]);
    toggles($('status'), STATUS.map(([k, text]) => ({
      text, on: state.status.has(k), n: places.filter((p) => p.status === k && passes(p, 'status')).length,
      pick: () => { // as in the app: the last two are opposites, and one always stays on
        if (state.status.has(k)) { if (state.status.size > 1) state.status.delete(k); return; }
        state.status.add(k);
        if (k === 'again') state.status.delete('done');
        if (k === 'done') state.status.delete('again');
      },
    })));
    const tally = new Map();
    places.forEach((p) => p.labels.filter((l) => groupOf(l) !== 'main').forEach((l) => tally.set(l, (tally.get(l) || 0) + 1)));
    const top = [...tally].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 5).map(([l]) => l);
    state.labels.forEach((l) => { if (!top.includes(l)) top.push(l); });
    toggles($('labels'), top.map((l) => ({ text: l, on: state.labels.has(l), pick: () => flip(state.labels, l) })));

    const slider = $('open'), minute = Number(slider.value);
    const late = minute >= 1440;
    const words = `Open ${late ? `${dayName(FRIDAY)} night` : dayName(FRIDAY)} at ${clock(minute)}`;
    $('open-text').textContent = words;
    slider.setAttribute('aria-valuetext', words);
    $('open-on').checked = state.open != null;
    const base = places.filter((p) => passes(p, 'open'));
    const bars = [];
    for (let m = 480; m <= 1620; m += 30) bars.push([m, base.filter((p) => openFor(p.details, { day: FRIDAY, minute: m }).open).length]);
    const most = Math.max(1, ...bars.map(([, n]) => n));
    $('hist').replaceChildren(...bars.map(([m, n]) => {
      const i = document.createElement('i');
      i.style.height = `${(n / most) * 100}%`;
      if (state.open === m) i.className = 'on';
      return i;
    }));
  }

  function renderList() {
    const list = shown();
    $('count').textContent = `${list.length} of ${read.places.length} places, closest first`;
    $('rows').replaceChildren(...(list.length ? list.map((p, i) => {
      const { colors, icon } = look(p);
      const dot = h('span.dot', i < 3 ? i + 1 : svg(icon, 15));
      dot.style.background = colors[1] ? `linear-gradient(135deg, ${colors[0]} 0 50%, ${colors[1]} 50%)` : colors[0];
      const until = state.open == null ? null : openFor(p.details, openChoice()).until;
      const extra = p.labels.filter((l) => groupOf(l) !== 'main').slice(0, 2).join(', ');
      return h('li', h('button', { type: 'button', class: p.status === 'done' ? 'is-done' : '', onclick: () => map?.focus(p.id) },
        dot,
        h('span.what', h('b', p.name), h('small', [until != null && `till ${clock(until)}`, p.rating != null && `${formatScore(p.rating)}/10`, extra, noteOnly(p)].filter(Boolean).join(' · ') || p.area)),
        h('span.far', formatDistance(p.meters), h('small', walkTime(p.meters)))));
    }) : [h('li.empty', 'Nothing matches. Loosen a filter.')]));
    map?.setPlaces(list.map((p, i) => ({ id: p.id, lat: p.lat, lng: p.lng, title: p.name, ...look(p), faded: p.status === 'done', rank: i < 3 ? i + 1 : 0 })));
    const first = list[0];
    map?.raw.getSource('near')?.setData({ type: 'FeatureCollection', features: first ? [{ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: [[state.me.lng, state.me.lat], [first.lng, first.lat]] } }] : [] });
  }

  function renderRead() {
    const { places, missing, kind } = read;
    const scored = places.filter((p) => p.rating != null).length;
    const been = places.filter((p) => p.status !== 'new').length;
    const s = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
    $('read').replaceChildren(h('b', `Read as a ${kind === 'table' ? 'table' : 'note'}: ${s(places.length, 'place')}, ${s(scored, 'score')}, ${been} visited.`), ' ',
      missing.length ? `Not in this sample: ${missing.slice(0, 2).join(', ')}${missing.length > 2 ? ` and ${missing.length - 2} more` : ''}. The real app would search the map.`
        : 'Edit a line and watch the map.');
  }
  const render = () => { renderFilters(); renderList(); };
  const reread = () => {
    read = readPlaces(note.value);
    // Drop filters that no longer match anything in the note.
    state.types.forEach((t) => { if (!read.places.some((p) => inMain(p.labels, t))) state.types.delete(t); });
    state.labels.forEach((l) => { if (!read.places.some((p) => p.labels.includes(l))) state.labels.delete(l); });
    renderRead(); render();
  };

  let timer = 0;
  note.addEventListener('input', () => {
    clearTimeout(timer); timer = setTimeout(reread, 120);
    root.querySelectorAll('[data-sample]').forEach((b) => b.setAttribute('aria-pressed', 'false'));
  });
  root.querySelectorAll('[data-sample]').forEach((b) => b.addEventListener('click', () => {
    root.querySelectorAll('[data-sample]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    note.value = SAMPLES[b.dataset.sample];
    note.scrollTop = 0;
    reread();
    if (read.places.length) map?.fit([...read.places, state.me], { maxZoom: 13 });
  }));
  root.querySelectorAll('[data-show]').forEach((b) => b.addEventListener('click', () => {
    root.dataset.view = b.dataset.show;
    root.querySelectorAll('[data-show]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  }));
  $('open').addEventListener('input', (e) => { state.open = Number(e.target.value); render(); });
  $('open-on').addEventListener('change', (e) => { state.open = e.target.checked ? Number($('open').value) : null; render(); });

  renderRead(); render();

  const msg = $('map-msg');
  try {
    const data = (await import('./singapore.json')).default;
    const hoursNow = (p) => { const c = openChoice() || { now: true }; const o = openFor(p.details, c); return { open: o.open, text: `${o.open ? 'Open' : 'Closed'} ${c.now ? 'now' : 'then'}${o.until != null ? `, till ${clock(o.until)}` : ''}` }; };
    map = createMap($('map'), {
      center: [1.3, 103.862], zoom: 11.3, styleUrl: mapStyle(data), maxBounds: [[103.5, 1.12], [104.2, 1.52]],
      options: { minZoom: 9.5, maxZoom: 16, cooperativeGestures: true, fadeDuration: 0 },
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
    me.on('drag', () => { frame ||= requestAnimationFrame(() => { frame = 0; const at = me.getLngLat(); state.me = { lat: at.lat, lng: at.lng }; renderList(); }); });
    msg.hidden = true;
    renderList();
    map.fit([...read.places.filter((p) => state.status.has(p.status)), state.me], { maxZoom: 13 });
  } catch (error) {
    console.warn(error);
    map = null;
    msg.textContent = 'The map could not start in this browser. The list still works.';
    root.querySelector('.hint').hidden = true;
  }
}
