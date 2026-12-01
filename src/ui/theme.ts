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

  const current = (): Theme => (root.dataset.theme === "light" ? "light" : "dark");

  function apply(theme: Theme): void {
    root.dataset.theme = theme;
    const next = otherTheme(theme);
    button.setAttribute("aria-label", `Switch to ${next} theme`);
    button.title = `Switch to ${next} theme`;
    button.dataset.theme = theme;
  }

  apply(pickTheme(savedTheme(store), system.matches));

  // Follow the system while the viewer hasn't chosen.
  system.addEventListener("change", (e) => {
    if (savedTheme(store) === null) apply(e.matches ? "light" : "dark");
  });

  button.addEventListener("click", () => {
    const next = otherTheme(current());
    try {
      store?.setItem(THEME_KEY, next);
    } catch {
      /* not remembered, still switches */
    }

    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const doc = document as Document & { startViewTransition?: (cb: () => void) => { ready: Promise<void> } };
    if (!doc.startViewTransition || reduced) {
      apply(next);
      return;
    }

    // The new theme spreads out from the button as a growing circle.
    const r = button.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const transition = doc.startViewTransition(() => apply(next));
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
