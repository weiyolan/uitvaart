"use client";

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import staticContent from "@/lib/corporate-content.json";
import { SiteArrived } from "@/components/entry/TransitionCurtain";
import type { CorporateOverrides } from "./content";
import { DEFAULT_CONTACT, type ContactDetails } from "./contact";

export type CorporateData = typeof staticContent & { CT: ContactDetails };

/* Hosts the corporate page: server-rendered markup as children, behaviour from
   the engine. The engine mutates the DOM it is given, so this component never
   re-renders it; new content remounts the engine with the new data. The mount
   is deferred one tick so React's dev double-effect never mounts twice. */
export function CorporateApp({ overrides, children }: { overrides: CorporateOverrides; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const json = JSON.stringify(overrides);
  const data = useMemo<CorporateData>(() => {
    const o = JSON.parse(json) as CorporateOverrides;
    return {
      ...staticContent,
      CT: DEFAULT_CONTACT,
      ...o,
      IMG: { ...staticContent.IMG, ...o.IMG },
      IMGD: { ...staticContent.IMGD, ...o.IMGD },
    } as CorporateData;
  }, [json]);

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
