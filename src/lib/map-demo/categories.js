// Labels: working them out automatically, and sorting them into groups.
//
// Every place has one flat list of labels. The MAIN labels (labels.js: Cafe,
// Bar, Restaurant, Veg friendly, Dessert, Others) drive the tabs, the list groups and
// the pins. Everything else is sorted into Cuisine / Good for / Yours.
//
// Automatic labels come from three places: the map data type of the matched
// place (OpenStreetMap or Google), keywords in the place name, and keywords
// in the note / section heading the place was imported under.

import { uniq } from './util.js';
import { mainLabels } from './labels.js';

const OSM_VALUE = {
  cafe: ['Cafe'], coffee: ['Cafe', 'Coffee'], tea: ['Cafe', 'Tea'],
  bar: ['Bar'], pub: ['Bar', 'Pub'], biergarten: ['Bar', 'Beer'], nightclub: ['Bar', 'Nightlife'],
  restaurant: ['Restaurant'], fast_food: ['Restaurant', 'Quick bites'], food_court: ['Restaurant', 'Hawker'],
  ice_cream: ['Dessert'], bakery: ['Cafe', 'Bakery'], pastry: ['Dessert', 'Bakery'],
  confectionery: ['Dessert'], chocolate: ['Dessert'], deli: ['Restaurant', 'Deli'],
  wine: ['Wine', 'Bottle shop'], alcohol: ['Bottle shop'], beverages: ['Bottle shop'],
  brewery: ['Beer'], winery: ['Wine'], distillery: ['Bar'],
  marketplace: ['Market'], books: ['Shop', 'Books'],
  museum: ['Sights', 'Museum'], gallery: ['Sights', 'Gallery'], attraction: ['Sights'],
  viewpoint: ['Sights', 'Views'], park: ['Outdoors'], garden: ['Outdoors'],
  cinema: ['Entertainment'], theatre: ['Entertainment'], hotel: ['Stay'], hostel: ['Stay'],
};
const OSM_KEY = { shop: ['Shop'], tourism: ['Sights'], leisure: ['Leisure'], craft: ['Craft'] };

