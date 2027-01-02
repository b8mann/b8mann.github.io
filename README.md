# b8mann.github.io

Pratik Shah's portfolio. A static site built with Astro.

## Run it

Needs Node 24 (22.23.4 or later also works).

    npm install
    npm run dev

`npm test` checks the gesture and distance logic. `npm run build` writes the site to `dist/`.

## Add a project

Add a Markdown file to `src/content/projects/`. The panel at the top of the home page, its sign and the project page are all made from it. Add `draft: true` to keep one off the site.

| Field | What it does |
| --- | --- |
| `order` | Position among the projects, lowest first. They come after Experience |
| `sign` | `cobalt`, `orange`, `teal` or `pink` |
| `icon` | Any [Phosphor](https://phosphoricons.com) icon name |
| `headline` | The everyday problem it solves, as a short question |
| `teaser` | One short, plain sentence for the panel on the first screen |
| `summary` | The answer: what the project does about it. Shown on the project's own page |
| `glance` | The home page's line on the project: what it does and the method, in about 20 words |
| `stack` | Tools it is built with, shown under that line |
| `demo` | Optional: `gesture`, `map`, `solver` or `reader` |
| `repo`, `live` | Optional links; each adds a button |
| `video` | Optional, such as `/media/jedify.mp4` for a file in `public/media/` |

Your photo is `public/standing.webp`, a cutout on a clear background with its metadata removed. The About me text is `about` in `src/data/profile.ts`, and its snow and cutouts are in `public/about/`. Your details, experience and skills are in `src/data/profile.ts`. The CV is `public/Pratik-Shah-CV.pdf`, and the page at `/cv/` holds the same words in `src/data/cv.js`. Change both together: the tests fail when they differ.

The solver demo runs code and word lists copied from [daily-game-solvers](https://github.com/b8mann/daily-game-solvers): everything in `src/lib/solver-demo/` except the `*-demo.js`, `clues-board.js` and `clues-worker.js` files, and `public/solver/`. Copy them again when that project changes. `tests/clues-plain.js` is its `test/plain.js`, which checks that every generated clue is true.

## Logos

`public/logos/nus-computing.png`, `nus-cde.png` and `accenture.svg` appear beside the matching entries. Remove a file and that logo disappears; an `.svg` is used ahead of a `.png`. The logos are trademarks of their owners.

## Publish

1. Create a public repository named `b8mann.github.io` and push this folder to `main`.
2. In the repository, open Settings, then Pages, and set Source to GitHub Actions.

Each push to `main` tests, builds and publishes the site.

## Cafe Finder demo

`src/lib/map-demo/` holds copies of the app's own modules (`notes`, `importers`, `categories`, `details`, `util`, `icons`, `map`, `labels`). Changes made for this site are noted at the top of `map.js`. `demo.js` wires them together and `sample.js` has the made-up places. The map loads only when a visitor scrolls near it, and nothing is fetched from other sites.

`singapore.json` is simplified from two sources: the coastline from data.gov.sg via github.com/yinshanyang/singapore, and rail lines and stations from github.com/cheeaun/sgraildata (Open Database License). Keep the credit shown on the map.

## Webcam mode

The hand tracker (MediaPipe) runs in the browser and loads only after a visitor turns it on. The content security policy in `src/layouts/Base.astro` allows connections to this site only, which also blocks MediaPipe's usage logging. The hand model in `public/models/` is Google's Hand Landmarker, Apache License 2.0.
