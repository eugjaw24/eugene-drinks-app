// The secret: a small winged ball that flutters around the page.
// Loaded by src/app.js only when the secret is on. Stages, set by the engine
// for each screen:
//   hidden      not shown (intro of a reveal, error, the secret screen itself)
//   background  small and faded near the edges; touches pass straight through
//   catchable   bigger, slower, nearer the middle, pulsing; tap it to catch it
//   perched     catchable, but after flying for ROAM_MS it settles at the top of the
//               screen and hovers there, so it stops covering text (full menu)
// Catching it opens the secret screen: a big ball and the hint text. Pinching it
// apart (or holding it for 2 seconds) opens it, it fades away, and the engine
// shows the secret drink.

const SIZES = { background: 34, catchable: 60 };            // ball width in px
const SPEEDS = { background: 70, dart: 420, catchable: 40 }; // px per second
const ROAM_MS = 2500;      // how long a perched ball flies around before settling
const PERCH_TOP = 14;      // distance of the perch from the top of the screen, px
const DART_CHANCE = 0.15;  // chance that a background move darts across the screen
const HOLD_MS = 2000;      // long press length
const OPEN_MS = 650;       // fade-out before the secret drink appears

// Default image files, in <menu folder>/images/. settings.secret.images can rename them.
const DEFAULT_IMAGES = { ball: 'ball.webp', wingLeft: 'wing-left.webp', wingRight: 'wing-right.webp' };

