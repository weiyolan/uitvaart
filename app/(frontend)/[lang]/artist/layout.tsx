import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n";
import { SiteArrived } from "@/components/entry/TransitionCurtain";
import { ArtistShell } from "@/components/artist/shell/ArtistShell";
import { artistFonts } from "@/components/artist/fonts";
import "@/components/artist/styles/artist.css";
import { loadShell } from "./load";

/* The artist chapter = the old miloweiler.com portfolio, 1:1, scoped under .artist. */
export default async function ArtistLayout({ children, params }: { children: React.ReactNode; params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const shell = await loadShell(lang);
  return (
    <div className={`artist ${artistFonts}`} data-mode="light" suppressHydrationWarning>
      <SiteArrived site="artist" />
      <ArtistShell locale={lang} categories={shell?.categories ?? []} businessInfo={shell?.business ?? {}}>
        {children}
      </ArtistShell>
    </div>
  );
}
