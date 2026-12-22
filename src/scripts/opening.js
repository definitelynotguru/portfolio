import { createClouds } from './clouds.js';
import { STILL_MS, drawCrow } from './dots/crow.js';
import { createFlock } from './dots/flock.js';
import { fitCanvas, isNight, paintDots, readPalette } from './dots/paint.js';
import { GRID } from './dots/raster.js';
import { symbols } from './dots/symbols.js';

const $ = (id) => document.getElementById(id);
const opening = $('opening');
const stageEl = $('stage');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const stacked = matchMedia('(max-width: 860px)');

// ---------- Figures

/** Fits a symbol into the part of the grid the crow's body holds. */
const aloft = (draw) => (ctx) => {
  ctx.translate(-0.08, -0.2);
  ctx.scale(0.66, 0.66);
  draw(ctx);
};

const CROW = { draw: drawCrow, caption: 'Corvus splendens, Mumbai' };
const rows = [...document.querySelectorAll('.row')];
const figures = new Map(
  rows.map((row) => [row, { draw: aloft(symbols[row.dataset.figure]), caption: row.dataset.caption }]),
);

// ---------- Geometry, in pixels from the stage's top left corner

/** Grid cells the crow covers across a whole wingbeat, and where its lowest wingtip hangs. */
const REACH = { left: 15, right: 69, rows: 84, wingtip: 20 };
const CAPTION_WIDTH = 42;
const MARGIN = 14;

const clouds = $('clouds');
const glow = $('glow');
const glowCtx = glow.getContext('2d');
const drawClouds = createClouds(clouds);
const CLOUD_PIXEL = 4;
glow.width = glow.height = GRID;

let ctx;
let stage;
let palette;

function placeCrow(origin, width, height) {
  if (stacked.matches) {
    const cell = Math.floor(Math.min(width, height * 1.06) / GRID);
    return { cell, x: (width - cell * GRID) / 2, y: height * 0.6 - (cell * GRID) / 2 };
  }
  const right = $('file').getBoundingClientRect().left - origin.left;
  const name = $('name').querySelector('.dot-text').lastElementChild.getBoundingClientRect();
  const fit = (floor) => Math.floor((floor - origin.top - MARGIN) / REACH.rows);

  // Beside the name the sky reaches down to the tagline, but the wingtip has to clear the last letter.
  const room = right - CAPTION_WIDTH - (name.right - origin.left);
  const beside = Math.min(
    fit($('says').getBoundingClientRect().top),
    Math.floor(room / (REACH.right - REACH.wingtip)),
  );
  const above = fit(name.top);
  return beside >= above
    ? { cell: beside, x: right - CAPTION_WIDTH - REACH.right * beside, y: MARGIN }
    : { cell: above, x: (right - (REACH.left + REACH.right) * above) / 2, y: MARGIN };
}

function measure() {
  const origin = stageEl.getBoundingClientRect();
  const { width, height } = origin;
  const { cell, x, y } = placeCrow(origin, width, height);
  const skyWidth = stacked.matches ? width : $('file').getBoundingClientRect().left - origin.left;
  const skyHeight = stacked.matches ? height : $('name').getBoundingClientRect().top - origin.top;
  stage = {
    width,
    height,
    cell: Math.max(1, cell),
    x: Math.round(x),
    y: Math.round(y),
    sky: { width: skyWidth, height: skyHeight },
    // Where clouds thin out so text over them stays readable, as fractions from the bottom left.
    clear: stacked.matches ? { right: 1.3, bottom: -0.2 } : { right: skyWidth / width, bottom: 1 - skyHeight / height },
  };
  ctx = fitCanvas($('dots'));
  clouds.width = Math.ceil(width / CLOUD_PIXEL);
  clouds.height = Math.ceil(height / CLOUD_PIXEL);
  glow.style.width = glow.style.height = `${cell * GRID}px`;
  glow.style.transform = `translate(${stage.x}px, ${stage.y}px)`;
}

// ---------- Guide lines: they frame the crow, or the row being read

const guides = $('guides');
const caption = $('caption');
let activeRow = null;
let lines = null;
let frame = null;

function figureBounds(cells) {
  let [l, r, t, b] = [Infinity, -Infinity, Infinity, -Infinity];
  for (const c of cells) {
    l = Math.min(l, c.x);
    r = Math.max(r, c.x);
    t = Math.min(t, c.y);
    b = Math.max(b, c.y);
  }
  const { x, y, cell } = stage;
  return [x + (l - 1) * cell, x + (r + 2) * cell, y + (t - 1) * cell, y + (b + 2) * cell];
}

/** Moves a [left, right, top, bottom] box from one element's coordinates to another's. */
const shift = (box, from, to) => box.map((v, i) => v + (i < 2 ? from.left - to.left : from.top - to.top));

function rowBounds(row) {
  const r = row.getBoundingClientRect();
  return shift([r.left - 12, r.right + 11, r.top, r.bottom], { left: 0, top: 0 }, guides.getBoundingClientRect());
}

const approach = (from, to, dt, tau) => from.map((v, i) => v + (to[i] - v) * (1 - Math.exp(-dt / tau)));

