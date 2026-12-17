// Drinks menu engine. Knows nothing about any particular menu: it reads
// <menu folder>/menu.json, applies <menu folder>/theme.css, and shows either
// a static menu or a quiz that ends on one drink.
//
// Optional secret: when settings.secret.enabled is true (or the page address ends
// in ?secret=on), src/secret.js is loaded and adds a winged ball that can be caught
// and opened to reveal a secret drink. When the secret is off, that file is never
// loaded, and if it ever throws an error the engine switches it off and carries on.

import { validateMenu, validateSecret, validateGlasses, indexById, uniformDepth } from './tree.js';
import { glassSvg, glassRim, glassMiddle, glassSurface } from './glasses.js';
import { hoardScene, hoardStill } from './hoard.js';
import { herbsStill } from './herbs.js';

const app = document.getElementById('app');
const menuBase = (document.body.dataset.menu || 'menus/default').replace(/\/$/, '');

// Reveal effects that src/reveals.css knows how to draw. Anything else falls back to "fade".
const EFFECTS = ['fade', 'shimmer', 'bubbles', 'smoke', 'embers', 'float', 'hearts', 'leap', 'wand', 'hoard', 'dragon'];
const PARTICLES = 14;
// How long the "deciding" beat shows before the reveal, when the menu sets text.brewingText.
const BREWING_MS = 800;

const state = {
  menu: null,
  drinks: null,
  questions: null,
  depth: null,
  secret: null,         // the ball, when the secret is on and loaded
  lastQuizDrink: null,  // the guest's most recent quiz result, for "Back to the menu"
  restore: null,        // redraws the screen the ball was caught on, for "Give up"
};

start();

async function start() {
  try {
    const [menu] = await Promise.all([loadMenu(), loadTheme()]);
    const { errors } = validateMenu(menu);
    if (errors.length) return showError('The menu has a problem', errors);
    // A misspelled glass is not worth stopping the menu for: it falls back to the coupe.
    const glassErrors = validateGlasses(menu).errors;
    if (glassErrors.length) console.warn('Glass problems (using the coupe instead):', glassErrors.join(' '));

    state.menu = menu;
    state.drinks = indexById(menu.drinks);
    document.title = menu.settings.title || document.title;
    preloadImages(menu.drinks);
    await startSecret(menu);

    if (menu.settings.mode === 'quiz') {
      state.questions = indexById(menu.quiz.questions);
      state.depth = uniformDepth(menu.quiz);
      showIntro();
    } else {
      showMenu();
    }
  } catch (err) {
    showError('The menu could not load', [err.message]);
  }
}

// == Secret ==

// Is the secret on? The page address wins (?secret=on or ?secret=off), so it can be
// tested on a phone while the menu file still says off. Otherwise menu.json decides.
function secretWanted(menu) {
  const override = new URLSearchParams(location.search).get('secret');
  if (override === 'on') return true;
  if (override === 'off') return false;
  return menu.settings.secret?.enabled === true;
}

async function startSecret(menu) {
  if (!secretWanted(menu)) return;
  const { errors } = validateSecret(menu);
  if (errors.length) {
    console.warn('Secret switched off:', errors.join(' '));
    return;
  }
  try {
    const { createSecret } = await import('./secret.js');
    state.secret = createSecret({
      base: menuBase,
      settings: menu.settings.secret,
      text,
      el,
      button,
      render,
      onOpen: () => showResult(state.drinks.get(menu.settings.secret.drink), { secret: true }),
      onGiveUp: () => (state.restore ? state.restore() : showMenu()),
      onError: disableSecret,
    });
  } catch (err) {
    disableSecret(err);
  }
}

// Tell the ball which stage it is in: "hidden", "background" (faded, untouchable),
// "catchable" (result screens) or "perched" (full menu: catchable, settles at the top). Any error turns the secret off instead of breaking the page.
function secretStage(stage) {
  if (!state.secret) return;
  try {
    state.secret.setStage(stage);
  } catch (err) {
    disableSecret(err);
  }
}

