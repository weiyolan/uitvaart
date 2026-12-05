import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { draftMode } from "next/headers";
import { VisualEditing } from "next-sanity/visual-editing";
import { SanityLive, sanityFetch } from "@/sanity/lib/live";
import { SETTINGS_SEO_QUERY } from "@/sanity/lib/queries";
import { LOCALE_IDS, isLocale } from "@/lib/i18n";
import { OG_LOCALE, SITE_NAME } from "@/lib/seo";
import { TransitionCurtain } from "@/components/entry/TransitionCurtain";

type LayoutProps = {
  children: React.ReactNode;
  params: Promise<{ lang: string }>;
};

export function generateStaticParams() {
  return LOCALE_IDS.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: LayoutProps): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const { data } = await sanityFetch({
    query: SETTINGS_SEO_QUERY,
    params: { lang },
    stega: false,
  });
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  /* Search-console ownership tags, set as Netlify env vars (build time):
     GOOGLE_SITE_VERIFICATION = the content of google-site-verification,
     BING_SITE_VERIFICATION = the content of msvalidate.01 (Bing Webmaster Tools). */
  const google = process.env.GOOGLE_SITE_VERIFICATION;
  const bing = process.env.BING_SITE_VERIFICATION;
  return {
    metadataBase: new URL(siteUrl),
    title: data?.title ?? SITE_NAME,
    description: data?.description || undefined,
    applicationName: SITE_NAME,
    authors: [{ name: SITE_NAME, url: siteUrl }],
    creator: SITE_NAME,
    publisher: SITE_NAME,
    formatDetection: { telephone: false, email: false, address: false },
    /* Defaults for pages without their own (pages replace these wholesale). */
    openGraph: { siteName: SITE_NAME, locale: OG_LOCALE[lang], type: "website" },
    twitter: { card: "summary_large_image" },
    /* Let Google show large photo previews and full snippets. */
    robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 } },
    verification: google || bing ? { google: google || undefined, other: bing ? { "msvalidate.01": bing } : undefined } : undefined,
  };
}

/* Sets the stored theme before paint so dark mode never flashes: the private
   site's on <html>, the corporate site's on .corp and the artist chapter's on .artist as soon as they are parsed. */
const NO_FLASH_THEME = `try{if(localStorage.getItem('mw-theme')==='nacht')document.documentElement.setAttribute('data-theme','nacht');var m=localStorage.getItem('mw6-mode');if(m){var o=new MutationObserver(function(){var c=document.querySelector('.corp');if(c){c.dataset.mode=m;o.disconnect()}});o.observe(document.documentElement,{childList:true,subtree:true});addEventListener('DOMContentLoaded',function(){o.disconnect()})}if(/^\\/[a-z]{2}\\/artist(\\/|$)/.test(location.pathname)){var a=localStorage.getItem('mw-artist-mode');var d=a?a==='dark':matchMedia('(prefers-color-scheme:dark)').matches;var q=new MutationObserver(function(){var r=document.querySelector('.artist');if(r){r.dataset.mode=d?'dark':'light';q.disconnect()}});q.observe(document.documentElement,{childList:true,subtree:true});addEventListener('DOMContentLoaded',function(){q.disconnect()})}}catch(e){}`;

/* Shared shell for the switcher, the private site and the corporate site.
   Fonts, stylesheets and smooth scroll live in each site's own layout. */
export default async function RootLayout({ children, params }: LayoutProps) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return (
    <html lang={lang} data-motion="on" suppressHydrationWarning>
      <body style={{ margin: 0 }}>
        <script dangerouslySetInnerHTML={{ __html: NO_FLASH_THEME }} />
        <TransitionCurtain>{children}</TransitionCurtain>
        <SanityLive />
        {(await draftMode()).isEnabled && <VisualEditing />}
      </body>
    </html>
  );
}
