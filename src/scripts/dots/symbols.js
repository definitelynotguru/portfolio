import { ink } from './raster.js';

const TAU = Math.PI * 2;

function fill(ctx, level, points) {
  ctx.fillStyle = ink(level);
  ctx.beginPath();
  points.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](x, y));
  ctx.closePath();
  ctx.fill();
}

function disc(ctx, level, x, y, r) {
  ctx.fillStyle = ink(level);
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}

function box(ctx, level, x, y, w, h, r = 0) {
  ctx.fillStyle = ink(level);
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

function stroke(ctx, level, width, trace) {
  ctx.strokeStyle = ink(level);
  ctx.lineWidth = width;
  ctx.beginPath();
  trace(ctx);
  ctx.stroke();
}

function spear(ctx) {
  ctx.rotate(-Math.PI / 4);
  box(ctx, 0.7, -0.032, -0.42, 0.064, 1.42);
  fill(ctx, 1, [[0, -1.08], [0.15, -0.68], [0.11, -0.5], [0.045, -0.4], [-0.045, -0.4], [-0.11, -0.5], [-0.15, -0.68]]);
  fill(ctx, 0.3, [[0, -0.92], [0.024, -0.66], [0, -0.46], [-0.024, -0.66]]);
  for (const y of [-0.36, -0.28, -0.2]) box(ctx, 1, -0.07, y, 0.14, 0.045);
  fill(ctx, 1, [[-0.055, 0.94], [0.055, 0.94], [0, 1.1]]);
}

function router(ctx) {
  const routes = [[-0.56, 0.4, 0.22], [0, 0.4, 0.17], [0.52, 1, 0.12]];
  for (const [y, level] of routes) {
    stroke(ctx, level, 0.055, (c) => {
      c.moveTo(-0.6, 0);
      c.bezierCurveTo(0.05, 0, -0.1, y, 0.6, y);
    });
  }
  disc(ctx, 1, -0.68, 0, 0.18);
  disc(ctx, 0, -0.68, 0, 0.08);
  for (const [y, level, r] of routes) disc(ctx, level, 0.66, y, r);
}

function bell(ctx) {
  ctx.rotate(0.2);
  disc(ctx, 0.6, 0, 0.6, 0.15);
  disc(ctx, 1, 0, -0.68, 0.09);
  ctx.fillStyle = ink(1);
  ctx.beginPath();
  ctx.moveTo(-0.62, 0.46);
  ctx.bezierCurveTo(-0.36, 0.2, -0.5, -0.62, 0, -0.62);
  ctx.bezierCurveTo(0.5, -0.62, 0.36, 0.2, 0.62, 0.46);
  ctx.closePath();
  ctx.fill();
  box(ctx, 0.45, -0.6, 0.3, 1.2, 0.055);
  for (const side of [-1, 1]) {
    stroke(ctx, 0.6, 0.05, (c) => {
      const mid = side > 0 ? 0 : Math.PI;
      c.arc(0, -0.1, 0.8, mid - 0.42 - side * 0.3, mid + 0.42 - side * 0.3);
    });
  }
}

function key(ctx) {
  ctx.rotate(-0.55);
  disc(ctx, 1, -0.52, 0, 0.36);
  disc(ctx, 0, -0.6, 0, 0.14);
  box(ctx, 1, -0.24, -0.075, 1.18, 0.15);
  box(ctx, 0.75, 0.46, 0, 0.12, 0.27);
  box(ctx, 0.75, 0.66, 0, 0.12, 0.2);
  box(ctx, 0.75, 0.82, 0, 0.12, 0.27);
}

function football(ctx) {
  const R = 0.72;
  disc(ctx, 1, 0, 0, R);
  ctx.beginPath();
  ctx.arc(0, 0, R, 0, TAU);
  ctx.clip();
  const corner = (r, i, turn = 0) => {
    const a = -Math.PI / 2 + (i * TAU) / 5 + turn;
    return [Math.cos(a) * r, Math.sin(a) * r];
  };
  const pentagon = (r) => Array.from({ length: 5 }, (_, i) => corner(r, i));
  for (let i = 0; i < 5; i++) {
    stroke(ctx, 0.05, 0.055, (c) => {
      c.moveTo(...corner(0.24, i));
      c.lineTo(...corner(0.48, i));
      c.lineTo(...corner(0.58, i, 0.42));
      c.moveTo(...corner(0.48, i));
      c.lineTo(...corner(0.58, i, -0.42));
    });
    fill(ctx, 0.05, [corner(0.58, i, 0.42), corner(0.58, i + 1, -0.42), corner(0.9, i + 1, -0.42), corner(0.9, i, 0.42)]);
  }
  fill(ctx, 0.05, pentagon(0.26));
}

function keycap(ctx) {
  fill(ctx, 0.45, [[-0.56, -0.56], [0.56, -0.56], [0.76, 0.66], [-0.76, 0.66]]);
  box(ctx, 1, -0.54, -0.62, 1.08, 0.98, 0.13);
  stroke(ctx, 0, 0.085, (c) => {
    c.moveTo(0.26, -0.36);
    c.lineTo(0.26, -0.06);
    c.lineTo(-0.24, -0.06);
    c.moveTo(-0.08, -0.22);
    c.lineTo(-0.26, -0.06);
    c.lineTo(-0.08, 0.1);
  });
}

function moon(ctx) {
  disc(ctx, 1, 0, 0, 0.74);
  disc(ctx, 0, 0.32, -0.16, 0.6);
  for (const [x, y, r] of [[-0.42, 0.08, 0.075], [-0.28, 0.42, 0.095], [-0.5, -0.24, 0.05]]) disc(ctx, 0.45, x, y, r);
  for (const [x, y, s] of [[0.34, -0.2, 0.17], [0.66, 0.2, 0.09]]) {
    const n = s * 0.22;
    fill(ctx, 1, [[x, y - s], [x + n, y - n], [x + s, y], [x + n, y + n], [x, y + s], [x - n, y + n], [x - s, y], [x - n, y - n]]);
  }
}

function phone(ctx) {
  box(ctx, 1, -0.66, -0.78, 0.8, 1.56, 0.13);
  box(ctx, 0, -0.57, -0.62, 0.62, 1.2, 0.03);
  box(ctx, 0, -0.36, -0.72, 0.2, 0.035);
  fill(ctx, 0.75, [[-0.4, -0.22], [-0.4, 0.22], [-0.04, 0]]);
  [0.3, 0.52, 0.74].forEach((r, i) => {
    stroke(ctx, 1 - i * 0.24, 0.065, (c) => c.arc(0.12, 0, r, -0.6, 0.6));
  });
}

export const symbols = {
  gungnir: spear,
  modelrouter: router,
  recall: bell,
  'factory-autobyok': key,
  'transfer-value-predictor': football,
  'macro-daemon': keycap,
  lunex: moon,
  droidcast: phone,
};