function disableSecret(err) {
  console.warn('Secret switched off after an error:', err);
  try { state.secret?.destroy(); } catch { /* already broken */ }
  state.secret = null;
}

// == Loading ==

async function loadMenu() {
  const url = `${menuBase}/menu.json`;
  let response;
  try {
    response = await fetch(url, { cache: 'no-cache' });
  } catch {
    throw new Error(`Could not fetch ${url}. If you opened index.html straight from a folder, run a local web server instead (see README).`);
  }
  if (!response.ok) throw new Error(`Could not load ${url} (HTTP ${response.status}).`);
  const raw = await response.text();
  try {
    return JSON.parse(raw);
  } catch (err) {
    throw new Error(`menu.json is not valid JSON: ${err.message}`);
  }
}

// Add the menu's theme stylesheet and wait for it, so the page never flashes unstyled.
// A missing theme is not fatal: the base styles still work.
function loadTheme() {
  return new Promise((resolve) => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = `${menuBase}/theme.css`;
    link.onload = link.onerror = resolve;
    setTimeout(resolve, 3000);
    document.head.append(link);
  });
}

function imageUrl(drink) {
  return drink.image ? `${menuBase}/images/${drink.image}` : null;
}

// Start downloading every drink image now, while the guest answers questions,
// so the reveal does not wait on the network.
function preloadImages(drinks) {
  for (const drink of drinks) {
    const url = imageUrl(drink);
    if (url) new Image().src = url;
  }
}

// == Views ==

function showIntro() {
  const t = text();
  render(
    el('section', 'intro', [
      masthead(),
      t.intro && el('p', 'intro-text', t.intro),
      button(t.startButton || 'Begin', 'btn', () => showQuestion(state.menu.quiz.start, 1)),
      button(t.fullMenuLink || 'See the full menu', 'link', () => showMenu()),
    ]),
    'background',
  );
}

function showQuestion(id, step) {
  const t = text();
  const q = state.questions.get(id);
  const progress = state.depth ? `Question ${step} of ${state.depth}` : `Question ${step}`;
  const choose = (answer) => () =>
    answer.drink ? showBrewing(state.drinks.get(answer.drink)) : showQuestion(answer.next, step + 1);

  render(
    el('section', 'question', [
      el('p', 'progress', progress),
      el('h2', null, q.text),
      el('div', 'answers', [
        button(q.a.label, 'btn btn-answer', choose(q.a)),
        button(q.b.label, 'btn btn-answer', choose(q.b)),
      ]),
      step > 1 && button(t.startOver || 'Start over', 'link', showIntro),
    ]),
    'background',
  );
}

// A short pause with a line of text before the reveal, to build a little suspense.
// Skipped entirely if the menu has no text.brewingText.
function showBrewing(drink) {
  const line = text().brewingText;
  if (!line) return showResult(drink);
  const section = el('section', 'brewing', el('p', 'brewing-text', line));
  setRevealColor(section, drink);
  render(section);
  setTimeout(() => showResult(drink), BREWING_MS);
}

// Hand the drink's reveal colour to the theme as the CSS variable --reveal-color,
// so a theme can tint its reveal (the potions theme colours its smoke with it).
function setRevealColor(node, drink) {
  const color = drink.revealColor || drink.color;
  if (color) node.style.setProperty('--reveal-color', color);
}

