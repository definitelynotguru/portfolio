export const isNight = () => document.documentElement.dataset.theme === 'dark';

export function readPalette() {
  const style = getComputedStyle(document.documentElement);
  return { dot: style.getPropertyValue('--dot').trim(), ground: style.getPropertyValue('--ground').trim() };
}

/** Matches the canvas buffer to its CSS size, so one unit is one CSS pixel. */
export function fitCanvas(canvas) {
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(devicePixelRatio, 2);
  canvas.width = Math.round(canvas.clientWidth * dpr);
  canvas.height = Math.round(canvas.clientHeight * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return ctx;
}

export function paintDots(ctx, cells, { x, y, cell }, palette) {
  if (!isNight()) {
    // White dots vanish against a passing cloud without some sky behind them.
    ctx.globalAlpha = 0.72;
    ctx.fillStyle = palette.ground;
    for (const c of cells) ctx.fillRect(x + c.x * cell, y + c.y * cell, cell, cell);
    ctx.globalAlpha = 1;
  }
  ctx.fillStyle = palette.dot;
  for (const c of cells) {
    const size = cell * (0.28 + 0.52 * c.level);
    const inset = (cell - size) / 2;
    ctx.fillRect(x + c.x * cell + inset, y + c.y * cell + inset, size, size);
  }
}
