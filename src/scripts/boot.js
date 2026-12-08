const SIZE = 260;
const CX = 130;
const CY = 130;
const SEQUENCE_MS = 2220;
const RUSH_SPIN_MS = 320;
const RUSH_SURGE_MS = 420;
const RUSH_TOTAL_MS = RUSH_SPIN_MS + RUSH_SURGE_MS;
const EXIT_MS = 220;
const REDUCED_HOLD_MS = 280;
const REDUCED_EXIT_MS = 200;
const R_LOCK = 74;
const STROKE_W = 1.5;

const EASE_OUT = "cubic-bezier(0.23, 1, 0.32, 1)";
const EASE_IN_OUT = "cubic-bezier(0.77, 0, 0.175, 1)";

const ORANGE = "#EF6F2E";
const GREEN = "#6FAB78";
const WHITE = "#FFFFFF";
const NEUTRAL_400 = "#A49D9A";
const NEUTRAL_500 = "#8A8380";
const NEUTRAL_800 = "#3D3A39";
const NEUTRAL_900 = "#2E2C2B";

const PIXEL_FONT = '400 15px "Geist Pixel Square", "Geist Mono", monospace';
const MONO_FONT = '400 9.5px "Geist Mono", ui-monospace, monospace';
const SYNC_STEPS = ["_", "0X4F", "DR01D", "SYNC_", "READY", "READY", "READY"];

function easeOutCubic(t) {
  const c = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - c, 3);
}

function hexVertices(cx, cy, r, rotRad = 0) {
  const pts = [];
  for (let k = 0; k < 6; k++) {
    const a = -Math.PI / 2 + k * (Math.PI / 3) + rotRad;
    pts.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r });
  }
  return pts;
}

function invertedTriangleVertices(cx, cy, r) {
  const pts = [];
  for (let k = 0; k < 3; k++) {
    const a = Math.PI / 2 + k * ((2 * Math.PI) / 3);
    pts.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r });
  }
  return pts;
}

function strokePoly(ctx, pts, close = true) {
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) {
    ctx.lineTo(pts[i].x, pts[i].y);
  }
  if (close) ctx.closePath();
  ctx.stroke();
}

function strokeDiamond(ctx, cx, cy, r) {
  strokePoly(ctx, [
    { x: cx, y: cy - r },
    { x: cx + r, y: cy },
    { x: cx, y: cy + r },
    { x: cx - r, y: cy },
  ]);
}

function strokeGappedSegment(ctx, a, b, gapStart, gapEnd) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy);
  if (len <= gapStart + gapEnd) return;
  const ux = dx / len;
  const uy = dy / len;
  ctx.beginPath();
  ctx.moveTo(a.x + ux * gapStart, a.y + uy * gapStart);
  ctx.lineTo(b.x - ux * gapEnd, b.y - uy * gapEnd);
  ctx.stroke();
}

function drawStageChrome(ctx, stepCode, stepLabel) {
  const pad = 12;
  const arm = 8;

  ctx.lineWidth = 1;
  ctx.lineCap = "butt";

  ctx.strokeStyle = ORANGE;
  ctx.beginPath();
  ctx.moveTo(pad, pad + arm);
  ctx.lineTo(pad, pad);
  ctx.lineTo(pad + arm, pad);
  ctx.stroke();

  ctx.strokeStyle = NEUTRAL_900;
  ctx.beginPath();
  ctx.moveTo(SIZE - pad - arm, pad);
  ctx.lineTo(SIZE - pad, pad);
  ctx.lineTo(SIZE - pad, pad + arm);
  ctx.moveTo(pad, SIZE - pad - arm);
  ctx.lineTo(pad, SIZE - pad);
  ctx.lineTo(pad + arm, SIZE - pad);
  ctx.moveTo(SIZE - pad - arm, SIZE - pad);
  ctx.lineTo(SIZE - pad, SIZE - pad);
  ctx.lineTo(SIZE - pad, SIZE - pad - arm);
  ctx.stroke();

  if (stepCode) {
    ctx.font = MONO_FONT;
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillStyle = ORANGE;
    ctx.fillText(stepCode, pad + 11, pad + 1);
    if (stepLabel) {
      ctx.fillStyle = NEUTRAL_500;
      ctx.fillText(`/ ${stepLabel}`, pad + 27, pad + 1);
    }
  }
}

