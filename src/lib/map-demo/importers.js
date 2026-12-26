// Works out what was pasted or opened in the importer, and reads it.
//
//   notes    free text from a notes app or a chat          → notes.js
//   table    rows and columns: CSV / TSV files, cells copied from Sheets,
//            Excel or Notion, Markdown tables, Google Takeout's "Saved" CSVs,
//            JSON lists of objects. The columns are guessed and can be
//            corrected before anything is looked up.
//   places   files that carry their own pins: KML (Google My Maps),
//            GeoJSON, Google Takeout's "Saved Places.json". Nothing is
//            looked up for a place that comes with coordinates.
//
// Every reader ends in the same item shape as notes.js, plus optional
// lat / lng / address / status.

import { parseNotes, sectionLabels } from './notes.js';
import { keywordCategories } from './categories.js';
import { parseScore, cleanScore, isValidLatLng, uniq } from './util.js';

const NOTE_MAX = 200;
const URL_RE = /https?:\/\/[^\s<>()"']+/i;
const blank = () => ({ name: '', note: '', area: '', section: '', categories: [], done: false, rating: null, url: '', raw: '' });
const text = (v) => (v == null ? '' : String(v)).replace(/\s+/g, ' ').trim();
const realPin = (lat, lng) => isValidLatLng(lat, lng) && !(Number(lat) === 0 && Number(lng) === 0);

// ── tables ───────────────────────────────────────────────────────────────
export const ROLES = [
  { key: 'name', text: 'Place name' },
  { key: 'note', text: 'Note' },
  { key: 'area', text: 'Area / address' },
  { key: 'url', text: 'Map link' },
  { key: 'score', text: 'Score' },
  { key: 'status', text: 'Been there?' },
  { key: 'labels', text: 'Labels' },
  { key: 'lat', text: 'Latitude' },
  { key: 'lng', text: 'Longitude' },
  { key: 'skip', text: 'Ignore' },
];
// Checked in this order; the first that fits a heading wins.
const HEADING = [
  ['lat', /^(lat|latitude)$/],
  ['lng', /^(lng|lon|long|longitude)$/],
  ['url', /\b(url|link|maps?|website|web)\b/],
  ['name', /^(name|title|place|places|venue|spot|restaurant|cafe|bar|shop|business( name)?|place name|location name|what)$/],
  ['score', /\b(score|rating|ratings|stars?|rate|out of)\b/],
  ['status', /\b(visited|been|status|done|tried|went|checked)\b/],
  ['labels', /\b(type|category|categories|cuisine|tags?|labels?|kind|genre)\b/],
  ['area', /\b(area|neighbou?rhood|district|location|address|city|where|town|suburb|region|mrt|station)\b/],
  ['note', /\b(notes?|comments?|remarks?|description|desc|why|order|review|thoughts|details?|recommend\w*|what to)\b/],
];
const roleOfHeading = (h) => (HEADING.find(([, re]) => re.test(text(h).toLowerCase())) || [null])[0];

/** Split delimited text into rows of cells. Handles quotes, doubled quotes and line breaks inside quotes. */
export function parseDelimited(input, delim = ',') {
  const s = String(input || '').replace(/^﻿/, '').replace(/\r\n?/g, '\n');
  const rows = [];
  let row = [];
  let cur = '';
  let quoted = false;
  for (let i = 0; i < s.length; i += 1) {
    const ch = s[i];
    if (quoted) {
      if (ch === '"' && s[i + 1] === '"') { cur += '"'; i += 1; } else if (ch === '"') quoted = false; else cur += ch;
    } else if (ch === '"' && !cur.trim()) quoted = true;
    else if (ch === delim) { row.push(cur); cur = ''; } else if (ch === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; } else cur += ch;
  }
  row.push(cur);
  rows.push(row);
  return rows.map((r) => r.map(text)).filter((r) => r.some(Boolean));
}

function markdownTable(lines) {
  return lines
    .filter((l) => !/^\|?\s*:?-{2,}/.test(l.trim()))
    .map((l) => l.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(text))
    .filter((r) => r.some(Boolean));
}

/** The delimiter a CSV-ish first line most likely uses. */
function guessDelimiter(line) {
  const count = (d) => line.split(d).length - 1;
  return [',', ';', '\t'].sort((a, b) => count(b) - count(a))[0];
}

/** Rows of cells if the text is a table, else null. */
function sniffTable(input, fileName = '') {
  const ext = (String(fileName).match(/\.(\w+)$/) || ['', ''])[1].toLowerCase();
  const lines = String(input || '').replace(/\r\n?/g, '\n').split('\n').filter((l) => l.trim());
  if (!lines.length) return null;
  if (ext === 'tsv') return parseDelimited(input, '\t');
  if (ext === 'csv') return parseDelimited(input, guessDelimiter(lines[0]));
  // Markdown: most lines are | a | b |
  const piped = lines.filter((l) => /^\s*\|.*\|\s*$/.test(l));
  if (piped.length >= 2 && piped.length >= lines.length * 0.7) return markdownTable(piped);
  // Cells copied from a spreadsheet arrive separated by tabs.
  const tabbed = lines.filter((l) => l.includes('\t'));
  if (lines.length >= 2 && tabbed.length >= lines.length * 0.7) return parseDelimited(input, '\t');
  // Pasted CSV: only when the first line reads like column headings.
  const d = guessDelimiter(lines[0]);
  const head = lines[0].split(d).map(text);
  if (lines.length >= 2 && head.length >= 2 && head.filter((h) => roleOfHeading(h)).length >= 2 && head.every((h) => h.length <= 30)) {
    return parseDelimited(input, d);
  }
  return null;
}

/**
 * Guess what each column holds.
 * @returns {{headers:string[], rows:string[][], hasHeader:boolean, roles:string[]}}
 */
export function readTable(allRows) {
  const width = Math.max(...allRows.map((r) => r.length));
  const grid = allRows.map((r) => Array.from({ length: width }, (_, i) => r[i] || ''));
  const first = grid[0] || [];
  const hasHeader = grid.length > 1 && first.some((c) => roleOfHeading(c)) && !first.some((c) => URL_RE.test(c));
  return { ...guessRoles(grid, hasHeader), hasHeader };
}

/** Re-guess after the "first row is headings" box is changed. */
export function guessRoles(grid, hasHeader) {
  const width = grid[0]?.length || 0;
  const headers = Array.from({ length: width }, (_, i) => (hasHeader ? grid[0][i] : '') || `Column ${i + 1}`);
  const rows = hasHeader ? grid.slice(1) : grid;
  const col = (i) => rows.map((r) => r[i]).filter(Boolean);
  const roles = Array(width).fill('');
  const taken = (role) => roles.includes(role);
  if (hasHeader) {
    headers.forEach((h, i) => {
      const role = roleOfHeading(h);
      if (role && (role === 'note' || role === 'labels' || !taken(role))) roles[i] = role;
    });
  }
  // What the cells themselves say.
  for (let i = 0; i < width; i += 1) {
    if (roles[i]) continue;
    const cells = col(i);
    if (!cells.length) { roles[i] = 'skip'; continue; }
    if (!taken('url') && cells.filter((c) => URL_RE.test(c)).length >= cells.length * 0.6) roles[i] = 'url';
  }
  if (!taken('name')) {
    // The first column of ordinary words.
    const i = roles.findIndex((r, k) => !r && col(k).some((c) => /[a-z]/i.test(c)));
    if (i >= 0) roles[i] = 'name';
  }
  const free = roles.map((r, i) => (r ? -1 : i)).filter((i) => i >= 0);
  // With no headings: second column is where it is when there are three or more, the rest are notes.
  free.forEach((i, n) => { roles[i] = !hasHeader && n === 0 && free.length > 1 && !taken('area') ? 'area' : 'note'; });
  return { headers, rows, roles };
}

const YES = /^(y|yes|yep|true|x|✓|✔|☑|✅|done|visited|been|went|tried|1)\b/i;
const NOT_AGAIN = /(not again|wouldn.?t|won.?t|never|skip|avoid|no return|meh|bad)/i;

/** Turn table rows into items, using the role chosen for each column. */
export function tableToItems({ rows, roles }) {
  const at = (role) => roles.map((r, i) => (r === role ? i : -1)).filter((i) => i >= 0);
  const scoreCols = at('score');
  // "4.5" alone: out of 5 if nothing in the column is above 5, else out of 10.
  const outOf = (i) => (Math.max(0, ...rows.map((r) => Number(r[i])).filter(Number.isFinite)) <= 5 ? 5 : 10);
  const scale = Object.fromEntries(scoreCols.map((i) => [i, outOf(i)]));
  return rows.map((r) => {
    const cells = (role) => at(role).map((i) => r[i]).filter(Boolean);
    const item = blank();
    const [name] = cells('name');
    const link = cells('url').map((c) => (c.match(URL_RE) || [''])[0]).find(Boolean) || '';
    item.url = link || (URL_RE.test(name || '') ? name.match(URL_RE)[0] : '');
    item.name = URL_RE.test(name || '') ? '' : (name || '');
    item.area = cells('area').join(', ').slice(0, 120);
    item.note = cells('note').join('. ').slice(0, NOTE_MAX);
    for (const i of scoreCols) {
      if (item.rating != null || !r[i]) continue;
      const n = Number(r[i].replace(',', '.'));
      item.rating = parseScore(r[i]) ?? (Number.isFinite(n) ? cleanScore((n / scale[i]) * 10) : null);
    }
    if (item.rating == null) item.rating = parseScore(item.note);
    const status = cells('status').join(' ');
    if (NOT_AGAIN.test(status)) item.status = 'done';
    else if (YES.test(status)) item.done = true;
    item.categories = uniq(cells('labels').flatMap((c) => c.split(/\s*[,;/|]\s*/)).filter(Boolean)
      .flatMap((c) => (keywordCategories(c).length ? keywordCategories(c) : [c[0].toUpperCase() + c.slice(1)]))).slice(0, 6);
    const lat = Number(cells('lat')[0]);
    const lng = Number(cells('lng')[0]);
    if (cells('lat').length && cells('lng').length && realPin(lat, lng)) Object.assign(item, { lat, lng });
    item.raw = r.filter(Boolean).join(', ');
    return item;
  }).filter((item) => item.name || item.url || item.lat != null);
}

// ── map files ────────────────────────────────────────────────────────────
const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
/** Text inside an XML element: CDATA unwrapped, HTML removed, entities decoded. */
function xmlText(s) {
  return text(String(s || '')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<br\s*\/?>/gi, '. ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#(\d+);/g, (m, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (m, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&(\w+);/g, (m, n) => ENTITIES[n] ?? m))
    .replace(/(\. )+/g, '. ').replace(/^\. |\.? $/g, '');
}
const tag = (xml, name) => (xml.match(new RegExp(`<${name}\\b[^>]*>([\\s\\S]*?)</${name}>`, 'i')) || ['', ''])[1];

/** KML, as exported by Google My Maps and most map apps. Folders become headings. */
export function parseKml(xml) {
  const items = [];
  const folders = [];
  const re = /<Folder\b[^>]*>|<\/Folder>|<Placemark\b[^>]*>([\s\S]*?)<\/Placemark>/gi;
  for (let m = re.exec(xml); m; m = re.exec(xml)) {
    if (/^<\/Folder/i.test(m[0])) { folders.pop(); continue; }
    if (/^<Folder/i.test(m[0])) {
      const rest = xml.slice(m.index + m[0].length);
      const upTo = rest.search(/<Placemark|<Folder/i);
      folders.push(xmlText(tag(upTo < 0 ? rest : rest.slice(0, upTo), 'name')));
      continue;
    }
    const body = m[1];
    const point = tag(body, 'Point');
    const [lng, lat] = tag(point, 'coordinates').trim().split(',').map(Number);
    const here = sectionLabels(folders[folders.length - 1] || '');
    const item = { ...blank(), name: xmlText(tag(body, 'name')), section: here.section, categories: [...here.categories], done: here.done };
    const about = xmlText(tag(body, 'description'));
    item.url = (about.match(URL_RE) || [''])[0];
    item.note = about.replace(URL_RE, '').trim().slice(0, NOTE_MAX);
    item.rating = parseScore(item.note);
    if (point && realPin(lat, lng)) Object.assign(item, { lat, lng });
    item.raw = item.name;
    if (item.name || item.lat != null) items.push(item);
  }
  return items;
}

/** GeoJSON, including Google Takeout's "Saved Places.json" in both its old and new shapes. */
export function parseGeoJson(data) {
  const features = data?.type === 'Feature' ? [data] : Array.isArray(data?.features) ? data.features : [];
  return features.map((f) => {
    const p = f?.properties || {};
    const loc = p.location || p.Location || {};
    const geo = loc['Geo Coordinates'] || {};
    const item = blank();
    item.name = text(p.name || p.Name || p.Title || p.title || loc.name || loc['Business Name']);
    item.address = text(loc.address || loc.Address || p.address);
    item.url = text(p.google_maps_url || p['Google Maps URL'] || p.url || p.link);
    item.note = text(p.Comment || p.comment || p.note || p.Note || p.description).slice(0, NOTE_MAX);
    item.rating = parseScore(item.note);
    item.country = text(loc.country_code || loc['Country Code']).toUpperCase().slice(0, 2);
    const [lng, lat] = f?.geometry?.type === 'Point' ? f.geometry.coordinates : [Number(geo.Longitude), Number(geo.Latitude)];
    if (realPin(lat, lng)) Object.assign(item, { lat: Number(lat), lng: Number(lng) });
    // Takeout sometimes has no name, only the address.
    if (!item.name && item.address) item.name = item.address.split(',')[0];
    item.raw = item.name;
    return item;
  }).filter((item) => item.name || item.url || item.lat != null);
}

// ── the front door ───────────────────────────────────────────────────────
/**
 * @param {string} input     pasted text or a file's contents
 * @param {string} fileName  the file's name, if it came from a file
 * @returns {{kind:'notes'|'places', label:string, items:object[]}
 *          |{kind:'table', label:string, table:object, grid:string[][]}}
 */
export function readImport(input, fileName = '') {
  const s = String(input || '').replace(/^﻿/, '');
  const head = s.trimStart().slice(0, 300);

  if (/^<\?xml|^<kml|<Placemark/i.test(head) || /\.kml$/i.test(fileName)) {
    return { kind: 'places', label: 'Map file (KML)', items: parseKml(s) };
  }
  if (/^[[{]/.test(head)) {
    try {
      const data = JSON.parse(s);
      if (data?.type === 'FeatureCollection' || data?.type === 'Feature') {
        return { kind: 'places', label: 'Map file (GeoJSON)', items: parseGeoJson(data) };
      }
      const list = Array.isArray(data) ? data : Object.values(data || {}).find(Array.isArray);
      if (list?.length && list.every((x) => x && typeof x === 'object' && !Array.isArray(x))) {
        const keys = uniq(list.flatMap((x) => Object.keys(x).filter((k) => typeof x[k] !== 'object' || x[k] == null)));
        const grid = [keys, ...list.map((x) => keys.map((k) => text(x[k])))];
        return { kind: 'table', label: 'List of records (JSON)', grid, table: readTable(grid) };
      }
    } catch { /* not JSON after all: read it as notes */ }
  }
  const grid = sniffTable(s, fileName);
  if (grid && grid.length && Math.max(...grid.map((r) => r.length)) >= 2) {
    return { kind: 'table', label: 'Table', grid, table: readTable(grid) };
  }
  return { kind: 'notes', label: 'Notes', items: parseNotes(s) };
}