const GOOGLE_TYPE = {
  cafe: ['Cafe'], coffee_shop: ['Cafe', 'Coffee'], tea_house: ['Cafe', 'Tea'],
  bar: ['Bar'], pub: ['Bar', 'Pub'], wine_bar: ['Bar', 'Wine'], cocktail_bar: ['Bar', 'Cocktails'],
  night_club: ['Bar', 'Nightlife'], restaurant: ['Restaurant'], fast_food_restaurant: ['Restaurant', 'Quick bites'],
  food_court: ['Restaurant', 'Hawker'], bakery: ['Cafe', 'Bakery'], ice_cream_shop: ['Dessert'], dessert_shop: ['Dessert'],
  dessert_restaurant: ['Dessert'], confectionery: ['Dessert'], candy_store: ['Dessert'], chocolate_shop: ['Dessert'],
  donut_shop: ['Dessert'], acai_shop: ['Dessert'],
  brunch_restaurant: ['Restaurant', 'Brunch'], breakfast_restaurant: ['Restaurant', 'Brunch'],
  japanese_restaurant: ['Restaurant', 'Japanese'], ramen_restaurant: ['Restaurant', 'Japanese'],
  sushi_restaurant: ['Restaurant', 'Japanese'], italian_restaurant: ['Restaurant', 'Italian'],
  pizza_restaurant: ['Restaurant', 'Italian'], chinese_restaurant: ['Restaurant', 'Chinese'],
  korean_restaurant: ['Restaurant', 'Korean'], thai_restaurant: ['Restaurant', 'Thai'],
  indian_restaurant: ['Restaurant', 'Indian'], mexican_restaurant: ['Restaurant', 'Mexican'],
  french_restaurant: ['Restaurant', 'French'], vegan_restaurant: ['Restaurant', 'Veg friendly'],
  vegetarian_restaurant: ['Restaurant', 'Veg friendly'], vietnamese_restaurant: ['Restaurant', 'Vietnamese'], hamburger_restaurant: ['Restaurant', 'Burgers'],
  seafood_restaurant: ['Restaurant', 'Seafood'], steak_house: ['Restaurant', 'Steak'],
  liquor_store: ['Bottle shop'], museum: ['Sights', 'Museum'], art_gallery: ['Sights', 'Gallery'],
  tourist_attraction: ['Sights'], park: ['Outdoors'], market: ['Market'], book_store: ['Shop', 'Books'],
  // More of Google's place types (Places API "Table A"). An unknown key is simply never matched.
  cafeteria: ['Restaurant', 'Quick bites'], cat_cafe: ['Cafe', 'Pet-friendly'], dog_cafe: ['Cafe', 'Pet-friendly'],
  bagel_shop: ['Cafe', 'Bakery'], sandwich_shop: ['Cafe', 'Sandwiches'], juice_shop: ['Cafe', 'Juice'],
  diner: ['Restaurant'], bar_and_grill: ['Bar', 'Restaurant'], fine_dining_restaurant: ['Restaurant', 'Fine dining'],
  buffet_restaurant: ['Restaurant', 'Buffet'], barbecue_restaurant: ['Restaurant', 'Steak'], meal_takeaway: ['Quick bites'],
  asian_restaurant: ['Restaurant'], american_restaurant: ['Restaurant', 'American'], spanish_restaurant: ['Restaurant', 'Spanish'],
  indonesian_restaurant: ['Restaurant', 'Indonesian'], mediterranean_restaurant: ['Restaurant', 'Mediterranean'],
  middle_eastern_restaurant: ['Restaurant', 'Middle Eastern'], lebanese_restaurant: ['Restaurant', 'Middle Eastern'],
  greek_restaurant: ['Restaurant', 'Greek'], turkish_restaurant: ['Restaurant', 'Turkish'], brazilian_restaurant: ['Restaurant'],
  afghani_restaurant: ['Restaurant', 'Middle Eastern'], african_restaurant: ['Restaurant'], german_restaurant: ['Restaurant', 'German'],
  british_restaurant: ['Restaurant', 'British'], taiwanese_restaurant: ['Restaurant', 'Taiwanese'], malaysian_restaurant: ['Restaurant', 'Malay'],
  filipino_restaurant: ['Restaurant', 'Filipino'], noodle_shop: ['Restaurant', 'Noodles'], dim_sum_restaurant: ['Restaurant', 'Chinese'],
  cantonese_restaurant: ['Restaurant', 'Chinese'], hot_pot_restaurant: ['Restaurant', 'Chinese'], tapas_restaurant: ['Restaurant', 'Spanish'],
  yakitori_restaurant: ['Restaurant', 'Japanese'], izakaya_restaurant: ['Restaurant', 'Japanese'], tonkatsu_restaurant: ['Restaurant', 'Japanese'],
  korean_barbecue_restaurant: ['Restaurant', 'Korean'], taco_restaurant: ['Restaurant', 'Mexican'], burrito_restaurant: ['Restaurant', 'Mexican'],
  fish_and_chips_restaurant: ['Restaurant', 'Seafood'], oyster_bar_restaurant: ['Restaurant', 'Seafood'], western_restaurant: ['Restaurant', 'Western'],
  sports_bar: ['Bar'], lounge_bar: ['Bar', 'Cocktails'], beer_garden: ['Bar', 'Beer'], brewery: ['Bar', 'Beer'], brewpub: ['Bar', 'Beer'],
  winery: ['Wine'], gastropub: ['Bar', 'Pub'], irish_pub: ['Bar', 'Pub'], hookah_bar: ['Bar'], karaoke: ['Bar', 'Nightlife'],
  live_music_venue: ['Live music'], pastry_shop: ['Dessert', 'Bakery'], cake_shop: ['Dessert'], gelato_shop: ['Dessert'],
};

