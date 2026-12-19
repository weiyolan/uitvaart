"use client";
/* Footer of the private site: the homepage and every service page (one
   component; only the last page link differs). Contact + legal lines come
   from Bedrijfsgegevens via contactInfo (lib/business.ts). */
import Link from "next/link";
import type { Locale } from "@/lib/i18n";
import type { BusinessInfo, SiteFoot, SiteNav } from "@/lib/site-types";
import { corporatePath, servicePath } from "@/lib/routes";
import { CORPORATE_LINK_LABEL } from "@/lib/entry-content";
import { contactInfo } from "@/lib/business";

// Web-design credit (ywdesign.co has the same three locales).
const CREDIT: Record<Locale, string> = { nl: "Website door", en: "Site by", fr: "Site par" };

export function Footer({
  lang,
  nav,
  foot,
  business,
  last,
}: {
  lang: Locale;
  nav: Pick<SiteNav, "uitvaart" | "portret" | "huwelijk">;
  foot: SiteFoot;
  business: BusinessInfo;
  /** Last link of the page column: "#traject" on the homepage, back to the homepage on a service page. */
  last: { href: string; label: string; route?: boolean };
}) {
  const ct = contactInfo(business);
  return (
    <footer className="foot">
      <div className="wrap">
        <div className="foot-top">
          <div>
            <div className="foot-mark">
              Milo
              <br />
              Weiler
            </div>
            <p style={{ color: "var(--ink-faint)", margin: "18px 0 0", fontSize: 13, letterSpacing: "0.04em" }}>{foot.tagline}</p>
          </div>
          <div className="foot-cols">
            <div className="foot-col">
              <h4>{foot.navTitle}</h4>
              <a href={servicePath(lang, "uitvaart")}>{nav.uitvaart}</a>
              <a href={servicePath(lang, "portret")}>{nav.portret}</a>
              <a href={servicePath(lang, "huwelijk")}>{nav.huwelijk}</a>
              <a href={corporatePath(lang)}>{CORPORATE_LINK_LABEL[lang]}</a>
              {last.route ? <Link href={last.href}>{last.label}</Link> : <a href={last.href}>{last.label}</a>}
            </div>
            <div className="foot-col">
              <h4>{foot.contactTitle}</h4>
              {ct.tel && <a href={`tel:${ct.tel}`}>{ct.telDisplay}</a>}
              {ct.mail && <a href={`mailto:${ct.mail}`}>{ct.mail}</a>}
              {ct.instagram && (
                <a href={ct.instagram.url} target="_blank" rel="noreferrer">
                  {ct.instagram.handle}
                </a>
              )}
              {ct.address && <p>{ct.address}</p>}
            </div>
            <div className="foot-col">
              <h4>{foot.legalTitle}</h4>
              {foot.legal.map((l, i) => (
                <p key={i}>{l}</p>
              ))}
            </div>
          </div>
        </div>
        <div className="foot-bottom">
          <span>{foot.rights}</span>
          <span>{foot.made}</span>
          <span>
            {CREDIT[lang]}{" "}
            <a href={`https://ywdesign.co/${lang}`} style={{ color: "inherit", textDecoration: "underline" }}>
              ywdesign.co
            </a>
          </span>
        </div>
      </div>
    </footer>
  );
}
