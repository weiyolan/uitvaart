import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { draftMode } from "next/headers";
import { VisualEditing } from "next-sanity/visual-editing";
import { SanityLive, sanityFetch } from "@/sanity/lib/live";
import { SETTINGS_SEO_QUERY } from "@/sanity/lib/queries";
import { LOCALE_IDS, isLocale } from "@/lib/i18n";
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
  return {
    metadataBase: new URL(siteUrl),
    title: data?.title ?? "Milo Weiler",
    description: data?.description || undefined,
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
