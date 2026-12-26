// ─────────────────────────────────────────────────────────────────────────
// The app's name and its MAIN LABELS. Edit freely; no secrets live here.
// ─────────────────────────────────────────────────────────────────────────

export const appName = 'Cafe Finder';

// Main labels drive the tabs above the list, the groups in the list and the
// look of the pins. A place can have several.
//
//   kind 'type'   what the place is. Sets the pin's colour and symbol. A place
//                 with two types (a cafe that turns into a bar) gets a
//                 two-colour pin.
//   kind 'extra'  something true of it whatever it is. Shown as a small
//                 coloured dot on the corner of the pin.
//
// name      the label saved on places (changing it later orphans old places)
// plural    heading used for the group in the list
// tab       short text under the icon in the tab bar
// icon      one of: cup, glass, fork, leaf, sun, star, heart, cake, pin
// fallback  true on ONE type label: places with no type at all are counted
//           under it. It can also be chosen by hand like any other.
export const mainLabels = [
  { name: 'Cafe', plural: 'Cafes', tab: 'Cafes', kind: 'type', icon: 'cup', color: '#f2b84b' },
  { name: 'Bar', plural: 'Bars', tab: 'Bars', kind: 'type', icon: 'glass', color: '#b592ff' },
  { name: 'Restaurant', plural: 'Restaurants', tab: 'Restaurants', kind: 'type', icon: 'fork', color: '#ff8168' },
  { name: 'Veg friendly', plural: 'Veg friendly', tab: 'Veg', kind: 'extra', icon: 'leaf', color: '#7ddc8a' },
  { name: 'Dessert', plural: 'Desserts', tab: 'Dessert', kind: 'type', icon: 'cake', color: '#ff8fc6' },
  { name: 'Others', plural: 'Others', tab: 'Others', kind: 'type', icon: 'pin', color: '#8f98ad', fallback: true },
];

// Scores. Each place can be given a score out of `max`. Giving a score also
// sets its status: `goAgainFrom` or more means "been, would go again" (it
// stays on your map with a tick); anything lower means "been, done with it"
// (hidden unless you ask). You can still change the status by hand afterwards.
export const scoring = { max: 10, step: 0.5, goAgainFrom: 7 };
