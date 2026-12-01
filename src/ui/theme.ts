// Owner: Person B. Light/dark theme. The page follows the system setting until the viewer picks a
// theme with the toggle; that choice is remembered in this browser only. An inline script in
// index.html applies the theme before the first paint, so there is no flash of the wrong theme.

export type Theme = "light" | "dark";

export const THEME_KEY = "basic-snake:theme";

/** The viewer's saved choice, or null if they never picked one (or storage is blocked). */
export function savedTheme(storage: Pick<Storage, "getItem"> | null): Theme | null {
  try {
    const v = storage?.getItem(THEME_KEY);
    return v === "light" || v === "dark" ? v : null;
  } catch {
    return null;
  }
}

/** Which theme to show: the saved choice wins, otherwise the system setting. */
export function pickTheme(saved: Theme | null, systemPrefersLight: boolean): Theme {
  return saved ?? (systemPrefersLight ? "light" : "dark");
}

export const otherTheme = (t: Theme): Theme => (t === "light" ? "dark" : "light");

/** Wires up the toggle button. */
export function setupThemeToggle(button: HTMLButtonElement): void {
  const root = document.documentElement;
  const system = matchMedia("(prefers-color-scheme: light)");
  const store = (() => {
    try {
      return localStorage;
    } catch {
      return null;
    }
  })();

  // The theme we're showing or switching to. Kept here, not read back from the page: the animated
  // switch updates the page a moment later, and a second quick click must see the first one.
  let theme: Theme = pickTheme(savedTheme(store), system.matches);
  let animating: { skipTransition(): void } | null = null;

  function apply(t: Theme): void {
    root.dataset.theme = t;
    const next = otherTheme(t);
    button.setAttribute("aria-label", `Switch to ${next} theme`);
    button.title = `Switch to ${next} theme`;
    button.dataset.theme = t;
  }

  apply(theme);

  // Follow the system while the viewer hasn't chosen.
  system.addEventListener("change", (e) => {
    if (savedTheme(store) !== null) return;
    theme = e.matches ? "light" : "dark";
    apply(theme);
  });

  button.addEventListener("click", () => {
    theme = otherTheme(theme);
    const target = theme;
    try {
      store?.setItem(THEME_KEY, target);
    } catch {
      /* not remembered, still switches */
    }

    // A click during a running switch finishes it at once, then starts the new one.
    animating?.skipTransition();
    animating = null;

    type Transition = { ready: Promise<void>; finished: Promise<void>; skipTransition(): void };
    const doc = document as Document & { startViewTransition?: (cb: () => void) => Transition };
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!doc.startViewTransition || reduced) {
      apply(target);
      return;
    }

    // The new theme spreads out from the button as a growing circle.
    const r = button.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const transition = doc.startViewTransition(() => apply(target));
    animating = transition;
    transition.finished.finally(() => {
      if (animating === transition) animating = null;
    }).catch(() => {});
    transition.ready
      .then(() => {
        root.animate(
          { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
          { duration: 520, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)", pseudoElement: "::view-transition-new(root)" },
        );
      })
      .catch(() => {});
  });
}
