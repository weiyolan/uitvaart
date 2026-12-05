"use client";
/* Port of the old LangSwitch: keeps the current path, switches the language prefix (Dutch has none). */
import React from "react";
import { usePathname } from "next/navigation";
import { useAppContext } from "../context/ArtistApp";
import { switchLangPath } from "@/lib/routes";

const ORDER = ["en", "nl", "fr"] as const;

export default function LangSwitch({ className = "", ...props }: React.ComponentPropsWithoutRef<"div">) {
  const { locale: active, t } = useAppContext();
  const path = usePathname();
  const labels = { en: t.langEn, nl: t.langNl, fr: t.langFr };

  return (
    <div className={`flex items-center gap-2 font-mono select-none ${className}`} {...props}>
      {ORDER.map((code, i) => (
        <React.Fragment key={code}>
          {i > 0 && (
            <span aria-hidden="true" className="text-foreground/50">
              |
            </span>
          )}
          {code === active ? (
            <span className="text-foreground" aria-current="true" lang={code} title={labels[code]}>
              {code.toUpperCase()}
            </span>
          ) : (
            // Plain <a>: a language switch is a full navigation (the locale layout re-renders from scratch).
            <a href={switchLangPath(path, code)} hrefLang={code} lang={code} title={labels[code]} className="text-foreground/70 hover:text-foreground transition-colors">
              {code.toUpperCase()}
            </a>
          )}
        </React.Fragment>
      ))}
    </div>
  );
}
