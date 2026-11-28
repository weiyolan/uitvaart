"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import staticContent from "@/lib/corporate-content.json";
import { SiteArrived } from "@/components/entry/TransitionCurtain";

export type CorporateData = typeof staticContent;


/* Hosts the corporate page: server-rendered markup as children, behaviour from
   the engine. The engine mutates the DOM it is given, so this component never
   re-renders it; new content remounts it through `key` in the page. The mount
   is deferred one tick so React's dev double-effect never mounts twice. */
export function CorporateApp({ data = staticContent, children }: { data?: CorporateData; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  // Stored light/dark before paint on client navigation (first loads: the [lang] layout script).
  useLayoutEffect(() => {
    try {
      const m = localStorage.getItem("mw6-mode");
      if (m && ref.current) ref.current.dataset.mode = m;
    } catch {}
  }, []);
  useEffect(() => {
    let dispose: (() => void) | undefined;
    let cancelled = false;
    const t = setTimeout(() => {
      import("./engine").then(({ mount }) => {
        if (!cancelled && ref.current) dispose = mount(ref.current, data);
      });
    });
    return () => {
      cancelled = true;
      clearTimeout(t);
      dispose?.();
    };
  }, [data]);
  return (
    <div ref={ref} className="corp" data-mode="light" suppressHydrationWarning>
      <SiteArrived site="corporate" />
      {children}
    </div>
  );
}
