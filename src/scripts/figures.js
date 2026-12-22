import { STILL_MS, drawCrow } from './dots/crow.js';
import { createFlock } from './dots/flock.js';
import { fitCanvas, paintDots, readPalette } from './dots/paint.js';
import { GRID } from './dots/raster.js';
import { symbols } from './dots/symbols.js';

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

/** Full-size figures gather once from loose dots. Small ones are just there. The crow keeps flying. */
function mount(canvas) {
  const isCrow = canvas.dataset.figure === 'crow';
  const grid = Number(canvas.dataset.grid ?? GRID);
  const figure = isCrow ? drawCrow : symbols[canvas.dataset.figure];
  const flock = createFlock(figure, grid);
  const gathers = grid === GRID;
  let request = 0;
  let visible = false;
  let ctx;

  function paint(now) {
    ctx.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
    paintDots(ctx, flock.at(now), { x: 0, y: 0, cell: canvas.clientWidth / grid }, readPalette());
  }

  function run() {
    cancelAnimationFrame(request);
    if (reducedMotion.matches) {
      flock.settle(figure);
      paint(STILL_MS);
      return;
    }
    if (!visible) return;
    const tick = (now) => {
      paint(now);
      if (isCrow || flock.flying) request = requestAnimationFrame(tick);
    };
    request = requestAnimationFrame(tick);
  }

  if (gathers && !reducedMotion.matches) {
    flock.scatter(Array.from({ length: 300 }, () => ({ x: Math.random() * grid, y: Math.random() * grid, level: 0.2 })));
    flock.fly(figure, performance.now(), 900);
  }
  new ResizeObserver(() => {
    ctx = fitCanvas(canvas);
    run();
  }).observe(canvas);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    run();
  }).observe(canvas);
  reducedMotion.addEventListener('change', run);
  document.addEventListener('themechange', run);
}

document.querySelectorAll('canvas[data-figure]').forEach(mount);
