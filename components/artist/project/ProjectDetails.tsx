"use client";
/* "About this project", after the photos: the description clamped to 3 lines + Read more
   (the full text is always in the HTML), then the credits as a compact museum label. */
import { useLayoutEffect, useRef, useState } from "react";
import { useAppContext } from "../context/ArtistApp";

type Credits = {
  date?: string | null;
  location?: string;
  album?: string | null;
  directed?: string[] | null;
  produced?: string[] | null;
  designed?: string[] | null;
  created?: string[] | null;
  developed?: string[] | null;
  commissioned?: string[] | null;
  artist?: string[] | null;
};

export default function ProjectDetails({ credits, description }: { credits: Credits; description: string }) {
  const { t } = useAppContext();
  const c = credits;
  const has = (a?: string[] | null): a is string[] => !!a && a.length > 0;
  const list = (a: string[]) => (a.length === 1 ? a[0] : a.slice(0, -1).join(", ") + t.projectAnd + a[a.length - 1]);
  const rows: [string, string][] = [
    c.date ? [t.projectYear, c.date.slice(0, 4)] : null,
    c.location ? [t.projectLocation, c.location] : null,
    c.album ? [t.projectAlbum, c.album] : null,
    has(c.directed) ? [t.projectDirected, list(c.directed)] : null,
    has(c.produced) ? [t.projectProduced, list(c.produced)] : null,
    has(c.designed) ? [t.projectDesigned, list(c.designed)] : null,
    has(c.created) ? [t.projectCreated, list(c.created)] : null,
    has(c.developed) ? [t.projectDeveloped, list(c.developed)] : null,
    has(c.commissioned) ? [t.projectCommissioned, list(c.commissioned)] : null,
    has(c.artist) ? [c.artist.length > 1 ? t.projectArtists : t.projectArtist, list(c.artist)] : null,
  ].filter(Boolean) as [string, string][];

  if (!description && rows.length === 0) return null;
  return (
    <section aria-labelledby="aw-about" className="w-full max-w-3xl mx-auto px-5 md:px-6 pt-14 md:pt-24 pb-6">
      <h2 id="aw-about" className="font-mono text-[11px] uppercase tracking-[0.22em] text-foreground/55">
        {t.projectAbout}
      </h2>
      {description ? <Description text={description} /> : null}
      {rows.length > 0 && (
        <dl className="mt-10 border-t border-foreground/15">
          {rows.map(([k, v]) => (
            <div key={k} className="flex items-baseline justify-between gap-6 py-3 border-b border-foreground/15">
              <dt className="shrink-0 font-mono text-[11px] uppercase tracking-[0.16em] text-foreground/55">{k}</dt>
              <dd className="font-sans text-sm text-right">{v}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}

function Description({ text }: { text: string }) {
  const { t } = useAppContext();
  const ref = useRef<HTMLParagraphElement>(null);
  const [open, setOpen] = useState(false);
  const [overflows, setOverflows] = useState(false);
  // Only offer "Read more" when the clamp actually hides text.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || open) return;
    const check = () => setOverflows(el.scrollHeight > el.clientHeight + 1);
    check();
    const ro = new ResizeObserver(check);
    ro.observe(el);
    return () => ro.disconnect();
  }, [open]);
  return (
    <div className="mt-5">
      <p ref={ref} id="aw-about-text" className={`font-serif text-lg md:text-xl leading-relaxed whitespace-pre-wrap text-foreground/90 ${open ? "" : "line-clamp-3"}`}>
        {text}
      </p>
      {(overflows || open) && (
        <button
          type="button"
          aria-expanded={open}
          aria-controls="aw-about-text"
          onClick={() => setOpen((o) => !o)}
          className="mt-3 font-mono text-[11px] uppercase tracking-[0.18em] text-foreground/70 hover:text-foreground underline-offset-4 hover:underline focus:outline-hidden focus-visible:underline"
        >
          {open ? t.projectReadLess : t.projectReadMore}
        </button>
      )}
    </div>
  );
}
