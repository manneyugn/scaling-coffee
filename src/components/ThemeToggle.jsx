import { useEffect } from "react";

const KEY = "scaler-theme";
const stored = () => {
  try { return localStorage.getItem(KEY); } catch { return null; }
};
const systemDark = () => matchMedia("(prefers-color-scheme: dark)").matches;

const apply = (theme) => { if (theme) document.documentElement.dataset.theme = theme; };

export function useStoredTheme() {
  useEffect(() => apply(stored()), []);
}

export default function ThemeToggle() {
  const flip = () => {
    const current = document.documentElement.dataset.theme || (systemDark() ? "dark" : "light");
    const next = current === "dark" ? "light" : "dark";
    try { localStorage.setItem(KEY, next); } catch { /* the choice lasts this visit */ }
    apply(next);
  };
  return (
    <button className="round" onClick={flip} aria-label="Switch between light and dark">
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
        <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="2" />
        <path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor" />
      </svg>
    </button>
  );
}
