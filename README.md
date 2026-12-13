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
src/styles.css          base layout (mobile first)
src/reveals.css         reveal effects: fade, shimmer, bubbles, smoke, embers
menus/potions/
  menu.json             everything you edit: settings, text, drinks, quiz
  theme.css             parchment look
  images/               drink artwork (see images/README.md)
  qr.png                QR code pointing at the live site
tests/walk-tree.mjs     walks every quiz path and counts results per drink
```

## Run it locally

The page loads `menu.json` with `fetch`, which browsers block for files opened
straight from Finder. Serve the folder instead, from the repo root:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000. Stop the server with Ctrl+C.

## Test the quiz

```bash
npm test
```

This checks `menu.json` for mistakes (bad ids, loops, unreachable questions),
prints every path through the quiz, and, because `quiz.expectEqual` is `true`,
fails unless every drink is reached by the same number of paths.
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
| `interactive` | Reserved for the secret-drink feature; does nothing yet |

### text

All the words on the page that are not drinks or questions: `tagline`, `intro`,
`startButton`, `fullMenuLink`, `startOver`, `resultLead`, `seeAllLink`,
`retakeButton`, `menuHeading`, `takeQuizButton`, `hint` (reserved). Example:

```json
"seeAllLink": "Not your potion? See all four",
```

### drinks

```json
{
  "id": "amortentia",
  "name": "Amortentia",
  "description": "Gin, guava and hibiscus syrup, topped with sparkling wine.",
  "traits": ["light", "zesty", "bubbly", "romantic"],
  "note": "",
  "image": "amortentia.webp",
  "color": "#e8577a",
  "reveal": "bubbles",
  "effectColor": "#f29bb2"
}
```

| Field | Meaning |
| --- | --- |
| `id` | Short name the quiz uses to point at this drink. Change it in the quiz too. |
| `name`, `description` | Shown on the result and the menu card |
| `traits` | Small words under the name; use `[]` for none |
| `note` | Small italic warning or aside; `""` for none |
| `image` | Filename inside `images/` |
| `color` | Liquid colour of the fallback glass |
| `reveal` | `fade`, `shimmer`, `bubbles`, `smoke` or `embers` |
| `effectColor` | Colour of the reveal particles |
| `secret` | `true` hides the drink from the menu and the quiz |

### quiz

`start` is the id of the first question. Each question has two answers, `a` and `b`.
An answer either goes to another question with `"next"` or ends on a drink with `"drink"`:

```json
{ "id": "lychee-twist", "text": "Bubbles or bitterness?",
  "a": { "label": "Bubbles", "drink": "amortentia" },
  "b": { "label": "Bitterness", "drink": "draught-of-living-death" } }
```

To reword a question, change only `text` or a `label`. To change where an answer
leads, change its `next` or `drink`, then run `npm test`.

## Publishing

The site is served by GitHub Pages from the root of the `main` branch:
https://eugjaw24.github.io/eugene-drinks-app/

Pushing to `main` updates the live site within a minute or two. The QR code points
at that URL, so it stays valid as long as the repo name and owner do not change.

To regenerate the QR code:

```bash
qrencode -o menus/potions/qr.png -s 16 -m 4 -l M "https://eugjaw24.github.io/eugene-drinks-app/"
```
