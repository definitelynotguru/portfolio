import { GRID, rasterize } from './raster.js';

const FLIGHT_MS = 460;
const SPREAD_MS = 160;

const easeOut = (x) => 1 - (1 - x) ** 4;
const byColumn = (a, b) => a.x - b.x || a.y - b.y;

/**
 * Dots that are either settled on a figure or flying towards one.
 * A figure is draw(ctx, seconds): the crow moves with time, symbols ignore it.
 */
export function createFlock(figure, grid = GRID) {
  let flight = null;
  let shown = [];
  const cellsAt = (ms) => rasterize((ctx) => figure(ctx, ms / 1000), grid);

  return {
    /** Where the dots start before their first flight. */
    scatter(cells) {
      shown = cells;
    },

    /** Interrupts any flight in progress: dots leave from wherever they are now. */
    fly(to, now, ms = FLIGHT_MS) {
      figure = to;
      const landing = now + ms + SPREAD_MS;
      const from = [...shown].sort(byColumn);
      const target = cellsAt(landing).sort(byColumn);
      const count = Math.max(from.length, target.length);
      flight = {
        start: now,
        ms,
        landing,
        target,
        dots: Array.from({ length: count }, (_, i) => ({
          from: from[Math.floor((i * from.length) / count)],
          to: target[Math.floor((i * target.length) / count)],
          delay: Math.random() * SPREAD_MS,
          drift: (Math.random() - 0.5) * 14,
        })),
      };
    },

    settle(on) {
      figure = on;
      flight = null;
    },

    at(now) {
      if (flight && now >= flight.landing) flight = null;
      shown = flight
        ? flight.dots.map(({ from, to, delay, drift }) => {
            const k = easeOut(Math.min(1, Math.max(0, (now - flight.start - delay) / flight.ms)));
            const swerve = Math.sin(k * Math.PI) * drift;
            return {
              x: from.x + (to.x - from.x) * k + swerve * 0.4,
              y: from.y + (to.y - from.y) * k + swerve,
              level: from.level + (to.level - from.level) * k,
            };
          })
        : cellsAt(now);
      return shown;
    },

    get flying() {
      return flight !== null;
    },

    /** The settled shape: where a flight is heading, or what is on screen. */
    get shape() {
      return flight ? flight.target : shown;
    },
  };
}
