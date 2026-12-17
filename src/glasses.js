// Drawn glasses: the picture shown for a drink that has no image (or while its
// image loads). Each glass is drawn in a 100 x 100 box: an ink outline, and the
// liquid filled with the drink's "color" from menu.json.
//
// A drink picks its glass with "glass": "<name>"; without one it gets the coupe.
// To add a glass, add an entry here: "liquid" is the filled shape, "outline" the
// lines drawn on top, "extra" (optional) anything drawn over the liquid, and
// "rim" the height of the glass's top edge (0 is the top of the box), which the
// "float" reveal uses to hover things just above the glass, and "depth" the top
// and bottom of the liquid, which the fizz bubbles rise between.

export const DEFAULT_GLASS = 'coupe';

const FOOT = 'M34 87 Q50 82 66 87';

export const GLASSES = {
  coupe: {
    rim: 22,
    depth: [30, 57],
    liquid: 'M21 31 Q50 29 79 31 Q77 55 50 57 Q23 55 21 31 Z',
    outline: ['M16 24 Q50 22 84 24 Q82 59 50 61 Q18 59 16 24 Z', `M50 61 V84 ${FOOT}`],
  },
  martini: {
    rim: 18,
    depth: [25, 55],
    liquid: 'M21 25 L79 25 L50 55 Z',
    outline: ['M12 18 L88 18 L50 58 Z', `M50 58 V84 ${FOOT}`],
  },
  flute: {
    rim: 8,
    depth: [22, 58],
    liquid: 'M40 22 L60 22 Q61 50 50 58 Q39 50 40 22 Z',
    outline: ['M38 8 L62 8 Q64 50 50 62 Q36 50 38 8 Z', `M50 62 V84 ${FOOT}`],
  },
  'nick-and-nora': {
    rim: 20,
    depth: [30, 57],
    liquid: 'M30 30 L70 30 Q71 55 50 57 Q29 55 30 30 Z',
    outline: ['M26 20 L74 20 Q76 60 50 62 Q24 60 26 20 Z', `M50 62 V84 ${FOOT}`],
  },
  rocks: {
    rim: 34,
    depth: [46, 80],
    liquid: 'M25 46 L75 46 L73.4 80 L26.6 80 Z',
    outline: ['M22 34 L78 34 L75 87 L25 87 Z', 'M26 80 H74'],
    extra: 'M40 54 L54 51 L57 65 L43 68 Z', // an ice cube
  },
  // The same glass with one large clear cube that stands above the drink.
  'rocks-large-ice': {
    rim: 34,
    depth: [50, 80],
    liquid: 'M25 50 L75 50 L73.4 80 L26.6 80 Z',
    outline: ['M22 34 L78 34 L75 87 L25 87 Z', 'M26 80 H74'],
    extra: 'M34 47 L50 43 L64 47 L63 70 L49 76 L35 70 Z M34 47 L49 52 L64 47 M49 52 V76',
  },
  highball: {
    rim: 14,
    depth: [30, 81],
    liquid: 'M34 30 L66 30 L65.5 81 L34.5 81 Z',
    outline: ['M31 14 L69 14 L68 87 L32 87 Z', 'M34 81 H66'],
  },
};

export const GLASS_NAMES = Object.keys(GLASSES);

// Height of the liquid's surface, from the top of the glass's 100 x 100 box.
export function glassSurface(name) {
  return (GLASSES[name] || GLASSES[DEFAULT_GLASS]).depth[0];
}

// Height of the middle of the liquid, where the "wand" reveal dips its tip.
export function glassMiddle(name) {
  const [top, bottom] = (GLASSES[name] || GLASSES[DEFAULT_GLASS]).depth;
  return (top + bottom) / 2;
}

// Height of a glass's top edge, from the top of its 100 x 100 box.
export function glassRim(name) {
  return (GLASSES[name] || GLASSES[DEFAULT_GLASS]).rim;
}

// The SVG markup for a glass. An unknown name falls back to the default glass,
// so a typo in menu.json never breaks the page (npm test reports it instead).
// With fizz: true, small bubbles rise through the liquid (clipped to its shape).
// With spread: true, a pool of the drink's colour sits in the middle of the liquid,
// for a reveal to grow outward (the "wand" reveal).
// With fizz: 'still', the bubbles sit fixed at spread-out heights (menu cards).
const FIZZ_BUBBLES = 7;
let clipCount = 0;
export function glassSvg(name, { fizz = false, spread = false } = {}) {
  const glass = GLASSES[name] || GLASSES[DEFAULT_GLASS];
  const outline = glass.outline.map((d) => `<path class="glass-outline" d="${d}"/>`).join('');
  const extra = glass.extra ? `<path class="glass-ice" d="${glass.extra}"/>` : '';
  return `<svg class="drink-glass" viewBox="0 0 100 100" aria-hidden="true">` +
    `<path class="glass-liquid" d="${glass.liquid}"/>${spread ? spreadPool(glass) : ''}${fizz ? fizzBubbles(glass, fizz === 'still') : ''}${extra}${outline}</svg>`;
}

// Still bubbles: fixed spots across the liquid, as [x, share of the depth, radius].
const STILL_FIZZ = [[46, 0.2, 0.9], [53, 0.38, 0.7], [48, 0.55, 1], [55, 0.7, 0.8], [50, 0.85, 0.6]];

function fizzBubbles(glass, still = false) {
  const id = `liquid-clip-${++clipCount}`;
  const [top, bottom] = glass.depth;
  let bubbles = '';
  if (still) {
    for (const [x, share, r] of STILL_FIZZ) {
      bubbles += `<circle class="fizz still-fizz" cx="${x}" cy="${(top + (bottom - top) * share).toFixed(1)}" r="${r}"/>`;
    }
  }
  for (let i = 0; i < (still ? 0 : FIZZ_BUBBLES); i++) {
    const x = (40 + Math.random() * 20).toFixed(1);
    const r = (0.5 + Math.random() * 0.6).toFixed(2);
    const delay = (Math.random() * 2.5).toFixed(2);
    const speed = (1.4 + Math.random() * 1.2).toFixed(2);
    bubbles += `<circle class="fizz" cx="${x}" cy="${bottom - 2}" r="${r}" ` +
      `style="--rise:${bottom - top}px;--d:${delay}s;--speed:${speed}s"/>`;
  }
  return clipToLiquid(glass, id, bubbles);
}

// A soft-edged circle in the middle of the liquid. Full size it covers the whole
// drink; src/reveals.css scales it up from nothing.
function spreadPool(glass) {
  const id = `liquid-clip-${++clipCount}`;
  const [top, bottom] = glass.depth;
  return `<radialGradient id="${id}-fill"><stop class="spread-core" offset="0"/>` +
    `<stop class="spread-body" offset="0.45"/><stop class="spread-body" offset="0.78"/>` +
    `<stop class="spread-edge" offset="1"/></radialGradient>` +
    clipToLiquid(glass, id, `<circle class="spread" cx="50" cy="${(top + bottom) / 2}" r="36" fill="url(#${id}-fill)"/>`);
}

// Wrap shapes so they only show inside the liquid.
function clipToLiquid(glass, id, shapes) {
  return `<clipPath id="${id}"><path d="${glass.liquid}"/></clipPath><g clip-path="url(#${id})">${shapes}</g>`;
}
