// Turns pasted notes into a list of candidate places.
//
// Written for the way people keep lists in a phone notes app:
//
//   Cafes
//   - Nylon Coffee Roasters – best flat white
//   - [x] Tiong Bahru Bakery (kouign amann!)
//       - go before 10am
//   Bars:
//   • Atlas @ Bugis
//   • https://maps.app.goo.gl/abc123
//
// Headings become labels ("Cafes" → Cafe; your own short heading such as
// "Non veg" is kept as written). Text in brackets, after a dash or colon, and
// scores like 9/10 become the note. Sub-bullets are added to the note of the
// bullet above them. Ticked checkboxes ([x], [v], ☑) and "Been / Visited"
// headings mark a place as visited.
//
// It also copes with the messier things people paste:
//   - several names on one line: "Atlas, Native, Sago House, Jigger & Pony"
//     or "Bars: Atlas; Native; Sago House"
//   - a label and one place on a line: "dessert: Cloud Nine Gelato"
//   - chat exports: "[12/03/24, 21:14] Priya: Atlas bar" loses its prefix
//   - emoji used as bullets ("📍 Atlas") or as decoration ("☕ Cafes")
//   - several map links on one line: one place per link
// (Tables, spreadsheets and map files are read by importers.js.)

import { keywordCategories, canonicalLabel, groupOf } from './categories.js';
import { parseScore } from './util.js';

const BULLET = /^(?:[-*+•◦▪▫‣⁃·–—>]|\d{1,3}[.)]|[a-zA-Z][.)])\s+/;
// [ ]  [  ]  [x]  [v]  [✓]  ☐  ☑ …  Any spacing inside the brackets.
const CHECKBOX = /^(?:\[\s*([xXvV✓✔*])?\s*\]|([☐☑☒✅✓✔]))\s*/;
const GENERIC_HEADING = /\b(places?|spots?|lists?|try|want|wish ?list|to ?do|todo|notes?|singapore|sg|food|eats?|go|visit|misc|others?|new|favou?rites?|recommendations?|recs)\b/i;
const RATING = /\d{1,2}(?:\.\d)?\s*\/\s*(?:5|10)\b/;
const URL_RE = /https?:\/\/[^\s<>()]+/i;
const VISITED_HEADING = /^(been|visited|done|tried|went|completed)\b/i;
// "Label: something" on one line.
const HEADED = /^([^:,;]{2,30}):\s+(.+)$/;
const URL_ALL = /https?:\/\/[^\s<>()]+/gi;
// "[12/03/2024, 21:14:05] Name: ", "12/03/24, 9:14 pm - Name: ", "2024-03-12 21:14 - Name: "
const CHAT_PREFIX = /^\u200e?\[?\d{1,4}[/.-]\d{1,2}[/.-]\d{2,4},?\s+\d{1,2}[:.]\d{2}(?:[:.]\d{2})?(?:\s?[ap]\.?m\.?)?\]?\s*(?:[-–]\s*)?(?:[^:\n]{1,40}:\s+)?/i;
const CHAT_NOISE = /^\u200e?(<[^>]*omitted>|\S+ omitted|this message was deleted|you deleted this message|messages and calls are end-to-end encrypted.*)$/i;
// A pictograph at the very start of a line (but not the tick boxes handled as checkboxes).
const LEAD_EMOJI = /^((?:\p{Extended_Pictographic}|\p{Regional_Indicator}{2})(?:\uFE0F|\u200D\p{Extended_Pictographic})*)\s*/u;
const TICK_CHARS = /^[☐☑☒✅✓✔]/;
const NOTE_MAX = 200;

function indentOf(line) {
  let n = 0;
  for (const ch of line) {
    if (ch === ' ') n += 1;
    else if (ch === '\t') n += 4;
    else break;
  }
  return n;
}

/**
 * Several places written on one line → the separate names, or null if the
 * line is one place. Deliberately cautious: "Common Man, Joo Chiat" is a
 * place and its area, and "Atlas, amazing gin list" is a place and a note.
 */
