/* Port of old src/utils/a11y.js. */
import type { KeyboardEvent, MouseEvent } from "react";

const OPEN: Record<string, string> = { en: "Open photo", fr: "Ouvrir la photo", nl: "Open foto" };

export function photoButtonProps({ onClick, locale = "en", index, alt }: { onClick?: (e: MouseEvent | KeyboardEvent) => void; locale?: string; index: number; alt?: string }) {
  if (!onClick) return {};
  return {
    role: "button",
    tabIndex: 0,
    "aria-label": `${OPEN[locale] || OPEN.en} ${index}${alt ? `: ${alt}` : ""}`,
    onClick,
    onKeyDown: (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        onClick(e);
      }
    },
  };
}

/** Readable image file names for Google Images (Sanity CDN "vanity" names). */
export function imageVanityName(...parts: (string | number | undefined | null | false)[]) {
  return parts
    .filter(Boolean)
    .join("-")
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 90);
}

export function withVanity(url: string, name?: string) {
  if (!url || !name || !url.includes("cdn.sanity.io/images/")) return url;
  const [base, query] = url.split("?");
  if (/\.[a-z0-9]+\/[^/]+$/i.test(base.split("/images/")[1] || "")) return url;
  const ext = (base.match(/\.([a-z0-9]+)$/i) || [, "jpg"])[1];
  return `${base}/${name}.${ext}${query ? `?${query}` : ""}`;
}
