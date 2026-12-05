"use client";
/* First Tab stop on every page: jumps keyboard users past the menu to the page's <main>. */
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { useAppContext } from "../context/ArtistApp";

export default function SkipLink() {
  const { t } = useAppContext();
  const path = usePathname();
  // Give each page's <main> the skip target id (pages don't need to set it themselves).
  useEffect(() => {
    const main = document.querySelector(".artist main");
    if (!main) return;
    if (!main.id) main.id = "main";
    if (!main.hasAttribute("tabindex")) main.setAttribute("tabindex", "-1");
  }, [path]);
  return (
    <a href="#main" className="skip-link">
      {t.skipLink}
    </a>
  );
}
