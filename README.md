# eugene-drinks-app

A general drinks menu for phones, served as a static site (no backend, no build step,
no tracking). A menu is either a plain list of drinks (`static`) or a short
would-you-rather quiz that reveals one drink (`quiz`).

The first menu is the potions party menu in `menus/potions`.

## Layout

```
index.html              entry page; data-menu="menus/potions" picks the menu folder
src/app.js              engine: loads a menu, shows the quiz, result and full menu
src/tree.js             menu and quiz rules, shared by the app and the test
src/glasses.js          the drawn glasses (coupe, martini, flute and so on)
src/hoard.js            the drawn scene for the "hoard" reveal (use it with the rocks-large-ice glass)
src/herbs.js            the drawn cucumber and herbs for the "herbs" still
src/styles.css          base layout (mobile first)
src/reveals.css         reveal effects: fade, shimmer, bubbles, smoke, embers, float, hearts, leap, wand, hoard, dragon
src/secret.js           optional secret ball (loaded only when the secret is on)
src/secret.css          its styles (also loaded only when the secret is on)
menus/potions/
  menu.json             everything you edit: settings, text, drinks, quiz
  theme.css             parchment look
  images/               pictures: the floating lychees, optional photos (see images/README.md)
  qr.png                QR code pointing at the live site
tests/walk-tree.mjs     walks every quiz path and counts results per drink
```

## Run it locally

The page loads `menu.json` with `fetch`, which browsers block for files opened
straight from Finder. Serve the folder instead, from the repo root:

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```

Then open http://localhost:8000. Stop the server with Ctrl+C.

`--bind 127.0.0.1` keeps the server visible to this Mac only. Without it, any device
on the same Wi-Fi could open it while it runs.

## Test the quiz

```bash
npm test
```

This checks `menu.json` for mistakes (bad ids, loops, unreachable questions),
prints every path through the quiz, and fails unless the quiz matches the checks it
sets for itself: 4 questions on every path, and the number of paths per drink listed
in `quiz.expectPaths` (see "quiz" below).
Run it after every quiz edit. To check another menu: `node tests/walk-tree.mjs menus/<name>`.

## Editing menu.json

JSON is strict: double quotes only, a comma between items, no comma after the last
item, no comments. If the page shows "menu.json is not valid JSON", the message
names the position of the problem. `npm test` catches the same mistakes.

### settings

| Field | Meaning |
| --- | --- |
| `title` | Page title and main heading |
| `mode` | `"quiz"` (quiz first, then full menu) or `"static"` (full menu only) |
| `secret` | The secret ball: `{ "enabled": true, "drink": "<secret drink id>" }` (see below) |

### The secret ball

With `settings.secret.enabled` set to `true`, a small winged ball flutters around
the page:

- **Quiz screens:** small and faded near the edges. It cannot be touched, so it never
  blocks an answer.
- **A drink result:** bigger, slower and pulsing. Tapping it catches it.
- **The full menu:** the same, but after about 2.5 seconds it settles in a strip at the
  top of the page and hovers there, so it never covers the menu text.
- **Secret screen:** the ball, large, with the `hint` text. Pinching it apart (or holding
  it for 2 seconds) opens it and reveals the secret drink. "Give up" goes back.
- **After the secret drink:** "Back to the menu" returns to the guest's quiz result and
  the ball can be caught again. The secret drink never appears on the menu.

**Turning it off:** set `"enabled": false`. The ball's code is then never loaded, so
the site behaves exactly as it did without it. If the ball ever hits an error while on,
it switches itself off and the rest of the page keeps working.

**Trying it without turning it on for everyone:** add `?secret=on` to the address,
for example `https://eugjaw24.github.io/eugene-drinks-app/?secret=on`. That visit gets
the ball even while `enabled` is `false`. `?secret=off` does the opposite.

The secret drink must exist in `drinks` with `"secret": true`. `npm test` checks this.
Ball images (optional, in `images/`): `ball.webp`, `wing-left.webp`, `wing-right.webp`.
Until they exist, a drawn placeholder ball is used.

### text

All the words on the page that are not drinks or questions: `tagline`, `intro`,
`startButton`, `fullMenuLink`, `startOver`, `brewingText` (a short line shown for
0.8 seconds before the reveal; leave it out to skip the pause), `resultLead`, `seeAllLink`,
`retakeButton`, `menuHeading`, `sortMeButton` (top of the full menu, starts the quiz),
`yourDrinkHeading` and `otherDrinksHeading` (full menu after a quiz), and for the
secret ball: `hint` (text under the big ball), `giveUpLink`, `secretResultLead`,
`secretBackLink`. Example:

