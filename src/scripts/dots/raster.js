/** Cells along each side of the grid the crow and symbols are drawn on. */
export const GRID = 88;

const canvas = document.createElement('canvas');
const ctx = canvas.getContext('2d', { willReadFrequently: true });

/** Draws in a [-1, 1] box and returns lit cells as {x, y, level}, in grid units. */
export function rasterize(draw, grid = GRID) {
  if (canvas.width !== grid) canvas.width = canvas.height = grid;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, grid, grid);
  ctx.setTransform(grid / 2, 0, 0, grid / 2, grid / 2, grid / 2);
  ctx.save();
  ctx.lineCap = ctx.lineJoin = 'round';
  draw(ctx);
  ctx.restore();

  const { data } = ctx.getImageData(0, 0, grid, grid);
  const cells = [];
  for (let i = 0; i < grid * grid; i++) {
    if (data[i * 4 + 3] < 128) continue;
    const level = data[i * 4] / 255;
    if (level > 0.05) cells.push({ x: i % grid, y: Math.floor(i / grid), level });
  }
  return cells;
}

export const ink = (level) => {
  const v = Math.round(level * 255);
  return `rgb(${v} ${v} ${v})`;
};
