// What Google says about a place beyond its name and position: rating,
// whether it is still open for business, a short description, opening hours,
// price range and website. Stored on a place as `g` (see cleanDetails), and
// read here for the popup, the list and the "open at" filter.
//
// Opening hours are kept compactly as strings "D:HHMM-D:HHMM" (day 0 =
// Sunday, as Google numbers them), e.g. "5:1800-6:0200" for Friday 6pm to
// Saturday 2am. "0:0000-" means open around the clock. Times are the place's
// own local time; `tz` is its offset from UTC in minutes, for working out
// "now" there.

const WEEK = 7 * 1440;
// Places with `gV` below this have not had these details fetched. 3: a review is quoted when Google has no summary.
export const DETAILS_VERSION = 3;

/** Does a place still need asking Google for details? (A version-2 place that already has a description does not.) */
export function needsDetails(p) {
  const v = Number(p?.gV) || 0;
  return v < 2 || (v < DETAILS_VERSION && !p.g?.about);
}

/**
 * A short line from Google's most relevant review, for places Google has
 * written no summary for (outside a few countries it only writes them for
 * well-known places). Its first sentence or two, at most about 160 characters.
 */
function reviewQuote(reviews) {
  const r = (reviews || []).find((x) => txt(x?.text?.text || x?.originalText?.text, 2000).length >= 25);
  if (!r) return null;
  const full = txt(r.text?.text || r.originalText?.text, 2000);
  let out = '';
  for (const sentence of full.match(/[^.!?]+[.!?]*\s*/g) || [full]) {
    if (out && (out + sentence).trim().length > 160) break;
    out += sentence;
  }
  out = out.trim();
  if (out.length > 160) out = `${out.slice(0, 157).replace(/\s+\S*$/, '')}…`;
  else if (out.length < full.length) out = out.replace(/[.!?]*$/, '…');
  return { about: out, who: txt(r.authorAttribution?.displayName, 60), stars: num(r.rating) };
}

const num = (v) => (v != null && v !== '' && Number.isFinite(Number(v)) ? Number(v) : null);
const txt = (v, max) => String(v || '').replace(/\s+/g, ' ').trim().slice(0, max);

/** From Google's place object (Text Search or Place Details) to what is stored. */
export function detailsFromGoogle(p = {}) {
  const hours = (p.regularOpeningHours?.periods || []).map((per) => {
    const o = per.open || {};
    const c = per.close;
    const t = (x) => `${x.day ?? 0}:${String(x.hour ?? 0).padStart(2, '0')}${String(x.minute ?? 0).padStart(2, '0')}`;
    return c ? `${t(o)}-${t(c)}` : `${t(o)}-`;
  });
  const price = p.priceRange?.startPrice || p.priceRange?.endPrice ? {
    cur: txt(p.priceRange.startPrice?.currencyCode || p.priceRange.endPrice?.currencyCode, 3),
    lo: num(p.priceRange.startPrice?.units),
    hi: num(p.priceRange.endPrice?.units),
  } : null;
  // The best short description there is: Google's own line, else its AI overview, else its AI review summary.
  const editorial = txt(p.editorialSummary?.text, 300);
  const overview = txt(p.generativeSummary?.overview?.text, 300);
  const reviews = txt(p.reviewSummary?.text?.text, 300);
  const quote = editorial || overview || reviews ? null : reviewQuote(p.reviews);
  return cleanDetails({
    v: DETAILS_VERSION,
    rating: num(p.rating),
    ratings: num(p.userRatingCount),
    status: p.businessStatus || '',
    about: editorial || overview || reviews || quote?.about || '',
    aboutBy: editorial ? 'google' : overview || reviews ? 'ai' : quote ? 'review' : '',
    aboutWho: quote?.who || '',
    aboutStars: quote?.stars ?? null,
    hours: p.regularOpeningHours ? hours : null,
    tz: num(p.utcOffsetMinutes),
    price,
    web: txt(p.websiteUri, 300),
  });
}