export function createSecret(api) {
  loadStyles();
  const images = { ...DEFAULT_IMAGES, ...(api.settings.images || {}) };
  const imageUrl = (file) => (file ? `${api.base}/images/${file}` : null);
  Object.values(images).forEach((file) => { if (file) new Image().src = imageUrl(file); });

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const layer = api.el('div', 'secret-layer');
  layer.setAttribute('aria-hidden', 'true');
  const mover = api.el('div', 'ball-mover', buildBall(images, imageUrl));
  mover.addEventListener('click', () => { if (stage === 'catchable' || stage === 'perched') showScreen(); });
  layer.append(mover);
  document.body.append(layer);

  let stage = 'hidden';
  let frame = null;
  let last = 0;
  let pauseUntil = 0;
  let target = null;
  let speed = SPEEDS.background;
  let pos = { x: 16, y: window.innerHeight * 0.3 };
  let stageStart = 0;
  let headingToPerch = false;
  let settled = false;

  function setStage(next) {
    stage = next;
    layer.dataset.stage = next;
    // Lets secret.css reserve a strip at the top of the page for the perched ball.
    document.documentElement.dataset.secretStage = next;
    target = null; // pick a fresh destination suited to the new stage
    stageStart = performance.now();
    headingToPerch = false;
    settled = false;
    if (next === 'hidden') {
      cancelAnimationFrame(frame);
      frame = null;
    } else if (reduceMotion) {
      parkStill();
    } else if (!frame) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }

  // Movement: glide to a target point, pause briefly, pick the next one.
  function tick(now) {
    try {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      // A perched ball that has flown long enough drops what it was doing and heads up.
      if (stage === 'perched' && !headingToPerch && now - stageStart >= ROAM_MS) {
        headingToPerch = true;
        target = perchPoint();
        speed = SPEEDS.catchable * 6;
        pauseUntil = 0;
      }
      if (now >= pauseUntil && !settled) {
        if (!target) pickTarget();
        const dx = target.x - pos.x;
        const dy = target.y - pos.y;
        const dist = Math.hypot(dx, dy);
        const step = speed * dt;
        if (dist <= step) {
          pos = { ...target };
          target = null;
          if (headingToPerch) settled = true; // hover here (it still bobs) until the screen changes
          pauseUntil = now + (stage === 'catchable' ? rand(300, 1200) : rand(200, 900));
        } else {
          pos.x += (dx / dist) * step;
          pos.y += (dy / dist) * step;
        }
      }
      const bob = Math.sin(now / 180) * 4;
      mover.style.transform = `translate(${pos.x}px, ${pos.y + bob}px)`;
      frame = requestAnimationFrame(tick);
    } catch (err) {
      api.onError(err);
    }
  }

  function pickTarget() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const size = stage === 'background' ? SIZES.background : SIZES.catchable;
    if (stage === 'catchable' || stage === 'perched') {
      speed = SPEEDS.catchable;
      target = { x: rand(w * 0.15, w * 0.85 - size), y: rand(h * 0.2, h * 0.75) };
      return;
    }
    // Background: stay in a narrow band along the left or right edge, away from
    // the answer buttons, and now and then dart across to the other side.
    const onLeft = pos.x < w / 2;
    const dart = Math.random() < DART_CHANCE;
    const goLeft = dart ? !onLeft : onLeft;
    speed = dart ? SPEEDS.dart : SPEEDS.background;
    const band = Math.max(8, w * 0.1);
    target = {
      x: goLeft ? rand(4, band) : rand(w - size - band, w - size - 4),
      y: rand(h * 0.08, h * 0.85),
    };
  }

  // Centred at the top, in the strip secret.css keeps clear above the heading.
  function perchPoint() {
    return { x: (window.innerWidth - SIZES.catchable) / 2, y: PERCH_TOP };
  }

  // With "Reduce Motion" turned on, the ball sits still instead of flying around.
  function parkStill() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (stage === 'perched') pos = perchPoint();
    else pos = stage === 'catchable' ? { x: w - SIZES.catchable - 24, y: h * 0.7 } : { x: 8, y: h * 0.2 };
    mover.style.transform = `translate(${pos.x}px, ${pos.y}px)`;
  }

  // The secret screen: a big ball, the hint, and a way back out.
  function showScreen() {
    const t = api.text();
    const ball = buildBall(images, imageUrl);
    ball.classList.add('secret-ball');
    const ring = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    ring.setAttribute('class', 'secret-ring');
    ring.setAttribute('viewBox', '0 0 100 100');
    ring.innerHTML = '<circle cx="50" cy="50" r="48" pathLength="100"/>';
    const zone = api.el('div', 'secret-zone', [ring, ball]);
    const screen = api.el('section', 'secret-screen', [
      zone,
      api.el('h2', 'secret-hint', t.hint || 'Open me'),
      api.button(t.giveUpLink || 'Give up', 'link secret-give-up', () => api.onGiveUp()),
    ]);
    api.render(screen, 'hidden');
    attachGestures(zone, ball, () => {
      screen.classList.add('is-opening');
      setTimeout(api.onOpen, OPEN_MS);
    });
  }

  function destroy() {
    cancelAnimationFrame(frame);
    layer.remove();
    delete document.documentElement.dataset.secretStage;
  }

  return { setStage, destroy };
}

// Pinch apart (two fingers spreading on the ball) or hold for HOLD_MS to open.
// touch-action: none on the zone (see secret.css) stops the page zooming or
// scrolling for touches that start on the ball; the rest of the page still zooms.
function attachGestures(zone, ball, open) {
  let startDistance = 0;
  let holdTimer = null;
  let opened = false;

  const threshold = () => Math.max(60, zone.clientWidth * 0.3);
  const distance = (touches) =>
    Math.hypot(touches[0].clientX - touches[1].clientX, touches[0].clientY - touches[1].clientY);

  const finish = () => {
    if (opened) return;
    opened = true;
    cancelHold();
    open();
  };

  // Pinch
  zone.addEventListener('touchstart', (e) => {
    if (e.touches.length >= 2) {
      cancelHold();
      startDistance = distance(e.touches);
    }
  }, { passive: true });
  zone.addEventListener('touchmove', (e) => {
    if (e.touches.length < 2 || !startDistance) return;
    e.preventDefault();
    const spread = distance(e.touches) - startDistance;
    ball.style.setProperty('--stretch', 1 + Math.max(0, spread) / (threshold() * 2.5));
    if (spread > threshold()) finish();
  }, { passive: false });
  zone.addEventListener('touchend', (e) => {
    if (e.touches.length < 2) {
      startDistance = 0;
      if (!opened) ball.style.setProperty('--stretch', 1);
    }
  });
  // Safari on iPhone has its own pinch events; stop them zooming the page from the ball.
  ['gesturestart', 'gesturechange'].forEach((name) => zone.addEventListener(name, (e) => e.preventDefault()));

  // Long press (also works with a mouse, for testing on a computer)
  zone.addEventListener('pointerdown', (e) => {
    if (opened) return;
    if (!e.isPrimary) return cancelHold(); // a second finger means pinch, not hold
    cancelHold();
    zone.classList.add('is-holding');
    holdTimer = setTimeout(finish, HOLD_MS);
  });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach((name) => zone.addEventListener(name, cancelHold));
  zone.addEventListener('contextmenu', (e) => e.preventDefault());

  function cancelHold() {
    clearTimeout(holdTimer);
    holdTimer = null;
    zone.classList.remove('is-holding');
  }
}

