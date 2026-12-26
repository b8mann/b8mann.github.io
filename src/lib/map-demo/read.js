// Pasted text → places on the map, using the app's own readers.
import { readImport, tableToItems } from './importers.js';
import { autoCategories, uniqLabels } from './labels-of.js';
import { statusOf, STATUS_TAG } from './util.js';
import { scoring } from './labels.js';
import { findPlace, hoursOf } from './sample.js';

export function readPlaces(input) {
  const got = readImport(input);
  const items = got.kind === 'table' ? tableToItems(got.table) : got.items;
  const places = [], missing = [];
  for (const item of items) {
    const hit = findPlace(item.name);
    if (!hit) { if (item.name) missing.push(item.name); continue; }
    if (places.some((p) => p.id === hit.name)) continue;
    const rating = item.rating;
    const been = item.done || rating != null;
    places.push({
      id: hit.name, name: hit.name, area: hit.area, lat: hit.lat, lng: hit.lng,
      note: item.note, rating,
      status: item.status || statusOf({ rating, note: item.note, tags: been ? [STATUS_TAG.done] : [] }, scoring.goAgainFrom),
      labels: uniqLabels(autoCategories({ osmValue: hit.osmValue, name: hit.name, text: `${item.note} ${item.section}`, extra: [...hit.extra, ...item.categories] })),
      details: { hours: hoursOf(hit), tz: 480 },
    });
  }
  return { kind: got.kind === 'table' ? 'table' : 'notes', places, missing };
}