// A drink's reveal. Options:
//   animate: false  shows it without replaying the reveal (used by "Give up")
//   secret: true    the secret drink: its own lead line and links, and no ball
function showResult(drink, { animate = true, secret = false } = {}) {
  const t = text();
  const effect = EFFECTS.includes(drink.reveal) ? drink.reveal : 'fade';
  const art = drinkArt(drink, { fizz: drink.fizz === true, spread: effect === 'wand' });
  art.append(effectLayer(drink));
  // "colorShift": the drink starts in the first colour, passes through the second,
  // and settles in its own "color".
  if (Array.isArray(drink.colorShift) && drink.colorShift.length === 2) {
    art.classList.add('color-shift');
    art.style.setProperty('--shift-from', drink.colorShift[0]);
    art.style.setProperty('--shift-via', drink.colorShift[1]);
  }

  const actions = secret
    ? [
        button(t.secretBackLink || 'Back to the menu', 'link', () => showMenu(state.lastQuizDrink)),
        button(t.retakeButton || 'Take the quiz again', 'link', showIntro),
      ]
    : [
        button(t.seeAllLink || 'See the full menu', 'link', () => showMenu(drink)),
        button(t.retakeButton || 'Take the quiz again', 'link', showIntro),
      ];
  const lead = secret ? t.secretResultLead || t.resultLead : t.resultLead;

  const section = el('section', `result reveal-${effect}${animate ? '' : ' no-reveal'}`, [
    el('div', 'reveal-wash'),
    el('p', 'result-lead reveal-text', lead || 'Your drink is'),
    art,
    el('div', 'reveal-text', drinkDetails(drink, 'h2')),
    el('div', 'actions reveal-text', actions),
  ]);
  setRevealColor(section, drink);

  if (!secret) {
    state.lastQuizDrink = drink;
    state.restore = () => showResult(drink, { animate: false });
  }
  render(section, secret ? 'hidden' : 'catchable');
}

// The full menu, in the order drinks are listed in menu.json.
// With a picked drink (the guest came from a quiz result), that drink gets its own
// section at the top and the rest follow under a second heading.
// Without one (the guest came straight here), it is one plain list, with a
// shortcut into the quiz at the top for guests who cannot decide.
// Drinks with a "section" (say "Stay hydrated") are not quiz results; they come last,
// each section under its own heading.
function showMenu(picked) {
  const t = text();
  const isQuiz = state.menu.settings.mode === 'quiz';
  const visible = state.menu.drinks.filter((drink) => !drink.secret);
  const main = visible.filter((drink) => !drink.section);
  const sections = [...new Set(visible.map((drink) => drink.section).filter(Boolean))];
  const card = (drink) => el('article', 'drink-card', [cardArt(drink), ...drinkDetails(drink, 'h3')]);
  const startQuiz = () => showQuestion(state.menu.quiz.start, 1);
  const extras = sections.flatMap((section) => [
    el('h2', 'menu-section-heading', section),
    el('div', 'menu-list', visible.filter((drink) => drink.section === section).map(card)),
  ]);

  const body = picked
    ? [
        el('h2', 'menu-section-heading', t.yourDrinkHeading || 'Your pick'),
        el('div', 'menu-list menu-list-picked', [card(picked)]),
        el('h2', 'menu-section-heading', t.otherDrinksHeading || 'Other drinks'),
        el('div', 'menu-list', main.filter((drink) => drink.id !== picked.id).map(card)),
        ...extras,
        button(t.retakeButton || 'Take the quiz again', 'link', showIntro),
      ]
    : [
        isQuiz && button(t.sortMeButton || "Can't decide? Take the quiz", 'btn btn-sort', startQuiz),
        el('div', 'menu-list', main.map(card)),
        ...extras,
      ];

  state.restore = () => showMenu(picked);
  render(el('section', picked ? 'menu menu-after-quiz' : 'menu', [masthead(t.menuHeading), ...body]), 'perched');
}

function showError(title, messages) {
  render(
    el('section', 'error', [
      el('h1', null, title),
      el('ul', null, messages.map((m) => el('li', null, m))),
    ]),
  );
}

// == Pieces ==

function masthead(heading) {
  const t = text();
  return el('header', 'masthead', [
    el('h1', null, heading || state.menu.settings.title || 'Drinks'),
    !heading && t.tagline && el('p', 'tagline', t.tagline),
  ]);
}

function drinkDetails(drink, headingTag) {
  return [
    el(headingTag, 'drink-name', drink.name),
    drink.traits?.length && el('p', 'traits', drink.traits.join(' · ')),
    drink.description && el('p', 'drink-description', drink.description),
    drink.note && el('p', 'drink-note', drink.note),
  ];
}

