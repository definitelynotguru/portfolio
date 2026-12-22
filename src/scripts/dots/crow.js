import { ink } from './raster.js';

const TAU = Math.PI * 2;
const rad = (deg) => (deg * Math.PI) / 180;
const smooth = (x) => {
  const c = Math.min(1, Math.max(0, x));
  return c * c * (3 - 2 * c);
};

const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const unit = (v) => {
  const l = Math.hypot(...v);
  return v.map((n) => n / l);
};

const BEAT = 0.86;
const BEATS = 6;
const GLIDE = 1.9;
const BOUT = BEAT * BEATS + GLIDE;

/** Pose is a pure function of time, so a flight can land on a moving bird. */
function pose(t) {
  const local = ((t % BOUT) + BOUT) % BOUT;
  const effort = smooth(local / 0.35) * smooth((BEAT * BEATS - local) / 0.5);
  const p = (local / BEAT) * TAU + Math.PI / 2;
  return {
    effort,
    p,
    lift: effort * -0.055 * Math.cos(p - 0.5) + 0.03 * Math.sin(t * 0.9),
    bank: rad(5) * Math.sin(t * 0.55) + rad(4) * (1 - effort),
  };
}

// Points are [forward, up, right].
const YAW = rad(27);
const PITCH = rad(24);
const SCALE = 0.93;
/** Upstrokes reach further than downstrokes, so the body sits low to keep both on the grid. */
const DROP = 0.1;

/** The moment of the wingbeat shown when motion is reduced: both wings raised. */
export const STILL_MS = 1550;

function camera({ bank, lift }) {
  const cy = Math.cos(YAW);
  const sy = Math.sin(YAW);
  const cp = Math.cos(PITCH);
  const sp = Math.sin(PITCH);
  const cb = Math.cos(bank);
  const sb = Math.sin(bank);
  return ([f, u, r]) => {
    const up = u * cb - r * sb;
    const right = u * sb + r * cb;
    const x = f * cy + right * sy;
    const depth = -f * sy + right * cy;
    return [-x * SCALE, DROP - (up * cp - depth * sp + lift) * SCALE];
  };
}

function polygon(ctx, project, points) {
  ctx.beginPath();
  points.forEach((point, i) => ctx[i ? 'lineTo' : 'moveTo'](...project(point)));
  ctx.closePath();
  ctx.fill();
}

function feather(ctx, project, { root, dir, across, length, width }) {
  const w = width / 2;
  polygon(ctx, project, [
    add(root, across, w * 0.7),
    add(add(root, dir, length * 0.7), across, w),
    add(add(root, dir, length), across, w * 0.25),
    add(add(root, dir, length), across, -w * 0.25),
    add(add(root, dir, length * 0.7), across, -w),
    add(root, across, -w * 0.7),
  ]);
}

function wing(ctx, project, side, { p, effort }) {
  const down = Math.sin(p) * effort;
  const fold = Math.max(0, -Math.sin(p)) * effort;
  const base = rad(10) + rad(41) * Math.cos(p) * effort;
  const angles = [base, base + rad(13) * down - rad(4), base + rad(27) * down + rad(3)];
  const sweeps = [-0.12 - fold * 0.35, 0.3 + fold * 0.45, -0.28 - fold];
  const lengths = [0.23, 0.28, 0.2];

  const dirs = angles.map((a, i) => unit([sweeps[i], Math.sin(a), Math.cos(a) * side]));
  const back = unit([-1, 0.26 * down, 0]);
  const shoulder = [0.2, 0.06, 0.05 * side];
  const elbow = add(shoulder, dirs[0], lengths[0]);
  const wrist = add(elbow, dirs[1], lengths[1]);
  const knuckle = add(wrist, dirs[2], lengths[2]);

  polygon(ctx, project, [
    shoulder,
    elbow,
    wrist,
    knuckle,
    add(knuckle, back, 0.12),
    add(wrist, back, 0.37),
    add(elbow, back, 0.36),
    add(shoulder, back, 0.36),
  ]);

  for (let i = 0; i < 6; i++) {
    const k = i / 5;
    const a = rad(2 + 74 * k);
    feather(ctx, project, {
      root: add(wrist, dirs[2], lengths[2] * (1 - k * 0.8)),
      dir: unit(add(dirs[2].map((n) => n * Math.cos(a)), back, Math.sin(a))),
      across: unit(add(dirs[2].map((n) => -n * Math.sin(a)), back, Math.cos(a))),
      length: 0.46 - 0.08 * k,
      width: 0.052,
    });
  }
}

// Tail root to head, as [forward, up, radius].
const SPINE = [
  [-0.32, 0.02, 0.045],
  [-0.2, 0.012, 0.075],
  [-0.02, -0.005, 0.112],
  [0.17, 0.0, 0.122],
  [0.32, 0.045, 0.094],
  [0.42, 0.085, 0.092],
  [0.49, 0.095, 0.088],
];

function body(ctx, project) {
  ctx.fillStyle = ink(0.85);
  for (const spread of [-17, -8.5, 0, 8.5, 17]) {
    const a = rad(spread);
    feather(ctx, project, {
      root: [-0.26, 0.02, 0],
      dir: [-Math.cos(a), 0, Math.sin(a)],
      across: [Math.sin(a), 0, Math.cos(a)],
      length: 0.4,
      width: 0.085,
    });
  }
  polygon(ctx, project, [
    [0.53, 0.16, 0],
    [0.67, 0.125, 0],
    [0.8, 0.03, 0],
    [0.67, 0.03, 0],
    [0.53, 0.035, 0],
  ]);

  for (let i = 0; i < SPINE.length - 1; i++) {
    for (let k = 0; k <= 1; k += 0.2) {
      const [f, u, r] = SPINE[i].map((n, j) => n + (SPINE[i + 1][j] - n) * k);
      const nape = f > 0.22 && f < 0.385;
      ctx.fillStyle = ink(nape ? 0.45 : 0.85);
      ctx.beginPath();
      ctx.arc(...project([f, u, 0]), r * SCALE, 0, TAU);
      ctx.fill();
    }
  }
  ctx.fillStyle = ink(0);
  const [ex, ey] = project([0.54, 0.115, 0]);
  ctx.fillRect(ex - 0.018, ey - 0.018, 0.036, 0.036);
}

export function drawCrow(ctx, t) {
  const now = pose(t);
  const project = camera(now);
  ctx.fillStyle = ink(0.5);
  wing(ctx, project, -1, now);
  body(ctx, project);
  ctx.fillStyle = ink(1);
  wing(ctx, project, 1, now);
}