/** Tidy details before they are stored (also used on whatever comes back from the database). */
export function cleanDetails(d) {
  if (!d || typeof d !== 'object') return null;
  const out = {
    rating: num(d.rating) != null && d.rating >= 0 && d.rating <= 5 ? Math.round(d.rating * 10) / 10 : null,
    ratings: num(d.ratings) != null ? Math.max(0, Math.round(d.ratings)) : null,
    status: ['OPERATIONAL', 'CLOSED_TEMPORARILY', 'CLOSED_PERMANENTLY'].includes(d.status) ? d.status : '',
    about: txt(d.about, 300),
    aboutBy: ['google', 'ai', 'review'].includes(d.aboutBy) ? d.aboutBy : '',
    aboutWho: d.aboutBy === 'review' ? txt(d.aboutWho, 60) : '',
    aboutStars: d.aboutBy === 'review' && num(d.aboutStars) != null && d.aboutStars >= 1 && d.aboutStars <= 5 ? Math.round(d.aboutStars) : null,
    hours: Array.isArray(d.hours) ? d.hours.filter((h) => /^[0-6]:\d{4}-([0-6]:\d{4})?$/.test(h)).slice(0, 21) : null,
    tz: num(d.tz) != null && Math.abs(d.tz) <= 14 * 60 ? Math.round(d.tz) : null,
    price: d.price && (num(d.price.lo) != null || num(d.price.hi) != null)
      ? { cur: txt(d.price.cur, 3).toUpperCase(), lo: num(d.price.lo), hi: num(d.price.hi) } : null,
    web: /^https?:\/\//i.test(d.web || '') ? txt(d.web, 300) : '',
    at: num(d.at) || Date.now(),
    v: num(d.v) || 2, // which version of these details (see DETAILS_VERSION)
  };
  return out;
}

// ── opening hours ────────────────────────────────────────────────────────
const parseTime = (s) => { const [d, hm] = s.split(':'); return Number(d) * 1440 + Number(hm.slice(0, 2)) * 60 + Number(hm.slice(2)); };
/** The hours as [start, end) minute-of-week spans; end may run past the end of the week. */
function spans(hours) {
  return (hours || []).map((h) => {
    const [a, b] = h.split('-');
    if (!b) return [0, WEEK * 2]; // around the clock
    const s = parseTime(a);
    let e = parseTime(b);
    if (e <= s) e += WEEK; // crosses Saturday night into Sunday
    return [s, e];
  });
}

/** Minute of the week (0 = Sunday 00:00) at a moment, in the place's own time. */
export function localWeekMinute(tz, when = new Date()) {
  const d = tz == null ? when : new Date(when.getTime() + tz * 60000);
  const day = tz == null ? d.getDay() : d.getUTCDay();
  const min = tz == null ? d.getHours() * 60 + d.getMinutes() : d.getUTCHours() * 60 + d.getUTCMinutes();
  return day * 1440 + min;
}

/**
 * Is the place open at this minute of the week (its own local time)?
 * @returns {{known:boolean, open:boolean, until:number|null, opens:number|null}}
 *   until: when it next closes (minute of week) if open; opens: when it next opens if closed
 */
export function openAt(hours, weekMinute) {
  if (!Array.isArray(hours) || !hours.length) return { known: false, open: false, until: null, opens: null };
  const list = spans(hours);
  const t = ((weekMinute % WEEK) + WEEK) % WEEK;
  for (const [s, e] of list) {
    for (const x of [t, t + WEEK]) if (x >= s && x < e) return { known: true, open: true, until: e >= WEEK * 2 ? null : e % WEEK, opens: null };
  }
  // Closed: the soonest opening after now.
  let best = null;
  for (const [s] of list) {
    const ahead = (s - t + WEEK) % WEEK;
    if (best == null || ahead < best) best = ahead;
  }
  return { known: true, open: false, until: null, opens: best == null ? null : (t + best) % WEEK };
}

// ── words ────────────────────────────────────────────────────────────────
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const dayName = (d, short = false) => (short ? DAYS[d].slice(0, 3) : DAYS[d]);

/** 1170 → "7:30 pm"; 0 → "midnight"; 720 → "noon". */
export function clock(minuteOfDay) {
  const m = ((minuteOfDay % 1440) + 1440) % 1440;
  if (m === 0) return 'midnight';
  if (m === 720) return 'noon';
  const h = Math.floor(m / 60);
  const mm = m % 60;
  return `${h % 12 || 12}${mm ? `:${String(mm).padStart(2, '0')}` : ''} ${h < 12 ? 'am' : 'pm'}`;
}

