---
name: Cafe Finder
order: 2
sign: orange
icon: coffee
headline: Forty saved cafes and no idea where to eat?
teaser: "Paste in your list of places to try and get a map of them. Pick a time to see what is open, nearest first."
summary: "Cafe Finder turns the messy list in your notes or chats into a map, and finds the closest place that is open."
status: Working app
stack: [JavaScript modules, MapLibre GL, Firebase, Cloudflare Pages]
glance:
  what: "Full-stack map app with shared lists"
  method: "A rule-based parser turns notes, chats and spreadsheets into places. Search filters by opening hours and ranks by distance."
demo: map
live: https://kool-kafe-klub.pages.dev
liveNote: The app needs a Google sign-in. The demo here does not.
---

## The problem

Everyone has a list of places to try. It lives in notes, chats and saved map links, and none of those can answer the question you have when you are out: which of these is near me, open, and worth it?

## Reading the mess

People do not keep tidy lists. One line in a note might be a single cafe, four bars separated by commas, or a cafe followed by its neighbourhood. The parser handles headings, bullets, tick boxes, brackets, sub-notes and scores such as 9/10 or 4.8/5. It strips names and timestamps from chat exports. For spreadsheets it works out what each column holds.

It is deliberately cautious. "Common Man, Joo Chiat" is a place and its area, not two places. In the app you check every match before anything is saved.

## Labels and filters

Each place gets a main label, such as cafe or bar, plus any that its name and note point to: coffee, date night, work-friendly. A score sets the status. Seven or more means you would go back; anything lower means you would not, and the place drops off the map unless you ask for it.

Filters combine. Pick cafes and bars to see both, then add a label such as date night to narrow them down.

"Open at" picks a day and time instead of only now. Hours are stored as spans of the week in minutes, so a bar that closes at 2 am on Saturday still counts as Friday night.

## The map

Pins take the colour and symbol of what a place is, and one that is both a cafe and a bar gets two colours. When pins would overlap they merge into a ring that shows the mix inside. Names appear only where they fit.

"Closest to me" ranks whatever the filters show, from where you are or from anywhere you choose.

## Shared lists

Lists sync through Firebase, and friends can join as editors or viewers. Security rules in the database decide who can read and write, so the browser code is not trusted with it.

Each place is stored under an id worked out from the place itself. Two people adding the same cafe write the same record, so duplicates cannot pile up.

## Built to run on free tiers

There is no framework and no build step: the app is plain JavaScript modules and one small server function. Google search is optional. Its answers are remembered for 30 days and shared by everyone, and the app stops calling Google at a weekly and monthly limit, then falls back to OpenStreetMap search.

## Limits

56 unit tests and a scripted browser run cover the logic. Live Firebase sync, real Google answers and real phones are not covered by them.

The demo on this page runs the app's own note reader, labels, opening hours and pin code. Its places are made up, and it looks names up in that short list instead of searching a real map.