// The drink picture. A drawn glass in the drink's colour is always underneath;
// the real image fades in on top once it loads. If the image is missing it is
// removed, and if it is slow the glass shows until it arrives.
function drinkArt(drink, { fizz = false, spread = false } = {}) {
  const art = el('div', 'drink-art');
  art.style.setProperty('--drink-color', drink.color || '#a07a4a');
  art.style.setProperty('--effect-color', drink.effectColor || drink.color || '#a07a4a');
  art.innerHTML = glassSvg(drink.glass, { fizz, spread });

  const url = imageUrl(drink);
  if (url) {
    const img = new Image();
    img.className = 'drink-img';
    img.alt = ''; // decorative: the drink name is right below it
    img.decoding = 'async';
    img.onload = () => art.classList.add('has-image');
    img.onerror = () => img.remove();
    img.src = url;
    art.append(img);
  }
  return art;
}

// Particles for the reveal effect. Random positions and timings are set as CSS
// variables; src/reveals.css decides what each effect looks like.
function effectLayer(drink) {
  const layer = el('div', 'effect');
  layer.setAttribute('aria-hidden', 'true');
  if (!EFFECTS.includes(drink.reveal) || drink.reveal === 'fade') return layer;
  if (drink.reveal === 'float') return floatLayer(layer, drink);
  if (drink.reveal === 'hearts') return heartsLayer(layer, drink);
  if (drink.reveal === 'leap') return leapLayer(layer, drink);
  if (drink.reveal === 'wand') return wandLayer(layer, drink);
  if (drink.reveal === 'hoard') {
    // A small thief runs in, steals a pile of coins, climbs the glass to take
    // the one on the ice, and leaps off (see src/hoard.js).
    layer.innerHTML = hoardScene();
    return layer;
  }
  if (drink.reveal === 'dragon') return dragonLayer(layer, drink);
  for (let i = 0; i < PARTICLES; i++) {
    const p = document.createElement('span');
    p.style.setProperty('--x', `${rand(8, 92)}%`);
    p.style.setProperty('--y', `${rand(10, 80)}%`);
    p.style.setProperty('--s', `${rand(4, 12)}px`);
    p.style.setProperty('--d', `${rand(0, 2.5)}s`);
    p.style.setProperty('--drift', `${rand(-30, 30)}px`);
    layer.append(p);
  }
  return layer;
}

// The "float" reveal: the pictures listed in the drink's "floaters" hover in a
// row just above the rim of its glass, each bobbing out of step with the others,
// with a few sparkles in the drink's effectColor twinkling around them.
const FLOAT_SPARKLES = 6;
// Seconds for one rise (or fall) of each floater. Different speeds keep them out
// of step with each other; more floaters than speeds reuse the list.
const BOB_SPEEDS = [1.1, 1.7, 1.4, 1.9, 1.25];
function floatLayer(layer, drink) {
  const floaters = Array.isArray(drink.floaters) ? drink.floaters : [];
  const rim = glassRim(drink.glass);
  layer.style.setProperty('--rim', `${rim}%`);
  floaters.forEach((file, i) => {
    const img = new Image();
    img.className = 'floater';
    img.alt = '';
    img.src = `${menuBase}/images/${file}`;
    img.onerror = () => img.remove();
    const offset = i - (floaters.length - 1) / 2; // -1, 0, 1 for three floaters
    img.style.setProperty('--x', `${50 + offset * 18}%`);
    img.style.setProperty('--lift', `${offset === 0 ? 5 : 0}%`); // the middle one sits a little higher
    img.style.setProperty('--bob', `${BOB_SPEEDS[i % BOB_SPEEDS.length]}s`);
    img.style.setProperty('--phase', `${-rand(0, 2)}s`); // a negative delay starts mid-bob
    img.style.setProperty('--amp', `${rand(10, 16)}px`);
    layer.append(img);
  });
  for (let i = 0; i < FLOAT_SPARKLES; i++) {
    const p = document.createElement('span');
    p.style.setProperty('--x', `${rand(25, 75)}%`);
    p.style.setProperty('--y', `${rand(Math.max(0, rim - 20), rim)}%`);
    p.style.setProperty('--s', `${rand(4, 9)}px`);
    p.style.setProperty('--d', `${rand(0, 2.5)}s`);
    layer.append(p);
  }
  return layer;
}