function drawMicroLed(ctx, on, color = ORANGE) {
  if (!on) return;
  ctx.fillStyle = color;
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      ctx.fillRect(225 + col * 3, 225 + row * 3, 2, 2);
    }
  }
}

function drawXGlyph(ctx, x, y, half, lineWidth = 1.4, color = WHITE) {
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = "butt";
  ctx.beginPath();
  ctx.moveTo(x - half, y - half);
  ctx.lineTo(x + half, y + half);
  ctx.moveTo(x + half, y - half);
  ctx.lineTo(x - half, y + half);
  ctx.stroke();
}

function drawDashedRing(ctx, radius, rotRad = 0, color = ORANGE) {
  ctx.save();
  ctx.translate(CX, CY);
  ctx.rotate(rotRad);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.25;
  ctx.setLineDash([4, 5]);
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawLockRings(ctx, R, opts) {
  if (opts.dashedRing) {
    drawDashedRing(ctx, R + 10, opts.dashRot || 0, ORANGE);
  }

  if (opts.circle) {
    ctx.strokeStyle = opts.circleColor || WHITE;
    ctx.lineWidth = STROKE_W;
    ctx.beginPath();
    ctx.arc(CX, CY, R, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (opts.hex) {
    const pts = hexVertices(CX, CY, R * 0.64, 0);
    ctx.strokeStyle = NEUTRAL_800;
    ctx.lineWidth = STROKE_W;
    ctx.lineJoin = "miter";
    strokePoly(ctx, pts);
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    ctx.lineTo(pts[3].x, pts[3].y);
    ctx.stroke();
  }
}

const CUES = [
  {
    id: "dead_in",
    start: 0,
    end: 80,
    step: "00",
    label: "BOOT",
    draw(ctx) {
      drawMicroLed(ctx, true, ORANGE);
      return false;
    },
  },
  {
    id: "x_matrix_bars",
    start: 80,
    end: 460,
    step: "01",
    label: "MATRIX",
    draw(ctx, p) {
      const x0 = 67;
      const dx = 18;
      const y0 = 108;
      const dy = 22;
      const barYs = [99, 121, 143];
      const barH = 18;
      const barLeft = 62;
      const barFullW = 136;

      if (p < 0.45) {
        const localP = p / 0.45;
        const count = Math.min(24, Math.max(1, Math.ceil(localP * 24)));
        for (let i = 0; i < count; i++) {
          const row = Math.floor(i / 8);
          const col = i % 8;
          const isLead = i >= count - 2;
          drawXGlyph(
            ctx,
            x0 + col * dx,
            y0 + row * dy,
            4.5,
            1.4,
            isLead ? ORANGE : NEUTRAL_400
          );
        }
        return false;
      }

      if (p < 0.78) {
        const localP = (p - 0.45) / 0.33;
        const colsCleared = Math.min(8, Math.floor(localP * 9));
        for (let row = 0; row < 3; row++) {
          for (let col = colsCleared; col < 8; col++) {
            drawXGlyph(ctx, x0 + col * dx, y0 + row * dy, 4.5, 1.4, NEUTRAL_400);
          }
        }
        if (colsCleared > 0) {
          const barW = (colsCleared / 8) * barFullW;
          for (let row = 0; row < 3; row++) {
            ctx.fillStyle = row === 0 ? ORANGE : WHITE;
            ctx.fillRect(barLeft, barYs[row], barW, barH);
          }
        }
        return false;
      }

      const localP = (p - 0.78) / 0.22;
      ctx.strokeStyle = WHITE;
      ctx.lineWidth = STROKE_W;
      ctx.lineJoin = "miter";
      strokeDiamond(ctx, CX, CY, 58);

      const jitter = localP < 0.5 ? [-6, 10, -4] : [0, 0, 0];
      for (let row = 0; row < 3; row++) {
        ctx.fillStyle = row === 0 ? ORANGE : WHITE;
        ctx.fillRect(barLeft + jitter[row], barYs[row], barFullW, barH);
      }
      return false;
    },
  },
  {
    id: "diamond_x_cut",
    start: 460,
    end: 600,
    step: "01",
    label: "MATRIX",
    draw(ctx, p) {
      ctx.strokeStyle = WHITE;
      ctx.lineWidth = STROKE_W;
      ctx.lineJoin = "miter";

      if (p < 0.48) {
        strokeDiamond(ctx, CX, CY, 58);
        ctx.fillStyle = ORANGE;
        ctx.fillRect(CX - 2, CY - 60, 4, 4);
        ctx.fillRect(CX - 2, CY + 56, 4, 4);
        return false;
      }

      if (p < 0.80) {
        drawXGlyph(ctx, CX, CY, 48, STROKE_W, WHITE);
        ctx.fillStyle = ORANGE;
        ctx.fillRect(CX - 2, CY - 2, 4, 4);
        return false;
      }

      strokeDiamond(ctx, CX, CY, 58);
      ctx.strokeStyle = NEUTRAL_400;
      strokePoly(ctx, invertedTriangleVertices(CX, CY, 58));
      return false;
    },
  },
  {
    id: "sys_loading",
    start: 600,
    end: 1020,
    step: "02",
    label: "INIT",
    draw(ctx, p) {
      if (p >= 0.90) return false;

      const x = 64;
      ctx.fillStyle = ORANGE;
      ctx.fillRect(x, 89, 17, 17);

      ctx.fillStyle = WHITE;
      if (p >= 0.10) ctx.fillRect(x, 109, 64, 17);

      if (p < 0.22) {
        ctx.fillRect(x, 129, 132, 17);
      } else {
        ctx.font = PIXEL_FONT;
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillStyle = WHITE;
        ctx.fillText("SYSTEM LOADING", x, 138);
      }

      if (p >= 0.14) {
        ctx.fillStyle = NEUTRAL_800;
        ctx.fillRect(x, 149, 82, 17);
        ctx.fillStyle = ORANGE;
        ctx.fillRect(x + 84, 149, 12, 17);
      }
      return false;
    },
  },
  {
    id: "hex_scramble",
    start: 1020,
    end: 1520,
    step: "03",
    label: "SYNC",
    draw(ctx, p) {
      ctx.strokeStyle = WHITE;
      ctx.lineWidth = STROKE_W;
      ctx.lineJoin = "miter";
      ctx.lineCap = "butt";

      if (p < 0.14) {
        const r = 44;
        ctx.beginPath();
        for (let k = 0; k < 3; k++) {
          const a = k * (Math.PI / 3);
          const dx = Math.cos(a) * r;
          const dy = Math.sin(a) * r;
          ctx.moveTo(CX - dx, CY - dy);
          ctx.lineTo(CX + dx, CY + dy);
        }
        ctx.stroke();
        ctx.fillStyle = ORANGE;
        ctx.fillRect(CX - 2.5, CY - 2.5, 5, 5);
        return false;
      }

      if (p < 0.74) {
        const localP = (p - 0.14) / 0.60;
        const e = easeOutCubic(localP);
        const r = 68 * (0.48 + 0.52 * e);
        const rot = -0.72 * (1 - e);

        drawDashedRing(ctx, r + 10, rot * 0.5, ORANGE);
        ctx.strokeStyle = WHITE;
        ctx.lineWidth = STROKE_W;
        strokePoly(ctx, hexVertices(CX, CY, r, rot));

        const idx = Math.min(SYNC_STEPS.length - 1, Math.floor(localP * SYNC_STEPS.length));
        const word = SYNC_STEPS[idx];
        ctx.font = PIXEL_FONT;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = WHITE;
        ctx.fillText(word, CX - 4, CY + 1);

        const w = ctx.measureText(word).width;
        if (Math.floor(localP * 10) % 2 === 0) {
          ctx.fillStyle = ORANGE;
          ctx.fillRect(CX - 4 + w / 2 + 3, CY - 6, 7, 13);
        }
        return false;
      }

      if (p < 0.90) {
        const r = 68;
        const pts = hexVertices(CX, CY, r, 0);
        strokePoly(ctx, pts);
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = -Math.PI / 2 + k * (Math.PI / 3);
          const ca = Math.cos(a);
          const sa = Math.sin(a);
          ctx.moveTo(CX + ca * r * 0.36, CY + sa * r * 0.36);
          ctx.lineTo(CX + ca * r * 1.24, CY + sa * r * 1.24);
        }
        ctx.stroke();
        ctx.fillStyle = ORANGE;
        for (let k = 0; k < 6; k++) {
          ctx.fillRect(pts[k].x - 2, pts[k].y - 2, 4, 4);
        }
        return false;
      }

      const tri = invertedTriangleVertices(CX, CY, 66);
      for (let i = 0; i < 3; i++) {
        strokeGappedSegment(ctx, tri[i], tri[(i + 1) % 3], 10, 10);
      }
      return false;
    },
  },
  {
    id: "split_ring_lock",
    start: 1520,
    end: 1960,
    step: "03",
    label: "SYNC",
    draw(ctx, p) {
      ctx.strokeStyle = WHITE;
      ctx.lineWidth = STROKE_W;
      ctx.lineJoin = "miter";
      ctx.lineCap = "butt";

      if (p < 0.34) {
        const localP = p / 0.34;
        const offset = 32 * (1 - easeOutCubic(localP));
        const [T, TR, BR, B, BL, TL] = hexVertices(CX, CY, 66, 0);

        ctx.save();
        ctx.translate(-offset, 0);
        strokeGappedSegment(ctx, T, TL, 6, 0);
        strokeGappedSegment(ctx, TL, BL, 0, 0);
        strokeGappedSegment(ctx, BL, B, 0, 6);
        ctx.restore();

        ctx.save();
        ctx.translate(offset, 0);
        strokeGappedSegment(ctx, T, TR, 6, 0);
        strokeGappedSegment(ctx, TR, BR, 0, 0);
        strokeGappedSegment(ctx, BR, B, 0, 6);
        ctx.restore();
        return false;
      }

      if (p < 0.46) {
        strokePoly(ctx, hexVertices(CX, CY, 66, 0));
        drawXGlyph(ctx, CX, CY, 54, 1.2, NEUTRAL_800);
        ctx.fillStyle = ORANGE;
        ctx.fillRect(CX - 2.5, CY - 2.5, 5, 5);
        return false;
      }

      const localP = (p - 0.46) / 0.54;
      const e = easeOutCubic(localP);
      const ringR = 52 + 22 * e;
      const rot = 0.48 * (1 - e);

      drawDashedRing(ctx, ringR + 10, -rot, ORANGE);

      ctx.strokeStyle = WHITE;
      ctx.lineWidth = STROKE_W;
      ctx.beginPath();
      ctx.arc(CX, CY, ringR, 0, Math.PI * 2);
      ctx.stroke();

      strokePoly(ctx, hexVertices(CX, CY, 70, rot));

      if (p >= 0.90) {
        drawXGlyph(ctx, CX, CY, 56, 1.25, ORANGE);
      }
      return false;
    },
  },
  {
    id: "rotor_lock",
    start: 1960,
    end: SEQUENCE_MS,
    step: "04",
    label: "ONLINE",
    draw(ctx, p, env) {
      const R = env.rLock;

      if (p < 0.34) {
        const localP = p / 0.34;
        const settleR = R * (1.16 - 0.16 * easeOutCubic(localP));
        drawLockRings(ctx, settleR, {
          circle: true,
          dashedRing: true,
          dashRot: (1 - easeOutCubic(localP)) * 0.45,
        });
        return false;
      }

      if (p < 0.48) {
        drawLockRings(ctx, R, { circle: true, dashedRing: true });
        return true;
      }

      if (p < 0.62) {
        drawLockRings(ctx, R, { hex: true, dashedRing: true, dashRot: 0.14 });
        return false;
      }

      drawLockRings(ctx, R, {
        circle: true,
        circleColor: NEUTRAL_800,
        dashedRing: true,
      });
      drawMicroLed(ctx, p >= 0.72, GREEN);
      return true;
    },
  },
];

const boot = document.getElementById("boot");
const canvas = document.getElementById("boot-canvas");
const rotor = document.getElementById("boot-rotor");
const mode = document.documentElement.dataset.boot;

if (boot && canvas instanceof HTMLCanvasElement && rotor && (mode === "active" || mode === "reduced")) {
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    delete document.documentElement.dataset.boot;
    boot.remove();
  } else {
    if (document.fonts && document.fonts.load) {
      document.fonts.load(PIXEL_FONT).catch(() => {});
      document.fonts.load(MONO_FONT).catch(() => {});
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cssSize = Math.round(canvas.getBoundingClientRect().width) || SIZE;
    const scale = (cssSize / SIZE) * dpr;
    canvas.width = Math.round(cssSize * dpr);
    canvas.height = Math.round(cssSize * dpr);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);

    const isReduced = mode === "reduced";
    const env = { size: SIZE, cx: CX, cy: CY, rLock: R_LOCK };

    let phase = "idle";
    let raf = 0;
    let holdTimer = 0;
    let exitTimer = 0;
    let startTime = 0;
    let rotorShown = false;
    let activeAnims = [];

    function transition(next) {
      phase = next;
    }

    function setRotorVisible(visible) {
      if (rotorShown === visible) return;
      rotorShown = visible;
      rotor.style.opacity = visible ? "1" : "0";
    }

    function cancelAnims() {
      for (let i = 0; i < activeAnims.length; i++) {
        activeAnims[i].cancel();
      }
      activeAnims = [];
    }

    function teardown() {
      transition("done");
      cancelAnims();
      clearTimeout(holdTimer);
      clearTimeout(exitTimer);
      window.removeEventListener("pointerdown", onInput);
      window.removeEventListener("keydown", onInput);
      window.removeEventListener("pageshow", onPageShow);
      window.removeEventListener("pagehide", onPageHide);
      delete document.documentElement.dataset.boot;
      boot.remove();
    }

    function renderAt(elapsedMs) {
      ctx.clearRect(0, 0, SIZE, SIZE);
      let cue = CUES[CUES.length - 1];
      for (let i = 0; i < CUES.length; i++) {
        if (elapsedMs >= CUES[i].start && elapsedMs < CUES[i].end) {
          cue = CUES[i];
          break;
        }
      }
      drawStageChrome(ctx, cue.step, cue.label);
      const span = cue.end - cue.start;
      const p = span > 0 ? Math.max(0, Math.min(1, (elapsedMs - cue.start) / span)) : 1;
      const showRotor = cue.draw(ctx, p, env);
      setRotorVisible(showRotor);
    }

    function launchRush() {
      if (phase !== "playing") return;
      transition("rushing");
      cancelAnimationFrame(raf);
      raf = 0;

      // Keep display: flex via .is-rushing before clearing data-boot so scroll unlocks with zero flicker.
      boot.classList.add("is-rushing");
      delete document.documentElement.dataset.boot;
      setRotorVisible(true);

      if (typeof rotor.animate !== "function") {
        dismiss(false);
        return;
      }

      const canvasExit = canvas.animate(
        [
          { opacity: 1, transform: "scale(1)" },
          { opacity: 0, transform: "scale(1.18)" },
        ],
        { duration: 220, easing: EASE_OUT, fill: "forwards" }
      );

      const rotorSpin = rotor.animate(
        [
          { transform: "rotate(0deg) scale(0.2)", opacity: 1 },
          { transform: "rotate(240deg) scale(0.224)", opacity: 1 },
        ],
        { duration: RUSH_SPIN_MS, easing: EASE_IN_OUT, fill: "forwards" }
      );

      const rotorSurge = rotor.animate(
        [
          { transform: "rotate(240deg) scale(0.224)", opacity: 1, offset: 0 },
          { transform: "rotate(340deg) scale(0.56)", opacity: 1, offset: 0.35 },
          { transform: "rotate(450deg) scale(2.1)", opacity: 1, offset: 0.72 },
          { transform: "rotate(540deg) scale(5.2)", opacity: 0, offset: 1 },
        ],
        {
          delay: RUSH_SPIN_MS,
          duration: RUSH_SURGE_MS,
          easing: EASE_IN_OUT,
          fill: "forwards",
        }
      );

      const bootFade = boot.animate(
        [{ opacity: 1 }, { opacity: 0 }],
        {
          delay: RUSH_SPIN_MS + 190,
          duration: 230,
          easing: EASE_OUT,
          fill: "forwards",
        }
      );

      activeAnims = [canvasExit, rotorSpin, rotorSurge, bootFade];
      exitTimer = window.setTimeout(teardown, RUSH_TOTAL_MS + 20);
    }

    function onInput() {
      dismiss(false);
    }

    function onPageShow(e) {
      if (e.persisted) dismiss(true);
    }

    function onPageHide() {
      cancelAnimationFrame(raf);
      raf = 0;
      clearTimeout(holdTimer);
    }

    function dismiss(instant = false) {
      if (phase === "done" || (!instant && phase === "exiting")) return;

      cancelAnimationFrame(raf);
      raf = 0;
      cancelAnims();
      clearTimeout(holdTimer);
      clearTimeout(exitTimer);
      window.removeEventListener("pointerdown", onInput);
      window.removeEventListener("keydown", onInput);

      if (instant) {
        teardown();
        return;
      }

      transition("exiting");
      boot.classList.remove("is-rushing");
      void boot.offsetWidth;
      // Add .is-leaving before clearing data-boot so display stays flex and opacity transitions smoothly.
      boot.classList.add("is-leaving");
      delete document.documentElement.dataset.boot;
      exitTimer = window.setTimeout(teardown, isReduced ? REDUCED_EXIT_MS : EXIT_MS);
    }

    window.addEventListener("pointerdown", onInput);
    window.addEventListener("keydown", onInput);
    window.addEventListener("pageshow", onPageShow);
    window.addEventListener("pagehide", onPageHide);

    if (isReduced) {
      transition("reduced");
      ctx.clearRect(0, 0, SIZE, SIZE);
      drawStageChrome(ctx, "04", "ONLINE");
      drawLockRings(ctx, R_LOCK, {
        circle: true,
        circleColor: NEUTRAL_800,
        dashedRing: true,
      });
      drawMicroLed(ctx, true, GREEN);
      setRotorVisible(true);
      holdTimer = window.setTimeout(() => dismiss(false), REDUCED_HOLD_MS);
    } else {
      transition("playing");
      renderAt(0);
      const tick = (now) => {
        if (phase !== "playing") return;
        if (!startTime) startTime = now;
        const elapsed = now - startTime;
        if (elapsed >= SEQUENCE_MS) {
          renderAt(SEQUENCE_MS);
          launchRush();
          return;
        }
        renderAt(elapsed);
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }
  }
} else {
  delete document.documentElement.dataset.boot;
  if (boot) boot.remove();
}
