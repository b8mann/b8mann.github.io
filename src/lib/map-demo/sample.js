// Made-up places for the portfolio demo. Hours: [opens, closes] every day; 26 means 2 am the next morning.
const P = (name, area, lat, lng, osmValue, open, close, extra = []) => ({ name, area, lat, lng, osmValue, open, close, extra });
export const PLACES = [
  P('Slow Drip', 'Tiong Bahru', 1.2849, 103.8322, 'cafe', 8, 17),
  P('Second Breakfast', 'Joo Chiat', 1.3125, 103.9005, 'cafe', 7.5, 16),
  P('Oat & Ember', 'Holland Village', 1.3112, 103.7958, 'cafe', 9, 21),
  P('Half Moon Social', 'Kampong Glam', 1.3021, 103.8592, 'cafe', 10, 25, ['Bar']),
  P('Corner Stool', 'Tanjong Pagar', 1.2782, 103.8437, 'bar', 17, 26),
  P('Low Tide', 'East Coast', 1.3052, 103.9128, 'bar', 16, 25),
  P('Paper Moon', 'Chinatown', 1.2812, 103.8461, 'bar', 18, 27),
  P('Night Kettle', 'Jalan Besar', 1.3093, 103.8571, 'bar', 17, 24.5),
  P('Little Furnace', 'Telok Ayer', 1.2806, 103.8478, 'restaurant', 12, 22.5),
  P('Green Ladle', 'Little India', 1.3069, 103.8512, 'restaurant', 11, 21.5),
  P('Salt Union', 'Robertson Quay', 1.2907, 103.8372, 'restaurant', 18, 23),
  P('Tin Roof Noodles', 'Tampines', 1.3541, 103.9437, 'restaurant', 10, 20),
  P('Cloud Nine Gelato', 'Serangoon', 1.3508, 103.8727, 'ice_cream', 12, 23),
];

const hm = (h) => `${String(Math.floor(h)).padStart(2, '0')}${String(Math.round((h % 1) * 60)).padStart(2, '0')}`;
export const hoursOf = (p) => [0, 1, 2, 3, 4, 5, 6].map((d) =>
  `${d}:${hm(p.open)}-${(d + (p.close >= 24 ? 1 : 0)) % 7}:${hm(p.close % 24)}`);

const key = (s) => s.normalize('NFD').toLowerCase().replace(/\band\b/g, '&').replace(/[^a-z0-9&]/g, '');
const byKey = new Map(PLACES.map((p) => [key(p.name), p]));
export const findPlace = (name) => byKey.get(key(name)) || null;

// `scrap` is the note in the demo. The tests read the others too.
export const SAMPLES = {
  scrap: `CAFES!!
- Slow Drip, flat white
- Second Breakfast 9/10
- Oat & Ember, Holland V
- Half Moon Social - coffee by day

bars: Corner Stool; Low Tide; Paper Moon

dinner
- Little Furnace - pizza, date night
- Green Ladle (book ahead) 8.5/10
- Salt Union (too loud) 5/10
- Tin Roof Noodles

dessert
- Cloud Nine Gelato`,
  notes: `Cafés
[ ] Slow Drip – flat white, laptop friendly
[v] Second Breakfast (sourdough) 9/10
- Oat & Ember, Holland Village
- Half Moon Social – coffee by day, cocktails later

Bars: Corner Stool; Low Tide; Paper Moon

Dinner
• Little Furnace @ Telok Ayer - pizza, date night
• Green Ladle (veg friendly) 8.5/10
    - book ahead
[x] Salt Union (too loud) 5/10
• Tin Roof Noodles

Dessert
- Cloud Nine Gelato`,
  chat: `[12/03/26, 21:14] Priya: Night Kettle, great natural wine list
[12/03/26, 21:15] Sam: <Media omitted>
[12/03/26, 21:16] Sam: Corner Stool @ Tanjong Pagar
[13/03/26, 09:02] Priya: Slow Drip - best flat white
[13/03/26, 09:05] Sam: Second Breakfast 4.5/5
[13/03/26, 12:40] Priya: Little Furnace for pizza
[13/03/26, 12:41] Sam: Cloud Nine Gelato`,
  sheet: `Place,Area,Score,Been?,Comments
Low Tide,East Coast,8,yes,sunset views
Paper Moon,Chinatown,,no,speakeasy
Green Ladle,Little India,8.5,yes,vegetarian thali
Salt Union,Robertson Quay,5,yes,too loud
Tin Roof Noodles,Tampines,,no,cheap eats
Half Moon Social,Kampong Glam,7.5,yes,live jazz on Fridays`,
};