// The "hearts" reveal: small hearts bubble up out of the top of the glass,
// spreading a little as they rise and fade.
function heartsLayer(layer, drink) {
  layer.style.setProperty('--rim', `${glassRim(drink.glass)}%`);
  for (let i = 0; i < PARTICLES; i++) {
    const p = document.createElement('span');
    p.className = 'heart';
    p.style.setProperty('--x', `${rand(40, 60)}%`);
    p.style.setProperty('--s', `${rand(11, 20)}px`);
    p.style.setProperty('--d', `${rand(0, 3)}s`);
    p.style.setProperty('--drift', `${rand(-70, 70)}px`);
    p.style.setProperty('--tilt', `${rand(-25, 25)}deg`);
    layer.append(p);
  }
  return layer;
}

// The "leap" reveal: droplets in the drink's colour leap out of the liquid in
// small arcs and, where each lands back in, an outlined four-leaf clover in the
// effectColor grows from the splash and sinks into the drink. A droplet and its clover share
// one loop, so the clover always appears the moment that droplet lands.
const LEAP_DROPS = 3;
function leapLayer(layer, drink) {
  layer.style.setProperty('--surface', `${glassSurface(drink.glass)}%`);
  for (let i = 0; i < LEAP_DROPS; i++) {
    const x = rand(40, 60);
    const dx = rand(28, 45) * (Math.random() < 0.5 ? -1 : 1);
    const timing = {
      '--x': `${x}%`,
      '--dx': `${dx}px`,
      '--d': `${rand(0, 3)}s`,
      // The droplet flies in the first 35% of the loop (about 1.2 to 1.6 s) and
      // the clover takes the slower rest.
      '--cycle': `${rand(3.4, 4.6)}s`,
    };
    const drop = document.createElement('span');
    drop.className = 'drop';
    for (const [k, v] of Object.entries(timing)) drop.style.setProperty(k, v);
    drop.style.setProperty('--h', `${rand(50, 80)}px`);
    layer.append(drop);

    const clover = document.createElement('span');
    clover.className = 'clover';
    for (const [k, v] of Object.entries(timing)) clover.style.setProperty(k, v);
    clover.style.setProperty('--cx', `${rand(-8, 8)}px`);
    clover.style.setProperty('--spin', `${rand(-50, 50)}deg`);
    layer.append(clover);
  }
  return layer;
}

// The "wand" reveal: the drink starts dark. A wooden wand dips into the middle of
// it and the orb at its tip pulses three times. With each pulse the orb grows and
// its light spreads further through the drink, until the whole drink is its own
// colour. The wand leaves and specks of light drift up.
// The story plays once (the light should not keep flooding the screen); only the
// glow and the specks loop. The wand is drawn lying flat with its tip at the left
// edge, so the CSS can swing it around its tip.
const WAND_MOTES = 9;
const WAND_SVG =
  '<svg viewBox="0 0 100 10"><path class="wand-wood" d="M1 4.2 L64 2.8 Q66 1.4 68 2.8 L96 1.8 Q99 5 96 8.2 L68 7.2 Q66 8.6 64 7.2 L1 5.8 Z"/>' +
  '<path class="wand-grain" d="M74 2.8 V7.2 M79 2.6 V7.4 M84 2.4 V7.6 M12 5 H40"/></svg>';
function wandLayer(layer, drink) {
  layer.style.setProperty('--surface', `${glassSurface(drink.glass)}%`);
  layer.style.setProperty('--middle', `${glassMiddle(drink.glass)}%`);
  const wand = el('div', 'wand');
  wand.innerHTML = WAND_SVG;
  layer.append(el('div', 'wand-glow'), wand, el('div', 'orb'));
  for (let i = 0; i < WAND_MOTES; i++) {
    const mote = el('span', 'mote');
    mote.style.setProperty('--x', `${rand(32, 68)}%`);
    mote.style.setProperty('--s', `${rand(4, 8)}px`);
    mote.style.setProperty('--d', `${rand(0, 3.5)}s`);
    mote.style.setProperty('--drift', `${rand(-26, 26)}px`);
    layer.append(mote);
  }
  return layer;
}

