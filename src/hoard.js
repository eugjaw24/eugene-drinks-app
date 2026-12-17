// The "hoard" scene: a rocks glass with a gold coin on the ice and a pile of coins
// beside it, and a small duck-billed thief on all fours. Used by the "hoard" reveal
// and its menu still. Drawn in the same 100 x 100 units as the glasses
// (src/glasses.js), so it lines up with the "rocks-large-ice" glass; it spills past
// the sides. src/reveals.css moves the groups by class. With Reduce Motion on,
// nothing moves and the thief sits perched on the rim, eyeing the coin.

// A coin lying flat, centred on x, y.
const coin = (x, y, rx = 8) =>
  `<path class="coin-edge" d="M${x - rx} ${y} V${y + 2.4} A${rx} ${rx * 0.38} 0 0 0 ${x + rx} ${y + 2.4} V${y}"/>` +
  `<ellipse class="coin-face" cx="${x}" cy="${y}" rx="${rx}" ry="${rx * 0.38}"/>`;

// The pile, bottom coin first. "order" is the turn in which each one is stolen;
// "to" is how far it travels to reach the thief's bill.
const PILE = [
  { order: 3, to: [-8, -4], art: coin(13, 82.5) },
  { order: 2, to: [-9, 1], art: coin(14, 77.5) },
  { order: 1, to: [-8, 6], art: coin(12.5, 72.5) },
  { order: 0, to: [-6, -3], art: '<ellipse class="coin-face" cx="0" cy="82" rx="3.2" ry="5.6" transform="rotate(28 0 82)"/>' },
];

// The thief, facing right, drawn around its own origin: the ground between its feet.
const leg = (x, cls) =>
  `<g transform="translate(${x} 0)"><path class="${cls}" d="M-2.2 -7 L-2 -1.6 Q-2 0 -.4 0 H3 Q3.6 -1.4 1.8 -1.8 L2.2 -7 Z"/></g>`;
const LEGS_FAR = leg(-7, 'leg fur-far leg-b') + leg(10, 'leg fur-far leg-a');
const LEGS_NEAR = leg(-12, 'leg fur-near leg-a') + leg(5, 'leg fur-near leg-b');

function thief(id) {
  return `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">` +
    '<stop class="fur-top" offset="0"/><stop class="fur-mid" offset="0.5"/><stop class="fur-low" offset="1"/></linearGradient></defs>' +
    `<g class="thief"><g class="thief-size"><g class="legs-far">${LEGS_FAR}</g>` +
    `<path fill="url(#${id})" d="M-14 -13 Q-21 -14 -25 -8.6 Q-21 -4.6 -14 -5 Z"/>` +
    `<path fill="url(#${id})" d="M-17 -8 Q-18.6 -21.6 -5 -22 Q5 -22 12 -17 L13 -6 Q4 -2 -6 -2.4 Q-16 -2 -17 -8 Z"/>` +
    '<path class="fur-tick" d="M-10 -16.4 Q-11.6 -15.6 -12 -14 M-4.6 -17.4 Q-6.2 -16.6 -6.6 -15 M-6.6 -11 Q-8.2 -10.2 -8.6 -8.6"/>' +
    `<g class="legs-near">${LEGS_NEAR}</g>` +
    `<path fill="url(#${id})" d="M6.6 -12.4 Q7 -20.4 13 -20.8 Q13.2 -22.6 14.6 -23.4 Q14.8 -22 15.6 -21 Q21.6 -20 21.6 -13.6 Q21 -6.2 14 -5.8 Q7 -6.2 6.6 -12.4 Z"/>` +
    '<path class="bill" d="M19 -13.6 Q24 -14.2 27.6 -10.6 Q28.2 -8.4 25 -8 Q20 -7.4 17.4 -9.4 Q17 -12 19 -13.6 Z"/>' +
    '<path class="bill-line" d="M19.4 -9.8 Q23.4 -9 27 -10"/>' +
    '<circle class="eye" cx="16.2" cy="-15" r="1.6"/><circle class="eye-light" cx="16.8" cy="-15.6" r=".55"/></g></g>';
}

let sceneCount = 0;

const pileCoins = () => PILE.map((c) =>
  `<g class="pile-coin" style="--n:${c.order};--tx:${c.to[0]}px;--ty:${c.to[1]}px">${c.art}</g>`).join('');
const iceCoin = () => `<g class="ice-coin">${coin(46, 44.5, 7)}</g>`;
const svg = (inside) => `<svg class="hoard" viewBox="0 0 100 100" aria-hidden="true">${inside}</svg>`;

// The reveal's scene.
export function hoardScene() {
  return svg(pileCoins() + iceCoin() + thief(`hoard-fur-${++sceneCount}`));
}

// The menu still: the thief peeks round the left side of the glass at the pile. It
// is mirrored to face left, and everything past the glass's edge is cut off, so it
// looks like the rest of it is behind the glass. The pile moves over to make room.
export function hoardStill() {
  const id = `hoard-fur-${++sceneCount}`;
  return svg(
    `<clipPath id="${id}-clip"><path d="M-60 0 H21 V34 L24 88 V96 H-60 Z"/></clipPath>` +
    `<g clip-path="url(#${id}-clip)"><g transform="translate(32 88) scale(-1 1)">${thief(id)}</g></g>` +
    `<g transform="translate(-18 0)">${pileCoins()}</g>${iceCoin()}`);
}
