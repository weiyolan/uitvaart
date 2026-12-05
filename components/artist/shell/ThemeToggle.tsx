"use client";
/* Port of the old ThemeToggle: stores the mode in localStorage and sets data-mode on the .artist element
   (old: localStorage.theme + html.dark). The icons switch through the `dark:` variant. */
import { useEffect, useState } from "react";
import { useAppContext } from "../context/ArtistApp";

export const MODE_KEY = "mw-artist-mode";

export default function ThemeToggle() {
  const { t } = useAppContext();
  const [mounted, setMounted] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- mount flag, like the old component
  useEffect(() => setMounted(true), []);

  const toggle = () => {
    const root = document.querySelector<HTMLElement>(".artist");
    if (!root) return;
    const dark = root.dataset.mode !== "dark";
    root.dataset.mode = dark ? "dark" : "light";
    try {
      localStorage.setItem(MODE_KEY, dark ? "dark" : "light");
    } catch {}
  };

  if (!mounted) return null;

  return (
    <button onClick={toggle} aria-label={t.themeToggle} className="text-foreground font-mono text-sm transition-opacity hover:opacity-70">
      <svg className="hidden dark:block w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="5" />
        <line x1="12" y1="1" x2="12" y2="3" />
        <line x1="12" y1="21" x2="12" y2="23" />
        <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
        <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
        <line x1="1" y1="12" x2="3" y2="12" />
        <line x1="21" y1="12" x2="23" y2="12" />
        <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
        <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
      </svg>
      <svg className="block dark:hidden w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
      </svg>
    </button>
  );
}