// The "dragon" reveal: a wide wall of flames roars up across the drink, and a
// dragon made of fire rises up out of it head first, then body, then tail. It
// glows and flickers for a moment, then bursts into embers that drift away.
// Every piece shares one loop (see reveals.css). The fire runs from gold at the
// top to the drink's effectColor at the bottom.
const DRAGON_PATH =
  'M80 120 Q70 100 74 80 L70 74 Q50 68 40 58 L36 66 Q30 52 22 50 L22 58 Q14 42 10 22 ' +
  'Q40 30 70 58 Q72 46 76 38 Q78 26 88 18 L86 8 L94 15 L108 18 L111 25 L96 27 Q88 31 86 40 ' +
  'Q88 48 90 58 Q120 32 150 24 Q142 42 140 58 L134 52 Q128 62 120 64 L118 58 Q104 70 88 74 ' +
  'Q92 96 84 110 Z';
const DRAGON_FLAMES = 5;
const DRAGON_EMBERS = 14;
let dragonCount = 0;
function dragonLayer(layer, drink) {
  layer.style.setProperty('--surface', `${glassSurface(drink.glass)}%`);
  const id = `dragon-fire-${++dragonCount}`;
  // The stage hides whatever part of the dragon is still below the fire line,
  // so the dragon appears to climb out of the flames.
  const stage = el('div', 'dragon-stage');
  const dragon = el('div', 'dragon');
  dragon.innerHTML =
    `<svg viewBox="0 0 160 124"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">` +
    '<stop offset="0%" class="fire-top"/><stop offset="100%" class="fire-bottom"/></linearGradient></defs>' +
    `<path fill="url(#${id})" d="${DRAGON_PATH}"/></svg>`;
  stage.append(dragon);
  layer.append(stage);
  // A wall of flames across the middle of the drink, tallest in the centre, in
  // front of the dragon.
  const middle = (DRAGON_FLAMES - 1) / 2;
  for (let i = 0; i < DRAGON_FLAMES; i++) {
    const flame = el('span', 'flame');
    flame.style.setProperty('--x', `${(40 + (i * 20) / (DRAGON_FLAMES - 1) + Number(rand(-1.5, 1.5))).toFixed(1)}%`);
    flame.style.setProperty('--s', `${(30 - Math.abs(i - middle) * 3.5 + Number(rand(-2, 2))).toFixed(1)}px`);
    flame.style.setProperty('--flick', `${rand(0.18, 0.32)}s`);
    layer.append(flame);
  }
  for (let i = 0; i < DRAGON_EMBERS; i++) {
    const ember = el('span', 'dragon-ember');
    ember.style.setProperty('--x', `${rand(28, 72)}%`);
    ember.style.setProperty('--up', `${rand(25, 95)}px`); // where in the dragon it starts
    ember.style.setProperty('--rise', `${rand(40, 80)}px`);
    ember.style.setProperty('--drift', `${rand(-25, 25)}px`);
    ember.style.setProperty('--s', `${rand(3, 6)}px`);
    layer.append(ember);
  }
  return layer;
}

// == Menu card stills ==
// A menu card shows one frozen, hand-placed moment of its drink's reveal, built
// from the same shapes as the animation. Positions are in % of the square art
// box, which matches the glass drawing's 100 x 100 units, so "rim" and "surface"
// line up with the glass. Effects without a still here show just the glass.

function cardArt(drink) {
  const name = drink.still || drink.reveal;
  const still = STILLS[name];
  const art = drinkArt(drink, { fizz: drink.fizz === true ? 'still' : false });
  if (!still) return art;
  const layer = el('div', `still still-${name}`);
  layer.setAttribute('aria-hidden', 'true');
  for (const piece of still(drink)) layer.append(piece);
  art.classList.add('has-still');
  art.append(layer);
  return art;
}

