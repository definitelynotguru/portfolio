const canvas = document.getElementById("field");
if (canvas instanceof HTMLCanvasElement) {
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

    function ink() {
      return document.documentElement.getAttribute("data-theme") === "light"
        ? "92, 88, 85"
        : "164, 157, 154";
    }

    const ACCENT = "239, 111, 46";

    let w = 0;
    let h = 0;
    let dpr = 1;
    let pts = [];
    let running = false;
    let raf = 0;
    const pointer = { x: -9999, y: -9999, active: false };

    function targetCount() {
      const area = w * h;
      const n = Math.round(area / 18000);
      return Math.max(40, Math.min(130, n));
    }

    function seed() {
      pts = Array.from({ length: targetCount() }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.35,
        vy: (Math.random() - 0.5) * 0.35,
        r: 0.6 + Math.random() * 1.2,
      }));
    }

    function resize() {
      dpr = Math.min(devicePixelRatio || 1, 2);
      w = canvas.clientWidth || innerWidth;
      h = canvas.clientHeight || innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (pts.length === 0) seed();
    }

    function step() {
      for (const p of pts) {
        if (pointer.active) {
          const dx = p.x - pointer.x;
          const dy = p.y - pointer.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < 19600 && d2 > 1) {
            const d = Math.sqrt(d2);
            // Repel very close, gently attract at mid-range: soulwire drift.
            if (d < 70) {
              const f = ((70 - d) / 70) * 0.5;
              p.vx += (dx / d) * f;
              p.vy += (dy / d) * f;
            } else {
              const f = ((d - 70) / 70) * 0.08;
              p.vx -= (dx / d) * f;
              p.vy -= (dy / d) * f;
            }
          }
        }
        p.vx *= 0.985;
        p.vy *= 0.985;
        const sp2 = p.vx * p.vx + p.vy * p.vy;
        if (sp2 < 0.0025) {
          p.vx += (Math.random() - 0.5) * 0.05;
          p.vy += (Math.random() - 0.5) * 0.05;
        }
        // Cap speed: slow drift 0.35 max.
        const sp = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
        if (sp > 0.35) {
          p.vx = (p.vx / sp) * 0.35;
          p.vy = (p.vy / sp) * 0.35;
        }
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < -20) p.x = w + 20;
        if (p.x > w + 20) p.x = -20;
        if (p.y < -20) p.y = h + 20;
        if (p.y > h + 20) p.y = -20;
      }
    }

    function draw() {
      ctx.clearRect(0, 0, w, h);
      const INK = ink();
      const LINK = 130;
      ctx.lineWidth = 1;
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i];
        const aNear =
          pointer.active && Math.hypot(a.x - pointer.x, a.y - pointer.y) < 115;
        for (let j = i + 1; j < pts.length; j++) {
          const b = pts[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          if (Math.abs(dx) > LINK || Math.abs(dy) > LINK) continue;
          const d = Math.hypot(dx, dy);
          if (d > LINK) continue;
          const t = 1 - d / LINK;
          const bNear =
            aNear && Math.hypot(b.x - pointer.x, b.y - pointer.y) < 115;
          ctx.strokeStyle = bNear
            ? `rgba(${ACCENT},${(t * 0.32).toFixed(3)})`
            : `rgba(${INK},${(t * 0.14).toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
      for (const p of pts) {
        const nearPointer =
          pointer.active && Math.hypot(p.x - pointer.x, p.y - pointer.y) < 115;
        ctx.fillStyle = nearPointer
          ? `rgba(${ACCENT},0.85)`
          : `rgba(${INK},0.45)`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, 6.2832);
        ctx.fill();
      }
    }

    function frame() {
      if (!running) return;
      step();
      draw();
      raf = requestAnimationFrame(frame);
    }

    function start() {
      if (running || reduced) return;
      running = true;
      raf = requestAnimationFrame(frame);
    }

    function stop() {
      running = false;
      cancelAnimationFrame(raf);
    }

    resize();
    addEventListener("resize", resize);

    addEventListener(
      "pointermove",
      (e) => {
        const r = canvas.getBoundingClientRect();
        pointer.x = e.clientX - r.left;
        pointer.y = e.clientY - r.top;
        pointer.active = true;
      },
      { passive: true }
    );
    addEventListener("pointerleave", () => {
      pointer.active = false;
    });

    if (reduced) {
      step();
      draw();
    } else {
      new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting) start();
        else stop();
      }).observe(canvas);
      document.addEventListener("visibilitychange", () => {
        if (document.hidden) stop();
        else if (canvas.getBoundingClientRect().bottom > 0) start();
      });
      start();
    }
  }
}