export function splitList(text) {
  const s = String(text || '').trim();
  if (!s || URL_RE.test(s) || /[()（）]/.test(s) || RATING.test(s) || /\s[-–—|]\s|:\s/.test(s)) return null;
  const tidy = (parts) => parts.map((x) => x.replace(/^\s*(?:and|&)\s+/i, '').trim()).filter(Boolean);
  const short = (parts, words) => parts.every((x) => x.length <= 40 && x.split(/\s+/).length <= words);
  const semi = tidy(s.split(/\s*;\s*/));
  if (semi.length >= 2 && s.includes(';') && short(semi, 6)) return semi;
  const comma = tidy(s.split(/\s*,\s*/));
  if (comma.length >= 4 && short(comma, 5)) return comma;
  // Three parts could be "name, area, note"; only split when each reads like a name.
  if (comma.length === 3 && short(comma, 4) && comma.every((x) => /^[\p{Lu}\d]/u.test(x))) return comma;
  return null;
}

/** Labels a heading stands for ("Cafés" → Cafe; a short heading of your own is kept as written). */
export function sectionLabels(title) {
  const section = cleanText(String(title || '').replace(/:\s*$/, ''));
  const cats = keywordCategories(section);
  const done = VISITED_HEADING.test(section);
  if (!cats.length && !done && section && section.length <= 30
      && section.split(/\s+/).length <= 3 && !GENERIC_HEADING.test(section)) {
    return { section, categories: [section[0].toUpperCase() + section.slice(1)], done };
  }
  return { section, categories: cats, done };
}

/** Is this just a label ("dessert", "Cafés", "Been"), and not the name of a place ("Cafe Mariam")? */
function isLabel(title) {
  const t = cleanText(title).normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  return groupOf(canonicalLabel(t)) !== 'yours' || (VISITED_HEADING.test(t) && !/\s/.test(t));
}

/** Is this only words like "Places to try in Singapore"? ("New Ubin Seafood" is a place.) */
function isGenericTitle(title) {
  return !cleanText(title).replace(new RegExp(GENERIC_HEADING.source, 'gi'), ' ')
    .replace(/\b(to|in|the|my|our|for|and|of|eat)\b/gi, ' ').replace(/[^\p{L}\d]+/gu, '');
}

