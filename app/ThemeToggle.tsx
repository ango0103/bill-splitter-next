"use client";

import { THEME_KEY } from "@/lib/theme";

export default function ThemeToggle() {
  const toggle = () => {
    const root = document.documentElement;
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    root.dataset.theme = next;
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      /* storage unavailable: theme still changes for this visit */
    }
  };

  // Both labels render; CSS shows the one that matches the current theme,
  // so server and client markup always agree.
  return (
    <button className="theme-toggle" onClick={toggle} aria-label="Toggle dark mode">
      <span className="to-dark">☾ Dark</span>
      <span className="to-light">☀ Light</span>
    </button>
  );
}
