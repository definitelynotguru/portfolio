document.addEventListener("DOMContentLoaded", () => {
  const btn = document.getElementById("themeToggle");
  if (!btn) return;

  const SCAN_MS = 420;
  const SCAN_EASE = "cubic-bezier(0.77, 0, 0.175, 1)";

  const applyTheme = (next) => {
    document.documentElement.setAttribute("data-theme", next);
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) meta.setAttribute("content", next);
    try {
      localStorage.setItem("theme", next);
    } catch (_) {}
    btn.setAttribute("aria-pressed", String(next === "light"));
  };

  btn.setAttribute(
    "aria-pressed",
    String(
      (document.documentElement.getAttribute("data-theme") || "dark") ===
        "light"
    )
  );

  btn.addEventListener("click", () => {
    const current =
      document.documentElement.getAttribute("data-theme") || "dark";
    const next = current === "dark" ? "light" : "dark";

    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || typeof document.startViewTransition !== "function") {
      applyTheme(next);
      return;
    }

    document.documentElement.classList.add("theme-wipe");

    let transition;
    try {
      transition = document.startViewTransition(() => applyTheme(next));
    } catch (_) {
      document.documentElement.classList.remove("theme-wipe");
      applyTheme(next);
      return;
    }

    const toLight = next === "light";
    const clipFrames = toLight
      ? ["inset(0 0 100% 0)", "inset(0 0 0 0)"]
      : ["inset(100% 0 0 0)", "inset(0 0 0 0)"];
    const beamFrames = toLight
      ? [
          { transform: "translateY(0)", opacity: 1, offset: 0 },
          { transform: "translateY(96vh)", opacity: 1, offset: 0.96 },
          { transform: "translateY(100vh)", opacity: 0, offset: 1 },
        ]
      : [
          { transform: "translateY(100vh)", opacity: 1, offset: 0 },
          { transform: "translateY(4vh)", opacity: 1, offset: 0.96 },
          { transform: "translateY(0)", opacity: 0, offset: 1 },
        ];

    transition.ready
      .then(() => {
        document.documentElement.animate(
          { clipPath: clipFrames },
          {
            duration: SCAN_MS,
            easing: SCAN_EASE,
            pseudoElement: "::view-transition-new(root)",
          }
        );

        document.documentElement.animate(beamFrames, {
          duration: SCAN_MS,
          easing: SCAN_EASE,
          pseudoElement: "::view-transition-new(theme-beam)",
        });
      })
      .catch(() => {});

    transition.finished
      .catch(() => {})
      .finally(() => {
        document.documentElement.classList.remove("theme-wipe");
      });
  });
});
