"use client";
/* Port of the old Footer2.jsx. Pages render it themselves (like the old pages did). Legal / contact-page
   links are dropped; contact data comes from businessInfo (Sanity). */
import Link from "next/link";
import type { CSSProperties } from "react";
import { usePathname } from "next/navigation";
import { useAppContext } from "../context/ArtistApp";
import Layout from "../Layout";
import SubTitle from "./SubTitle";
import ThemeToggle from "./ThemeToggle";

type Item = { text: string; link?: string; ext?: boolean; disabled?: boolean };

// Google "G" mark (official 4-colour logo) so the link is recognisable at a glance.
function GoogleG({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

export default function Footer({
  style,
  className,
}: {
  style?: CSSProperties;
  className?: string;
  /* kept for the old call sites; the footer never animated */
  noMotion?: boolean;
  noMargin?: boolean;
  setFooterHeight?: (n: number) => void;
  setFooterNormalHeight?: (n: number) => void;
}) {
  const { isMobile: mobile, businessInfo, categories, categoryShortLabels, href, t } = useAppContext();

  const phoneRaw = (businessInfo?.phone || "").replace(/\s/g, "");
  const contactItems: Item[] = [
    phoneRaw && { text: t.footerCall, link: `tel:${phoneRaw}`, ext: true },
    businessInfo?.email && { text: businessInfo.email, link: `mailto:${businessInfo.email}`, ext: true },
    businessInfo?.address && { text: businessInfo.address, disabled: true },
    businessInfo?.vat && { text: `${t.footerVat} ${businessInfo.vat}`, disabled: true },
  ].filter(Boolean) as Item[];

  const socialItems: Item[] = [businessInfo?.socialInstagram && { text: "Instagram", ext: true, link: businessInfo.socialInstagram }].filter(Boolean) as Item[];

  const portfolioItems: Item[] = categories
    .filter((c) => c.slug)
    .map((c) => ({ text: categoryShortLabels?.[c.slug!] || c.slug!, link: href(`/${c.slug}`) }));

  return (
    <Layout style={{ ...style }} className="relative bg-linear-to-b from-surface text-foreground pt-12 mt-12 md:mt-24 to-surface force-dark">
      <section className={`relative lg:px-16 xl:px-24  max-w-7xl  px-4 pb-2  w-full mx-auto ${className ?? ""}`}>
        <div className="flex flex-col sm:flex-row  items-center sm:items-start justify-between max-w-6xl mx-auto">
          <Links mobile={mobile} title={t.footerPortfolio} list={portfolioItems} />
          {socialItems.length > 0 && <Links mobile={mobile} title={t.footerSocials} list={socialItems} />}
          {contactItems.length > 0 && <Links mobile={mobile} title={t.footerContact} list={contactItems} />}
        </div>

        <div className="flex justify-center items-center mt-4 gap-3 mb-1">
          <LanguageSwitch />
          <span aria-hidden="true" className="text-foreground/50">
            |
          </span>
          <ThemeToggle />
        </div>

        {businessInfo?.googleReviewUrl && (
          <div className="flex justify-center mt-3">
            <a
              href={businessInfo.googleReviewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 whitespace-nowrap font-mono font-extralight text-xs text-foreground border border-foreground/40 rounded-full px-3 py-1 duration-200 hover:border-foreground focus:outline-hidden focus-visible:border-foreground"
            >
              <GoogleG className="w-3.5 h-3.5 shrink-0" />
              {t.footerReview}
            </a>
          </div>
        )}

        <div role="presentation" className="w-full text-xs text-center mt-4 text-foreground font-thin font-mono">
          <ul role="presentation" className="inline-flex flex-wrap justify-center">
            <li>{t.footerRights}</li>
            <li className="pl-1 ">
              | {t.footerPoweredBy}{" "}
              <a className="underline" href="https://www.ywdesign.co" rel="noopener noreferrer">
                ywdesign.co
              </a>
            </li>
          </ul>
        </div>
      </section>
    </Layout>
  );
}

function Links({ title, list, mobile }: { title: string; list: Item[]; mobile: boolean }) {
  return (
    <div className="text-center sm:text-left ">
      <SubTitle small noMargin className="pt-4 font-sans md:text-left text-center text-foreground" left={!mobile} mainTitle={title} />
      <List mobile={mobile} list={list} />
    </div>
  );
}

function List({ list, mobile }: { list: Item[]; mobile: boolean }) {
  return (
    <ul className="font-sans flex flex-wrap sm:flex-col sm:flex-nowrap justify-center gap-x-2 ">
      {list.map((item, i) => {
        const suffix = mobile && i < list.length - 1 ? " |" : "";
        if (item.ext) {
          return (
            <li key={i} className="text-foreground font-mono font-extralight whitespace-nowrap text-sm sm:text-sm  ">
              <a
                href={item.link}
                target={item.link?.startsWith("http") ? "_blank" : undefined}
                className="focus:outline-hidden cursor-pointer focus-within:scale-110 duration-200 border border-transparent focus-within:border-b-foreground hover:border-b-foreground "
                rel="noopener noreferrer"
              >
                {item.text}
                {suffix}
              </a>
            </li>
          );
        }
        return (
          <li key={i} className="text-foreground font-mono font-extralight whitespace-nowrap text-sm sm:text-sm ">
            {item.disabled ? (
              <>
                {item.text}
                {suffix}
              </>
            ) : (
              <Link className="focus:outline-hidden focus-within:scale-110 duration-200 border border-transparent focus-within:border-b-foreground hover:border-b-foreground  " href={item.link!}>
                {item.text}
                {suffix}
              </Link>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function LanguageSwitch() {
  const { locale } = useAppContext();
  const path = usePathname();
  const rest = path.replace(/^\/[a-z]{2}(?=\/|$)/, "");
  return (
    <div className="flex items-center gap-2 font-mono text-sm text-foreground">
      {(["en", "nl", "fr"] as const).map((loc, i) => (
        <span key={loc} className="flex items-center gap-2">
          {i > 0 && (
            <span aria-hidden="true" className="text-foreground/50">
              |
            </span>
          )}
          <a href={`/${loc}${rest}`} hrefLang={loc} lang={loc} className={`transition-opacity duration-200 hover:opacity-100 ${loc === locale ? "font-semibold opacity-100" : "font-extralight opacity-75"}`}>
            {loc.toUpperCase()}
          </a>
        </span>
      ))}
    </div>
  );
}
