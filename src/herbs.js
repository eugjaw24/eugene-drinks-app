// The "herbs" still: cucumber slices, mint and basil floating in still water.
// Drawn in the same 100 x 100 units as the glasses (src/glasses.js), placed inside
// the liquid of the highball.

// A cucumber slice. "tilt" squashes it: 1 is face on, lower is nearer edge on.
const slice = (x, y, r, turn, tilt) => {
  let seeds = '';
  for (let a = 0; a < 360; a += 60) {
    seeds += `<ellipse class="cucumber-seed" cx="0" cy="${-r * 0.45}" rx="${r * 0.09}" ry="${r * 0.2}" transform="rotate(${a})"/>`;
  }
  return `<g transform="translate(${x} ${y}) rotate(${turn}) scale(1 ${tilt})">` +
    `<circle class="cucumber-rind" r="${r}"/><circle class="cucumber-flesh" r="${r * 0.82}"/>${seeds}</g>`;
};

// Mint is toothed and pointed; basil is broad and smooth. Both point up from 0, 0.
const mint = (x, y, size, turn) =>
  `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${size})">` +
  '<path class="mint" d="M0 6 Q-2.6 5.4 -3 3.4 L-4 3 Q-3.6 1.6 -3.8 .8 L-4.4 0 Q-3.6 -1.4 -3.4 -2.4 L-3.6 -3.2 Q-2 -4.8 0 -7 Q2 -4.8 3.6 -3.2 L3.4 -2.4 Q3.6 -1.4 4.4 0 L3.8 .8 Q3.6 1.6 4 3 L3 3.4 Q2.6 5.4 0 6 Z"/>' +
  '<path class="herb-vein" d="M0 7.6 V-4.6 M0 3 L-2 1.4 M0 3 L2 1.4 M0 0 L-2 -1.6 M0 0 L2 -1.6"/></g>';
const basil = (x, y, size, turn) =>
  `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${size})">` +
  '<path class="basil" d="M0 6 Q-5.4 4.4 -4.8 -.6 Q-4 -5 0 -7.4 Q4 -5 4.8 -.6 Q5.4 4.4 0 6 Z"/>' +
  '<path class="herb-vein" d="M0 8 V-5 M0 2.6 Q-2 2 -3 .4 M0 2.6 Q2 2 3 .4 M0 -.6 Q-1.6 -1.2 -2.4 -2.6 M0 -.6 Q1.6 -1.2 2.4 -2.6"/></g>';

// Scattered by hand: mixed sizes, angles and overlaps, with more of it near the top,
// where it floats.
export function herbsStill() {
  return '<svg class="herbs" viewBox="0 0 100 100" aria-hidden="true">' +
    mint(51.5, 49, 0.7, 12) + slice(42.4, 37.6, 7.2, -24, 0.8) + basil(54.6, 36.4, 1.05, 74) +
    slice(59.4, 46.6, 5.4, 62, 0.55) + mint(40.6, 50.6, 0.95, -68) +
    basil(58.6, 61.4, 0.8, -28) + slice(46.4, 62.6, 7.4, 12, 0.94) +
    mint(57.4, 74.2, 0.85, 118) + slice(42.8, 75.4, 4.8, -38, 0.62) + '</svg>';
}