// The ball is built from separate pieces (body, left wing, right wing) so the
// wings can flutter. Each piece is a drawn placeholder with the real image laid
// on top once it loads; a missing image leaves the placeholder showing.
let gradientCount = 0;
function buildBall(images, imageUrl) {
  const ball = document.createElement('div');
  ball.className = 'ball';
  ball.append(
    piece('ball-wing ball-wing-left', wingSvg(false), imageUrl(images.wingLeft)),
    piece('ball-body', bodySvg(), imageUrl(images.ball)),
    piece('ball-wing ball-wing-right', wingSvg(true), imageUrl(images.wingRight)),
  );
  return ball;
}

function piece(className, svg, url) {
  const node = document.createElement('span');
  node.className = `ball-piece ${className}`;
  node.innerHTML = svg;
  if (url) {
    const img = new Image();
    img.alt = '';
    img.onload = () => node.classList.add('has-image');
    img.onerror = () => img.remove();
    img.src = url;
    node.append(img);
  }
  return node;
}

function bodySvg() {
  const id = `ball-gold-${++gradientCount}`;
  return `<svg viewBox="0 0 100 100" aria-hidden="true">
    <defs><radialGradient id="${id}" cx="35%" cy="30%" r="75%">
      <stop offset="0" stop-color="#fff3b0"/><stop offset="0.45" stop-color="#e8b923"/><stop offset="1" stop-color="#8a6512"/>
    </radialGradient></defs>
    <circle cx="50" cy="50" r="46" fill="url(#${id})" stroke="#6b4e0e" stroke-width="2"/>
    <path d="M6 52 Q50 64 94 52" fill="none" stroke="#7a5a12" stroke-width="2"/>
    <path d="M30 12 Q22 50 30 88 M70 12 Q78 50 70 88" fill="none" stroke="#a37a1a" stroke-width="1.2" opacity="0.7"/>
    <ellipse cx="36" cy="30" rx="12" ry="7" fill="#fffbe0" opacity="0.7"/>
  </svg>`;
}

// A simple feathered wing pointing left; the right wing is the same shape mirrored.
function wingSvg(mirror) {
  const flip = mirror ? ' transform="translate(120 0) scale(-1 1)"' : '';
  return `<svg viewBox="0 0 120 80" aria-hidden="true"><g${flip}>
    <path d="M118 40 C90 8 40 2 4 14 C22 20 30 24 34 28 C18 30 10 36 6 44 C26 42 38 44 44 46 C32 52 26 58 24 66 C50 58 80 56 118 48 Z"
      fill="#f6f1e4" stroke="#b39c6a" stroke-width="2" stroke-linejoin="round"/>
    <path d="M110 42 C80 30 50 24 20 20 M110 44 C84 42 60 44 30 46" fill="none" stroke="#cdbb8f" stroke-width="1.5"/>
  </g></svg>`;
}

function loadStyles() {
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = new URL('./secret.css', import.meta.url).href;
  document.head.append(link);
}

function rand(min, max) {
  return Math.random() * (max - min) + min;
}
