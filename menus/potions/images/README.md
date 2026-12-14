# Potion images

Pictures used by the menu live here.

**Drinks** are drawn (a glass shape in the drink's colour, chosen with `"glass"` in
`../menu.json`), so they need no files. To show a real photo for a drink instead,
put it here and add `"image": "<filename>"` to that drink; the drawn glass shows
until the photo loads, or if it is missing.

**Lychee Levitation's floating lychees:** `lychee-peeled.svg` and
`lychee-unpeeled.svg`, listed in that drink's `"floaters"`.

Secret ball pieces (optional; a drawn placeholder is used until they exist):

| File | Piece |
| --- | --- |
| `ball.webp` | The ball body, square, the ball filling the frame |
| `wing-left.webp` | Left wing, 3:2 landscape, attaching at its right edge |
| `wing-right.webp` | Right wing, 3:2 landscape, attaching at its left edge |

Use your own or licensed artwork only: the site and repo are public.

Specs for any photo: WebP with a transparent background, square (about 800 x 800 px),
under 200 KB. Keep the glass roughly centred with some empty space around it, because
the reveal effects play around and above it.