// [pattern, labels]. Order matters only for readability; all matches apply.
const KEYWORDS = [
  [/\b(caf[eé]s?|kaffee|coffee ?(shop|house|bar)s?)\b/i, ['Cafe']],
  [/\b(coffee|espresso|roaster[sy]?|roastery|kopi|flat white|latte|filter brew|pour ?over)\b/i, ['Coffee']],
  [/\b(matcha|tea ?(house|room)|teahouse|bubble tea|boba)\b/i, ['Tea']],
  [/\b(brunch|breakfast|eggs benedict)\b/i, ['Brunch']],
  [/\b(baker(y|ies)|boulangerie|patisserie|bagels?|croissants?|sourdough|pastr(y|ies)|donuts?|doughnuts?)\b/i, ['Bakery']],
  [/\b(desserts?|gelato|ice ?cream|cakes?|waffles?|sweets|chocolate|bingsu|froyo|frozen yogh?urt|tarts?|macarons?|cheesecake|tiramisu|churros?|patisserie)\b/i, ['Dessert']],
  [/\b(bars?|speakeasy|taverns?|izakaya)\b/i, ['Bar']],
  [/\b(pubs?)\b/i, ['Bar', 'Pub']],
  [/\b(cocktails?|speakeasy|mixolog\w+|negroni|martinis?|gin|whisk(e)?y|mezcal)\b/i, ['Cocktails']],
  [/\b(wine|wines|vino|enoteca|natural wine|sake)\b/i, ['Wine']],
  [/\b(beer|beers|brewery|brewing|brewpub|taproom|taps|ales?|craft beer)\b/i, ['Beer']],
  [/\b(club|clubbing|nightlife|late[- ]night|dj)\b/i, ['Nightlife']],
  [/\b(restaurants?|bistro|brasserie|grill|dining|eatery|diner|omakase|tasting menu|dinner|lunch)\b/i, ['Restaurant']],
  [/\b(ramen|sushi|izakaya|omakase|yakitori|udon|soba|tonkatsu|japanese|donburi)\b/i, ['Japanese']],
  [/\b(pizza|pizzeria|pasta|trattoria|osteria|italian)\b/i, ['Italian']],
  [/\b(korean|kbbq|bibimbap|soju)\b/i, ['Korean']],
  [/\b(dim ?sum|chinese|hot ?pot|xiao ?long ?bao|szechuan|sichuan|cantonese)\b/i, ['Chinese']],
  [/\b(thai|tom yum|pad thai)\b/i, ['Thai']],
  [/\b(indian|curry|biryani|dosa|tandoor\w*|prata)\b/i, ['Indian']],
  [/\b(tacos?|mexican|taqueria|burritos?)\b/i, ['Mexican']],
  [/\b(french|cr[eê]perie)\b/i, ['French']],
  [/\b(burgers?|smash ?burger)\b/i, ['Burgers']],
  [/\b(seafood|oysters?|crab|fish ?and ?chips)\b/i, ['Seafood']],
  [/\b(steak(house)?|bbq|barbecue|smokehouse)\b/i, ['Steak']],
  [/\b(vegan|vegetarian|veg[- ]friendly|veg options?|plant[- ]based|meatless)\b/i, ['Veg friendly']],
  [/\b(viet|vietnamese|pho|banh ?mi)\b/i, ['Vietnamese']],
  [/\b(hawker|food (centre|center|court)|kopitiam|street food)\b/i, ['Hawker']],
  [/\b(rooftop|sky ?bar|view|views)\b/i, ['Views']],
  [/\b(laptop|wifi|wi-fi|work ?friendly|co-?working|study)\b/i, ['Work-friendly']],
  [/\b(date night|romantic|anniversary)\b/i, ['Date night']],
  [/\b(market|bazaar)\b/i, ['Market']],
  [/\b(museum|gallery|exhibition)\b/i, ['Sights']],
  [/\b(malay|nasi lemak|nasi padang|satay|rendang)\b/i, ['Malay']],
  [/\b(indonesian|ayam penyet|bakso)\b/i, ['Indonesian']],
  [/\b(peranakan|nyonya|nonya)\b/i, ['Peranakan']],
  [/\b(spanish|tapas|paella)\b/i, ['Spanish']],
  [/\b(mediterranean)\b/i, ['Mediterranean']],
  [/\b(middle eastern|lebanese|shawarma|falafel|hummus|kebabs?)\b/i, ['Middle Eastern']],
  [/\b(greek|souvlaki|gyros?)\b/i, ['Greek']],
  [/\b(turkish)\b/i, ['Turkish']],
  [/\b(taiwanese|lu rou)\b/i, ['Taiwanese']],
  [/\b(filipino|pinoy)\b/i, ['Filipino']],
  [/\b(american|fried chicken|buffalo wings)\b/i, ['American']],
  [/\b(western)\b/i, ['Western']],
  [/\b(noodles?|mee|laksa|bak chor mee|wanton|la mian|lamian)\b/i, ['Noodles']],
  [/\b(sandwich(es)?|focaccia|toasties?|sando)\b/i, ['Sandwiches']],
  [/\b(juice|smoothies?|acai)\b/i, ['Juice']],
  [/\b(buffet)\b/i, ['Buffet']],
  [/\b(omakase)\b/i, ['Omakase']],
  [/\b(speakeasy|hidden bar)\b/i, ['Speakeasy']],
  [/\b(fine dining|michelin|degustation|tasting menu)\b/i, ['Fine dining']],
  [/\b(cheap eats?|budget|affordable|wallet[- ]friendly|good value)\b/i, ['Cheap eats']],
  [/\b(groups?|big table|gatherings?|parties)\b/i, ['Groups']],
  [/\b(outdoor|alfresco|al fresco|terrace|patio|garden seating)\b/i, ['Outdoor seating']],
  [/\b(live music|jazz|live band)\b/i, ['Live music']],
  [/\b(pet[- ]friendly|dog[- ]friendly|dogs? (ok|allowed|welcome))\b/i, ['Pet-friendly']],
  [/\b(late[- ]night|open late|supper|24 ?h(ou)?rs?)\b/i, ['Late night']],
];