function cleanText(s) {
  return s
    .replace(/[*_`~]{1,3}([^*_`~]+)[*_`~]{1,3}/g, '$1') // **bold**, ~~strike~~
    .replace(/\s+/g, ' ')
    .replace(/^[\s,;:.\-–—|]+|[\s,;:\-–—|]+$/g, '')
    .trim();
}

/**
 * Split one line into the place name, a note, and an area hint.
 *   "Seva cafe - 4.8/5"                         → Seva cafe | 4.8/5
 *   "House of qi (P: 7.5/10)"                   → House of qi | P: 7.5/10
 *   "Messina ( dessert) (just ice cream)"       → Messina | dessert. just ice cream
 *   "Glass Roasters (Seng Poh Lane > near MRT)" → Glass Roasters | … | area Seng Poh Lane
 *   "Bites & brews 9/10"                        → Bites & brews | 9/10
 *   "Atlas @ Bugis"                             → Atlas | | area Bugis
 */
export function splitNameAndNote(text) {
  const notes = [];
  let area = '';

  // 1) Anything in brackets is a remark, wherever it sits. Done first so a
  //    colon or dash inside the brackets is not mistaken for a separator.
  const remarks = [];
  let name = String(text).replace(/\s*[(（]([^()（）]*)[)）]\s*/g, (m, inner) => {
    if (inner.trim()) remarks.push(cleanText(inner));
    return ' ';
  }).trim();
  if (!name && remarks.length) name = remarks.shift();

  // 2) "Name - note", "Name – note", "Name: note", "Name | note"
  const sep = name.match(/\s+[-–—|]+\s+|\s*[–—]\s*|:\s+|\s+\/\/\s+/);
  if (sep && sep.index > 1) {
    notes.push(name.slice(sep.index + sep[0].length));
    name = name.slice(0, sep.index);
  }
  // 3) A score after the name, and any words after it: "Bites & brews 9/10", "Salt Union 5/10 too loud"
  const score = name.match(new RegExp(`\\s+(${RATING.source}.*)$`));
  if (score && score.index > 1) {
    notes.unshift(score[1]);
    name = name.slice(0, score.index);
  }
  // 4) "Mad pizza for focaccia sandwich" (but not "Food for Thought")
  const what = name.match(/\s+for\s+(.+)$/i);
  if (what && name.slice(0, what.index).trim().split(/\s+/).length >= 2) {
    notes.unshift(`for ${what[1]}`);
    name = name.slice(0, what.index);
  }
  // 5) "Atlas @ Bugis", "Atlas at Bugis"
  const at = name.match(/\s+(?:@|at)\s+(.+)$/i);
  if (at && at.index > 1) {
    area = at[1];
    name = name.slice(0, at.index);
  }
  // 6) "Nylon Coffee, Everton Park" is an area; "Atlas, amazing gin list" is a note.
  const comma = name.match(/,\s*(.+)$/);
  if (comma && comma.index > 1) {
    const rest = comma[1];
    if (!area && rest.split(/\s+/).length <= 3) area = rest;
    else notes.unshift(rest);
    name = name.slice(0, comma.index);
  }
  // 7) An Instagram-style handle: keep it as the note, search without the @.
  if (/^@\w/.test(name.trim())) {
    notes.push(name.trim());
    name = name.trim().slice(1);
  }
  // A short bracketed remark is often where the place is: "Basq & Beans (Bugis)".
  // It is only ever used as a hint, so a wrong guess ("(coffee)") does no harm.
  if (!area) {
    const where = remarks.find((r) => !RATING.test(r) && !/:/.test(r));
    const first = where ? where.split(/\s*[>,]\s*/)[0] : '';
    if (first && first.split(/\s+/).length <= 4) area = first;
  }
  const note = [...notes.map(cleanText), ...remarks].filter(Boolean).join('. ');
  return { name: cleanText(name), note, area: cleanText(area) };
}

/**
 * A score written on the line ("9/10", "4.8/5") is also returned as `rating`.
 * @returns {Array<{name:string, note:string, area:string, section:string, rating:number|null,
 *   categories:string[], done:boolean, url:string, raw:string}>}
 */
export function parseNotes(text) {
  const lines = String(text || '').replace(/\r\n?/g, '\n').split('\n')
    .map((line) => line.replace(CHAT_PREFIX, (m) => (/\d[:.]\d{2}/.test(m) ? '' : m)))
    .filter((line) => !CHAT_NOISE.test(line.trim()))
    // Several links on one line: one place per link (the words around them are chatter).
    .flatMap((line) => {
      const links = line.match(URL_ALL) || [];
      return links.length < 2 ? [line] : links.map((link) => `${line.match(/^\s*/)[0]}${link}`);
    });
  // An emoji that starts three or more lines is being used as a bullet.
  const emojiCount = new Map();
  for (const line of lines) {
    const e = line.trim().match(LEAD_EMOJI);
    if (e && !TICK_CHARS.test(e[1])) emojiCount.set(e[1], (emojiCount.get(e[1]) || 0) + 1);
  }
  const parsed = lines.flatMap((line) => {
    const indent = indentOf(line);
    let s = line.trim();
    const md = s.match(/^#{1,6}\s+(.*)$/);
    if (md) return { heading: cleanText(md[1]), indent };
    let bullet = false;
    let done = false;
    const emoji = s.match(LEAD_EMOJI);
    if (emoji && !TICK_CHARS.test(emoji[1]) && s.length > emoji[0].length) {
      s = s.slice(emoji[0].length);
      if (emojiCount.get(emoji[1]) >= 3) bullet = true;
    }
    for (let i = 0; i < 3; i += 1) {
      const b = s.match(BULLET);
      const c = s.match(CHECKBOX);
      if (c) {
        if (c[1] || /[☑☒✅✓✔]/.test(c[2] || '')) done = true;
        bullet = true;
        s = s.slice(c[0].length);
        break; // a checkbox is always the last marker; what follows is the name
      } else if (b) {
        bullet = true;
        s = s.slice(b[0].length);
      } else break;
    }
    if (/[✅✓✔☑]\s*$/.test(s)) {
      done = true;
      s = s.replace(/[✅✓✔☑]\s*$/, '');
    }
    if (/^~~.*~~$/.test(s)) done = true;
    s = s.trim();
    const one = { text: s, bullet, done, indent, raw: line.trim() };
    // "Bars: Atlas, Native, Sago House" → a heading and three places.
    const headed = s.match(HEADED);
    const afterHead = headed ? splitList(headed[2]) : null;
    if (afterHead) return [{ heading: cleanText(headed[1]), indent }, ...afterHead.map((t) => ({ ...one, text: t, bullet: true, raw: t }))];
    const parts = splitList(s);
    if (parts) return parts.map((t) => ({ ...one, text: t, bullet: bullet || parts.length > 1, raw: t, listed: true }));
    return one;
  });

  const content = parsed.filter((p) => p.heading || p.text);
  const bulletCount = content.filter((p) => p.bullet).length;
  const bulleted = bulletCount >= 2 || (bulletCount === 1 && content.length <= 2);

  const items = [];
  let section = '';
  let sectionCats = [];
  let sectionDone = false;
  let last = null;

  const setSection = (title) => {
    // A short heading of your own ("Non veg", "Date spots") becomes a label as written.
    ({ section, categories: sectionCats, done: sectionDone } = sectionLabels(title));
    last = null;
  };

  const addPlace = (p) => {
    // "Name – note https://link more note": words after the link are a note too.
    const urlMatch = p.text.match(URL_RE);
    const url = urlMatch ? urlMatch[0].replace(/[.,;]+$/, '') : '';
    const before = urlMatch ? p.text.slice(0, urlMatch.index) : p.text;
    const after = urlMatch ? cleanText(p.text.slice(urlMatch.index + urlMatch[0].length)) : '';
    const split = splitNameAndNote(cleanText(before));
    const { name, area } = split;
    const note = [split.note, after].filter(Boolean).join('. ');
    if (!name && !url) return;
    const item = {
      name,
      note: note.slice(0, NOTE_MAX),
      area,
      section,
      categories: [...sectionCats],
      done: p.done || sectionDone,
      rating: parseScore(p.text), // "7.5/10", "4.8/5" → a score out of 10
      url,
      raw: p.raw,
    };
    items.push(item);
    last = { item, indent: p.indent };
  };

  content.forEach((p, i) => {
    if (p.heading != null) return setSection(p.heading);
    const next = content[i + 1];
    const headed = p.text.match(HEADED);
    // "dessert: Cloud Nine Gelato" → a place under that label. On a bullet the
    // label is for that place only; on a plain line it is a heading as well.
    if (headed && isLabel(headed[1]) && !(last && p.indent > last.indent)) {
      const before = [section, sectionCats, sectionDone];
      setSection(headed[1]);
      addPlace({ ...p, text: headed[2] });
      if (p.bullet) [section, sectionCats, sectionDone] = before;
      // Bullets indented under a plain line are places of their own, not notes.
      else if (next && next.bullet && next.indent > p.indent) last = null;
      return undefined;
    }
    const hasUrl = URL_RE.test(p.text);
    const isSubLine = !!last && p.indent > last.indent;
    // A line without a bullet in a bulleted note is a heading if bullets follow it.
    // If none do, it is a place that lost its bullet, unless it is only a label or
    // the note's own title. A score always means a place.
    const { name: title } = splitNameAndNote(cleanText(p.text));
    const plainPlace = !isLabel(title) && !isGenericTitle(title)
      && (RATING.test(p.text) || (!(next && next.bullet) && (!!headed || items.length > 0 || isLabel(section))));
    const looksLikeHeading =
      !p.bullet && !hasUrl && !isSubLine &&
      (/:$/.test(p.text) || ((bulleted || (next && next.bullet)) && !plainPlace));
    if (looksLikeHeading) return setSection(p.text);

    // A more-indented line under a place is a note about that place.
    if (last && p.indent > last.indent && !hasUrl) {
      const extra = cleanText(p.text);
      if (extra) last.item.note = [last.item.note, extra].filter(Boolean).join('. ').slice(0, NOTE_MAX);
      if (p.done) last.item.done = true;
      return undefined;
    }

    addPlace(p);
    return undefined;
  });

  return items;
}