// One positioned piece: x, y (its centre) and size, in % of the art box.
function stillPiece(className, x, y, size, turn = 0) {
  const p = el('span', className);
  p.style.setProperty('--x', `${x}%`);
  p.style.setProperty('--y', `${y}%`);
  p.style.setProperty('--size', `${size}%`);
  p.style.setProperty('--turn', `${turn}deg`);
  return p;
}

const STILLS = {
  // The floaters in their arc just above the rim, with two sparkles.
  float(drink) {
    const rim = glassRim(drink.glass);
    const floaters = Array.isArray(drink.floaters) ? drink.floaters : [];
    const pieces = floaters.map((file, i) => {
      const offset = i - (floaters.length - 1) / 2;
      const p = stillPiece('still-floater', 50 + offset * 18, rim - 9 - (offset === 0 ? 4 : 0), 14);
      const img = new Image();
      img.alt = '';
      img.src = `${menuBase}/images/${file}`;
      img.onerror = () => img.remove();
      p.append(img);
      return p;
    });
    return [...pieces, stillPiece('still-sparkle', 24, rim - 13, 6), stillPiece('still-sparkle', 77, rim - 8, 5)];
  },
  // Hearts fanning up out of the glass.
  hearts(drink) {
    const rim = glassRim(drink.glass);
    return [
      [50, rim - 4, 9, -8], [42, rim - 11, 8, 12], [58, rim - 14, 9, -15],
      [46, rim - 21, 7, 8], [55, rim - 26, 7.5, -10],
    ].map(([x, y, size, turn]) => stillPiece('still-heart', x, y, size, turn));
  },
  // Three droplets at different points of their leaps (all clear of the rim),
  // each with a clover settling in the drink below it.
  leap(drink) {
    const surface = glassSurface(drink.glass);
    return [
      stillPiece('still-drop', 34, surface - 13, 5),
      stillPiece('still-drop', 58, surface - 21, 5.5),
      stillPiece('still-drop', 71, surface - 16, 4.5),
      stillPiece('still-clover', 35, surface + 7, 10, -15),
      stillPiece('still-clover', 52, surface + 13, 11, 20),
      stillPiece('still-clover', 66, surface + 6, 9, 40),
    ];
  },
  // Cucumber, mint and basil floating in still water (see src/herbs.js).
  herbs() {
    const scene = el('div', 'still-scene');
    scene.innerHTML = herbsStill();
    return [scene];
  },
  // The thief peeking round the glass at the pile of coins.
  hoard() {
    const scene = el('div', 'still-scene');
    scene.innerHTML = hoardStill();
    return [scene];
  },
  // The lit wand in the glowing drink, with a few specks of light.
  wand(drink) {
    const surface = glassSurface(drink.glass);
    const middle = glassMiddle(drink.glass);
    const wand = stillPiece('still-wand', 50, middle, 66);
    wand.innerHTML = WAND_SVG;
    return [
      stillPiece('still-glow', 50, middle, 88), wand, stillPiece('still-orb', 50, middle, 11),
      stillPiece('still-mote', 36, surface - 17, 3), stillPiece('still-mote', 43, surface - 26, 2.2),
      stillPiece('still-mote', 30, surface - 28, 2.4),
    ];
  },
};

// == Helpers ==

function text() {
  return state.menu?.text || {};
}

// Swap the whole view, move focus to its heading (for screen readers) and scroll to top.
// secretBallStage says what the secret ball does on this screen (see secretStage).
function render(view, secretBallStage = 'hidden') {
  app.replaceChildren(view);
  secretStage(secretBallStage);
  const heading = app.querySelector('h1, h2');
  if (heading) {
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  }
  window.scrollTo(0, 0);
}

// Small element builder. Children may be strings, nodes, or false/undefined (skipped).
function el(tag, className, children) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  const list = Array.isArray(children) ? children : [children];
  for (const child of list) {
    if (child === null || child === undefined || child === false || child === 0 || child === '') continue;
    node.append(child);
  }
  return node;
}

function button(label, className, onClick) {
  const node = el('button', className, label);
  node.type = 'button';
  node.addEventListener('click', onClick);
  return node;
}

function rand(min, max) {
  return (Math.random() * (max - min) + min).toFixed(2);
}