/** "Open now · closes 10 pm", "Closed · opens 9 am Sat", "Open 24 hours", or '' if hours are unknown. */
export function openLine(g, when = new Date()) {
  if (!g?.hours?.length) return '';
  const now = localWeekMinute(g.tz, when);
  const o = openAt(g.hours, now);
  if (o.open) return o.until == null ? 'Open 24 hours' : `Open now · closes ${clock(o.until % 1440)}`;
  if (o.opens == null) return 'Closed';
  const sameDay = Math.floor(o.opens / 1440) === Math.floor(now / 1440);
  return `Closed now · opens ${clock(o.opens % 1440)}${sameDay ? '' : ` ${dayName(Math.floor(o.opens / 1440), true)}`}`;
}

/** The week's hours, one line per day, Monday first: ["Mon  9 am – 10 pm", …], or ["Daily  9 am – 10 pm"]. */
export function weekLines(hours) {
  if (!hours?.length) return [];
  const list = spans(hours);
  if (list.some(([, e]) => e >= WEEK * 2)) return ['Daily  Open 24 hours'];
  const days = [1, 2, 3, 4, 5, 6, 0].map((d) => list.filter(([s]) => Math.floor(s / 1440) === d).sort((a, b) => a[0] - b[0])
    .map(([s, e]) => `${clock(s % 1440)} – ${clock(e % 1440)}`).join(', ') || 'Closed');
  if (days.every((x) => x === days[0])) return [`Daily  ${days[0]}`]; // the same every day: one line
  return days.map((x, i) => `${dayName([1, 2, 3, 4, 5, 6, 0][i], true)}  ${x}`);
}

/** "4.4 ★ (1,280)" */
export const ratingText = (g) => (g?.rating == null ? '' : `${g.rating.toFixed(1)} ★${g.ratings != null ? ` (${g.ratings.toLocaleString('en')})` : ''}`);
/** "4.4★ 1.2k" for tight spaces. */
export function ratingShort(g) {
  if (g?.rating == null) return '';
  const n = g.ratings;
  const count = n == null ? '' : n >= 1000 ? ` ${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k` : ` ${n}`;
  return `${g.rating.toFixed(1)}★${count}`;
}

/** "S$20–40 a head" */
export function priceText(g) {
  const p = g?.price;
  if (!p) return '';
  const fmt = (v) => {
    try {
      return new Intl.NumberFormat('en-SG', { style: 'currency', currency: p.cur || 'SGD', maximumFractionDigits: 0 }).format(v);
    } catch {
      return `${p.cur} ${v}`;
    }
  };
  if (p.lo != null && p.hi != null) return `${fmt(p.lo)}–${fmt(p.hi).replace(/^[^\d]+/, '')} a head`;
  if (p.lo != null) return `${fmt(p.lo)}+ a head`;
  return `up to ${fmt(p.hi)} a head`;
}

export const closedText = (g) => (g?.status === 'CLOSED_PERMANENTLY' ? 'Closed permanently' : g?.status === 'CLOSED_TEMPORARILY' ? 'Temporarily closed' : '');

// ── the "open at" filter ─────────────────────────────────────────────────
// A choice is { now: true } or { day: 0–6, minute: 360–1799 }: a day and a
// time of that day's evening, where minutes past 1440 run on into the small
// hours of the next morning ("Friday night, 1 am"). Both are read in each
// place's own local time. `unknown` keeps places whose hours are not known.

/** The minute of the week a choice means at a place. */
export function chosenMinute(f, g, when = new Date()) {
  return f.now ? localWeekMinute(g?.tz ?? null, when) : f.day * 1440 + f.minute;
}

/** Is the place open at the chosen time? { known, open, until } (until: minute of the day it closes, or null). */
export function openFor(g, f, when = new Date()) {
  if (g?.status === 'CLOSED_PERMANENTLY' || g?.status === 'CLOSED_TEMPORARILY') return { known: true, open: false, until: null };
  if (!g?.hours?.length) return { known: false, open: false, until: null };
  const o = openAt(g.hours, chosenMinute(f, g, when));
  return { known: true, open: o.open, until: o.until == null ? null : o.until % 1440 };
}

/** "Open now", "Open Fri 7:30 pm", "Open Sat 1 am". */
export function choiceText(f) {
  if (!f) return '';
  if (f.now) return 'Open now';
  const late = f.minute >= 1440;
  return `Open ${dayName((f.day + (late ? 1 : 0)) % 7, true)} ${clock(f.minute % 1440)}`;
}