function placeGuides(dt) {
  const bounds = figureBounds(flock.shape);
  frame = frame && dt !== Infinity ? approach(frame, bounds, dt, 50) : bounds;
  const target = activeRow
    ? rowBounds(activeRow)
    : shift(frame, stageEl.getBoundingClientRect(), guides.getBoundingClientRect());
  lines = lines && dt !== Infinity ? approach(lines, target, dt, activeRow ? 55 : 40) : target;
  lines.forEach((v, i) => {
    guides.children[i].style.transform = i < 2 ? `translateX(${Math.round(v)}px)` : `translateY(${Math.round(v)}px)`;
  });
  caption.style.transform = `translate(${frame[1] + 10}px, ${frame[3]}px) translateY(-100%) rotate(180deg)`;
}

// ---------- Drawing

const specks = Array.from({ length: 34 }, (_, i) => ({
  x: Math.random(),
  y: Math.random(),
  speed: 6 + Math.random() * 22,
  size: i % 3 ? 2 : 3,
  color: { 0: '#ff6a55', 4: '#5fe39a' }[i % 9],
}));

const flock = createFlock(CROW.draw);

function paint(now) {
  const cells = flock.at(now);
  const { width, height, sky, clear } = stage;
  ctx.clearRect(0, 0, width, height);
  for (const s of specks) {
    ctx.fillStyle = s.color ?? palette.dot;
    ctx.fillRect(((s.x * sky.width + (now / 1000) * s.speed) % sky.width) - s.size, s.y * sky.height, s.size, s.size);
  }
  paintDots(ctx, cells, stage, palette);
  if (isNight()) {
    glowCtx.clearRect(0, 0, GRID, GRID);
    glowCtx.fillStyle = 'rgb(98 88 255 / 0.62)';
    for (const c of cells) glowCtx.fillRect(c.x, c.y, 1, 1);
  } else {
    drawClouds?.(now / 1000 + 40, clear);
  }
}

let request = 0;
let last = null;

function tick(now) {
  paint(now);
  placeGuides(last === null ? 16 : now - last);
  last = now;
  request = requestAnimationFrame(tick);
}

function still() {
  paint(STILL_MS);
  placeGuides(Infinity);
}

let visible = true;

function run() {
  cancelAnimationFrame(request);
  last = null;
  if (reducedMotion.matches) {
    flock.settle((activeRow ? figures.get(activeRow) : CROW).draw);
    still();
  } else if (visible) {
    request = requestAnimationFrame(tick);
  }
}

// ---------- Reading a row

function read(row, { instant = false } = {}) {
  if (row === activeRow) return;
  activeRow?.classList.remove('is-active');
  activeRow = row;
  row?.classList.add('is-active');
  opening.toggleAttribute('data-reading', row !== null);
  const figure = row ? figures.get(row) : CROW;
  if (row) $('reading').textContent = row.querySelector('.summary').textContent;
  caption.textContent = figure.caption;
  if (reducedMotion.matches) {
    flock.settle(figure.draw);
    still();
    return;
  }
  flock.fly(figure.draw, performance.now());
  if (instant && row) lines = rowBounds(row);
}

const list = $('projects');
let hovered = null;

/** On phones the row passing just below the pinned crow is the one being read. */
function rowBelowCrow() {
  const { bottom } = stageEl.getBoundingClientRect();
  const line = bottom + (innerHeight - bottom) * 0.35;
  return rows.find((row) => {
    const box = row.getBoundingClientRect();
    return box.top <= line && line < box.bottom;
  });
}

function choose(options) {
  const focused = list.querySelector('.row:focus-visible');
  const passing = stacked.matches ? rowBelowCrow() : null;
  read(hovered ?? focused ?? passing ?? null, options);
}

list.addEventListener('pointerover', (e) => {
  if (e.pointerType !== 'mouse') return;
  hovered = e.target.closest('.row');
  choose();
});
list.addEventListener('pointerleave', () => {
  hovered = null;
  choose();
});
list.addEventListener('focusin', () => choose({ instant: true }));
list.addEventListener('focusout', (e) => {
  if (!list.contains(e.relatedTarget)) choose();
});
addEventListener(
  'scroll',
  () => {
    if (!stacked.matches) return;
    choose();
    if (reducedMotion.matches) placeGuides(Infinity);
  },
  { passive: true },
);
stacked.addEventListener('change', () => choose());

// ---------- Start

palette = readPalette();
measure();
caption.textContent = CROW.caption;

const { width, height, cell, x, y } = stage;
flock.scatter(
  Array.from({ length: 420 }, () => ({
    x: (Math.random() * width - x) / cell,
    y: (Math.random() * height - y) / cell,
    level: 0.15,
  })),
);
lines = [0, width, 0, height];
flock.fly(CROW.draw, performance.now(), 1100);

const remeasure = new ResizeObserver(() => {
  measure();
  if (reducedMotion.matches) still();
});
remeasure.observe(stageEl);
remeasure.observe($('says'));
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  run();
}).observe(stageEl);
reducedMotion.addEventListener('change', run);
document.addEventListener('themechange', () => {
  palette = readPalette();
  if (reducedMotion.matches) still();
});
run();