/** Labels found in free text (a name, a note, or a section heading). */
export function keywordCategories(text) {
  const out = [];
  // Accents are dropped so "Cafés" matches; "non veg" must not count as veg.
  const s = String(text || '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/\bnon[- ]?veg\w*/gi, ' ');
  if (!s.trim()) return out;
  for (const [re, labels] of KEYWORDS) if (re.test(s)) out.push(...labels);
  return uniq(out);
}

// ── groups ───────────────────────────────────────────────────────────────
const CUISINE = [
  'Japanese', 'Italian', 'Korean', 'Chinese', 'Thai', 'Indian', 'Mexican', 'French', 'Vietnamese',
  'Burgers', 'Seafood', 'Steak', 'Hawker', 'Quick bites', 'Deli', 'Vegetarian',
  'Malay', 'Indonesian', 'Peranakan', 'Spanish', 'Mediterranean', 'Middle Eastern', 'Greek', 'Turkish',
  'Taiwanese', 'Filipino', 'American', 'Western', 'German', 'British', 'Noodles', 'Sandwiches',
];
const GOOD_FOR = [
  'Coffee', 'Tea', 'Bakery', 'Brunch', 'Cocktails', 'Wine', 'Beer', 'Pub', 'Nightlife',
  'Views', 'Work-friendly', 'Date night', 'Bottle shop', 'Market',
  'Juice', 'Buffet', 'Omakase', 'Speakeasy', 'Fine dining', 'Cheap eats', 'Groups', 'Outdoor seating',
  'Live music', 'Pet-friendly', 'Late night',
];
export const GROUPS = [
  { key: 'main', title: 'Main' },
  { key: 'cuisine', title: 'Cuisine' },
  { key: 'goodfor', title: 'Good for' },
  { key: 'yours', title: 'Yours' },
];

const lower = (s) => String(s || '').trim().toLowerCase();
const mainByName = new Map(mainLabels.map((m) => [lower(m.name), m]));
const cuisineSet = new Set(CUISINE.map(lower));
const goodForSet = new Set(GOOD_FOR.map(lower));
// Older places may carry these; they count as the main label on the right.
const MAIN_ALIAS = {
  vegetarian: 'veg friendly', vegan: 'veg friendly', cafes: 'cafe', bars: 'bar', restaurants: 'restaurant',
  desserts: 'dessert', other: 'others',
};
/** The type label that places with no type are counted under ("Others"). */
export const fallbackLabel = mainLabels.find((m) => m.fallback) || mainLabels.filter((m) => m.kind === 'type').pop();
// A place with no type label gets one worked out from what else it has.
const TYPE_HINT = [
  ['cafe', ['coffee', 'tea', 'bakery', 'brunch', 'work-friendly']],
  ['bar', ['pub', 'cocktails', 'wine', 'beer', 'nightlife', 'bottle shop']],
  ['restaurant', [...CUISINE.map(lower), 'market']],
];

/** Which group a label belongs to: 'main' | 'cuisine' | 'goodfor' | 'yours'. */
export function groupOf(label) {
  const k = lower(label);
  if (mainByName.has(k)) return 'main';
  if (cuisineSet.has(k)) return 'cuisine';
  if (goodForSet.has(k)) return 'goodfor';
  return 'yours';
}

/** Sort a place's labels into the four groups (main labels in labels.js order). */
export function groupLabels(categories = []) {
  const out = { main: [], cuisine: [], goodfor: [], yours: [] };
  for (const c of uniq(categories)) {
    const g = groupOf(c);
    out[g].push(g === 'main' ? mainByName.get(lower(c)).name : c);
  }
  out.main.sort((a, b) => mainLabels.indexOf(mainByName.get(lower(a))) - mainLabels.indexOf(mainByName.get(lower(b))));
  return out;
}

function hintedType(categories) {
  const have = categories.map(lower);
  for (const [type, hints] of TYPE_HINT) {
    if (mainByName.has(type) && have.some((c) => hints.includes(c))) return mainByName.get(type);
  }
  return null;
}

/**
 * The main labels a place counts under, as objects from labels.js.
 *   types   what it is. Always at least one: the types it carries, else one
 *           hinted by its other labels, else the fallback ("Others"). The
 *           fallback never sits beside a real type.
 *   extras  qualities such as Veg friendly
 *   all     the ones written on the place (the fallback only if it was)
 */
export function mainOf(categories = []) {
  const found = new Set();
  for (const c of categories) {
    const k = lower(c);
    const m = mainByName.get(k) || mainByName.get(MAIN_ALIAS[k]);
    if (m) found.add(m);
  }
  if (![...found].some((m) => m.kind === 'type')) {
    const hint = hintedType(categories);
    if (hint) found.add(hint);
  }
  const real = mainLabels.filter((m) => found.has(m) && m.kind === 'type' && !m.fallback);
  const all = mainLabels.filter((m) => found.has(m) && !(m.fallback && real.length));
  return { all, types: real.length ? real : [fallbackLabel], extras: all.filter((m) => m.kind !== 'type') };
}

/** Does a place with these labels belong under the main label called `name`? */
export function inMain(categories, name) {
  const m = mainOf(categories);
  return [...m.types, ...m.extras].some((x) => x.name === name);
}

/** The labels with any worked-out type written in, main labels first. */
export function withMainLabels(categories = []) {
  const main = mainOf(categories).all.map((m) => m.name);
  return uniq([...main, ...uniq(categories).filter((c) => groupOf(c) !== 'main' && !mainByName.has(MAIN_ALIAS[lower(c)]))]);
}

/**
 * Labels as they are stored: every place carries a definite type. Older
 * spellings ("Cafes", "Vegetarian") become the main label they mean, a type
 * is worked out where there was none, and failing that the place is "Others".
 */
export function normalizeLabels(categories = []) {
  const out = withMainLabels(categories);
  const m = mainOf(out);
  if (m.types[0] === fallbackLabel && !m.all.includes(fallbackLabel)) {
    const at = out.findIndex((c) => groupOf(c) !== 'main');
    out.splice(at < 0 ? out.length : at, 0, fallbackLabel.name);
  }
  return out;
}

// ── adding labels by hand ────────────────────────────────────────────────
const VOCAB = [...CUISINE.filter((c) => c !== 'Vegetarian'), ...GOOD_FOR];
const vocabByName = new Map(VOCAB.map((v) => [lower(v), v]));
// Offered first for each kind of place, before the rest of the vocabulary.
const USUAL = {
  Cafe: ['Coffee', 'Brunch', 'Bakery', 'Work-friendly', 'Tea', 'Sandwiches', 'Outdoor seating', 'Pet-friendly'],
  Bar: ['Cocktails', 'Wine', 'Beer', 'Date night', 'Views', 'Speakeasy', 'Live music', 'Late night', 'Groups'],
  Restaurant: ['Date night', 'Groups', 'Cheap eats', 'Fine dining', 'Japanese', 'Italian', 'Chinese', 'Indian', 'Korean', 'Thai', 'Hawker'],
  Dessert: ['Bakery', 'Coffee', 'Late night', 'Date night'],
  Others: ['Views', 'Date night', 'Groups'],
};

/**
 * One label as it should be stored: the known spelling if it is a main label
 * or one of the built-in ones ("date night" → "Date night", "cafes" → "Cafe"),
 * otherwise what was typed with a capital first letter.
 */
export function canonicalLabel(text) {
  const t = String(text || '').replace(/\s+/g, ' ').replace(/^[#\s]+|[\s.]+$/g, '').slice(0, 30);
  if (!t) return '';
  const k = lower(t);
  const main = mainByName.get(k) || mainByName.get(MAIN_ALIAS[k]);
  return main?.name || vocabByName.get(k) || t[0].toUpperCase() + t.slice(1);
}

/** What was typed in the label box → labels. Commas and semicolons separate several. */
export const parseLabels = (text) => uniq(String(text || '').split(/[,;\n]+/).map(canonicalLabel).filter(Boolean));

/**
 * Labels to offer for one tap in the editor, most likely first:
 *   1. ones the place's own name and note point to ("ramen" → Japanese),
 *   2. ones already used on this list, most used first,
 *   3. the usual ones for that kind of place, then the rest of the built-in ones.
 * With `typed`, only labels containing those letters are offered, and a label
 * that does not exist yet is offered as new.
 * @param {{name?:string, note?:string, categories?:string[], used?:{label:string,n:number}[], typed?:string, limit?:number}} o
 * @returns {{label:string, why:'text'|'list'|'usual'|'new'}[]}
 */
export function suggestLabels({ name = '', note = '', categories = [], used = [], typed = '', limit = 10 } = {}) {
  const have = new Set(categories.map(lower));
  const out = [];
  const seen = new Set();
  const offer = (label, why) => {
    const k = lower(label);
    if (!label || have.has(k) || seen.has(k) || groupOf(label) === 'main') return;
    seen.add(k);
    out.push({ label, why });
  };
  for (const c of [...keywordCategories(name), ...keywordCategories(note)]) offer(c, 'text');
  for (const u of used) offer(canonicalLabel(u.label), 'list');
  for (const t of mainOf(categories).types) for (const c of USUAL[t.name] || []) offer(c, 'usual');
  for (const c of VOCAB) offer(c, 'usual');
  const q = lower(typed);
  if (!q) return out.slice(0, limit);
  const hits = out.filter((s) => lower(s.label).includes(q))
    .sort((a, b) => Number(lower(b.label).startsWith(q)) - Number(lower(a.label).startsWith(q)));
  const exact = canonicalLabel(typed);
  if (exact && !have.has(lower(exact)) && groupOf(exact) !== 'main' && !hits.some((s) => lower(s.label) === lower(exact))) {
    hits.unshift({ label: exact, why: 'new' });
  }
  return hits.slice(0, limit);
}

/**
 * Labels to add to a place that is already on a list, from what Google says
 * about it. Only ever additions: the kind of place someone chose is left
 * alone, so of the main labels only "Veg friendly" (a quality, not a kind) can be added.
 */
export function factLabels({ googleTypes = [], googleLabels = [] } = {}) {
  const all = [...googleTypes.flatMap((t) => GOOGLE_TYPE[t] || []), ...googleLabels];
  return uniq(all.filter((c) => groupOf(c) !== 'main' || mainByName.get(lower(c))?.kind === 'extra'));
}

const MAX_AUTO = 9;

/**
 * Work out labels for a new place. Main labels come first, and a type is
 * always included when one can be worked out.
 * @param {{osmKey?:string, osmValue?:string, googleTypes?:string[], googleLabels?:string[], name?:string, text?:string, extra?:string[]}} info
 */
export function autoCategories(info = {}) {
  const out = [];
  if (info.osmValue && OSM_VALUE[info.osmValue]) out.push(...OSM_VALUE[info.osmValue]);
  else if (info.osmKey && OSM_KEY[info.osmKey]) out.push(...OSM_KEY[info.osmKey]);
  for (const t of info.googleTypes || []) if (GOOGLE_TYPE[t]) out.push(...GOOGLE_TYPE[t]);
  out.push(...(info.googleLabels || [])); // what Google says it serves and offers (geo.js)
  out.push(...(info.extra || []));
  out.push(...keywordCategories(info.name));
  out.push(...keywordCategories(info.text));
  return withMainLabels(out).slice(0, MAX_AUTO);
}
