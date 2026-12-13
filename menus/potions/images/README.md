# Potion images

Drop the artwork here using these exact filenames. Until a file exists, the page
draws a simple glass in the drink's colour instead, so nothing breaks.

| File | Drink |
| --- | --- |
| `lychee-levitation.webp` | Lychee Levitation |
| `amortentia.webp` | Amortentia |
| `felix-felicis.webp` | Felix Felicis |
| `draught-of-living-death.webp` | Draught of Living Death |
| `dragons-blood.webp` | Dragon's Blood (secret, shown when the ball is opened) |

Secret ball pieces (optional; a drawn placeholder is used until they exist):

| File | Piece |
| --- | --- |
| `ball.webp` | The ball body, square, the ball filling the frame |
| `wing-left.webp` | Left wing, 3:2 landscape, attaching at its right edge |
| `wing-right.webp` | Right wing, 3:2 landscape, attaching at its left edge |

Use your own or licensed artwork only: the site and repo are public.

Specs: WebP with a transparent background, square (about 800 x 800 px), under 200 KB each.
The glass should sit roughly centred with some empty space around it, because the
reveal particles (bubbles, embers and so on) float over the lower and middle part.

To use a different filename, change that drink's `"image"` value in `../menu.json`.
