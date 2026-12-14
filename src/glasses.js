// Drawn glasses: the picture shown for a drink that has no image (or while its
// image loads). Each glass is drawn in a 100 x 100 box: an ink outline, and the
// liquid filled with the drink's "color" from menu.json.
//
// A drink picks its glass with "glass": "<name>"; without one it gets the coupe.
// To add a glass, add an entry here: "liquid" is the filled shape, "outline" the
// lines drawn on top, "extra" (optional) anything drawn over the liquid, and
// "rim" the height of the glass's top edge (0 is the top of the box), which the
// "float" reveal uses to hover things just above the glass.

export const DEFAULT_GLASS = 'coupe';

const FOOT = 'M34 87 Q50 82 66 87';

export const GLASSES = {
  coupe: {
    rim: 22,
    liquid: 'M21 31 Q50 29 79 31 Q77 55 50 57 Q23 55 21 31 Z',
    outline: ['M16 24 Q50 22 84 24 Q82 59 50 61 Q18 59 16 24 Z', `M50 61 V84 ${FOOT}`],
  },
  martini: {
    rim: 18,
    liquid: 'M21 25 L79 25 L50 55 Z',
    outline: ['M12 18 L88 18 L50 58 Z', `M50 58 V84 ${FOOT}`],
  },
  flute: {
    rim: 8,
    liquid: 'M40 22 L60 22 Q61 50 50 58 Q39 50 40 22 Z',
    outline: ['M38 8 L62 8 Q64 50 50 62 Q36 50 38 8 Z', `M50 62 V84 ${FOOT}`],
  },
  'nick-and-nora': {
    rim: 20,
    liquid: 'M30 30 L70 30 Q71 55 50 57 Q29 55 30 30 Z',
    outline: ['M26 20 L74 20 Q76 60 50 62 Q24 60 26 20 Z', `M50 62 V84 ${FOOT}`],
  },
  rocks: {
    rim: 34,
    liquid: 'M25 46 L75 46 L73.4 80 L26.6 80 Z',
    outline: ['M22 34 L78 34 L75 87 L25 87 Z', 'M26 80 H74'],
    extra: 'M40 54 L54 51 L57 65 L43 68 Z', // an ice cube
  },
  highball: {
    rim: 14,
    liquid: 'M34 30 L66 30 L65.5 81 L34.5 81 Z',
    outline: ['M31 14 L69 14 L68 87 L32 87 Z', 'M34 81 H66'],
  },
};

export const GLASS_NAMES = Object.keys(GLASSES);

// Height of a glass's top edge, from the top of its 100 x 100 box.
export function glassRim(name) {
  return (GLASSES[name] || GLASSES[DEFAULT_GLASS]).rim;
}

// The SVG markup for a glass. An unknown name falls back to the default glass,
// so a typo in menu.json never breaks the page (npm test reports it instead).
export function glassSvg(name) {
  const glass = GLASSES[name] || GLASSES[DEFAULT_GLASS];
  const outline = glass.outline.map((d) => `<path class="glass-outline" d="${d}"/>`).join('');
  const extra = glass.extra ? `<path class="glass-ice" d="${glass.extra}"/>` : '';
  return `<svg class="drink-glass" viewBox="0 0 100 100" aria-hidden="true">` +
    `<path class="glass-liquid" d="${glass.liquid}"/>${extra}${outline}</svg>`;
}