```json
"seeAllLink": "Not your potion? See all",
```

### drinks

Drinks appear on the full menu in the order they are listed here.

```json
{
  "id": "amortentia",
  "name": "Amortentia",
  "glass": "flute",
  "description": "Gin, guava and hibiscus syrup, topped with sparkling wine.",
  "traits": ["light", "fruity", "bubbly", "romantic"],
  "note": "",
  "color": "#e8577a",
  "reveal": "hearts",
  "fizz": true,
  "effectColor": "#f29bb2"
}
```

| Field | Meaning |
| --- | --- |
| `id` | Short name the quiz uses to point at this drink. Change it in the quiz too. |
| `name`, `description` | Shown on the result and the menu card |
| `traits` | Small words under the name; use `[]` for none |
| `note` | Small italic warning or aside; `""` for none |
| `glass` | Drawn glass shape: `coupe` (the default), `martini`, `flute`, `nick-and-nora`, `rocks`, `rocks-large-ice` or `highball`. `npm test` catches a misspelling; on the page a misspelling falls back to the coupe. |
| `image` | Optional picture inside `images/`; it replaces the drawn glass once it loads |
| `color` | Liquid colour of the fallback glass |
| `colorShift` | Optional: two colours the liquid fades through on the reveal before settling in `color`, e.g. `["#3d5fc2", "#8f66c9"]` for blue, then violet |
| `reveal` | `fade`, `shimmer`, `bubbles`, `smoke`, `embers`, `float`, `hearts`, `leap`, `wand`, `hoard` or `dragon`. On the full menu, `float`, `hearts`, `leap`, `wand` and `hoard` also show a still frame of the effect on the drink's card; the others show just the glass |
| `floaters` | For `float` only: pictures in `images/` that hover and bob above the glass, left to right, e.g. `["lychee-peeled.svg", "lychee-unpeeled.svg", "lychee-peeled.svg"]` |
| `fizz` | `true` adds small bubbles rising through the drink in its glass on the reveal, and still ones on its menu card (for sparkling drinks) |
| `effectColor` | Colour of the reveal particles (for `float`, the sparkles around the floaters) |
| `revealColor` | Colour the theme uses for its reveal (the potions smoke and cauldron glow); falls back to `color` |
| `section` | Optional heading, e.g. `"Stay hydrated"`. The drink is listed under it at the bottom of the full menu and is left out of the quiz, so it needs no `reveal` |
| `still` | Optional: the picture on the menu card, when it should not come from `reveal`. `herbs` floats cucumber, mint and basil in a `highball` |
| `secret` | `true` hides the drink from the menu and the quiz |

### quiz

`start` is the id of the first question. Each question has two answers, `a` and `b`.
An answer either goes to another question with `"next"` or ends on a drink with `"drink"`:

```json
{ "id": "zesty-fate", "text": "Floral or citrusy?",
  "a": { "label": "Floral", "drink": "lychee-levitation" },
  "b": { "label": "Citrusy", "drink": "lumos-maxima" } }
```

To reword a question, change only `text` or a `label`. To change where an answer
leads, change its `next` or `drink`, then run `npm test`.

Optional checks, used only by `npm test`:

| Field | Meaning |
| --- | --- |
| `expectQuestions` | Every path must have exactly this many questions |
| `expectPaths` | How many paths should end on each drink. More paths means a drink comes up more often, so this is where popular drinks get their weight |
| `expectEqual` | `true` means every drink must get the same number of paths |

## Publishing

The site is served by GitHub Pages from the root of the `main` branch:
https://eugjaw24.github.io/eugene-drinks-app/

Branches:

- `main` is the live site. Anything pushed to it is live within a minute or two.
- `develop` is QA. Feature branches merge here first and get tested together.
- `feature/<name>` branches come off `develop`, one idea each. Test locally, then
  merge into `develop`. A feature can sit on `develop` while the next one starts.

Release, when everything on `develop` is ready: `git switch main`, `git merge develop`, `git push`.

The QR code points at the live URL, so it stays valid as long as the repo name and
owner do not change.

To regenerate the QR code:

```bash
qrencode -o menus/potions/qr.png -s 16 -m 4 -l M "https://eugjaw24.github.io/eugene-drinks-app/"
```
