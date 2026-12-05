import { SITE_URL } from "@/lib/jsonld";
import { artistPath, artistProjectPath, corporateCasePath, corporatePath, entryPath, homePath, servicePath } from "@/lib/routes";
import { loadSiteIndex } from "@/lib/site-index";

/* /llms.txt (llmstxt.org): a plain-Markdown map of the site for AI assistants,
   built from the same published Sanity content as the sitemap. English URLs;
   every page also exists in Dutch (/nl, default) and French (/fr). */
export const dynamic = "force-static";

export async function GET() {
  const d = await loadSiteIndex();
  const u = (p: string) => `${SITE_URL}${p}`;
  const line = (title: string, url: string, note?: string | null) => `- [${title}](${url})${note ? `: ${note}` : ""}`;

  const services = (d?.services ?? []).flatMap((s) => (s.slug ? [line(s.name || s.slug, u(servicePath("en", s.slug)))] : []));
  const cases = (d?.cases ?? []).flatMap((c) =>
    c.slug ? [line([c.client, c.title].filter(Boolean).join(" · ") || c.slug, u(corporateCasePath("en", c.slug)))] : [],
  );
  const projects = (d?.projects ?? []).flatMap((p) => (p.slug ? [line(p.title || p.slug, u(artistProjectPath("en", p.slug)), p.discipline)] : []));

  const body = [
    "# Milo Weiler",
    "",
    "> Analogue photographer based in Antwerp & Brussels (Belgium). Three practices under one name: private photography (funerals, portraits, weddings), corporate & event photography, and artistic / film-set photography.",
    "",
    "The site is available in Dutch (default, /nl), English (/en) and French (/fr). Bookings and questions go through the contact form on each site.",
    "",
    "## Main pages",
    line("Start", u(entryPath("en")), "choose between the private, artist and corporate websites"),
    line("Private photography", u(homePath("en")), "funeral, portrait and wedding photography with an analogue, documentary approach"),
    line("Corporate & event photography", u(corporatePath("en")), "conferences, events, brand and team photography in Brussels, Antwerp and across Europe"),
    line("Artist portfolio", u(artistPath("en")), "film-set, music-video and personal photography projects"),
    ...(services.length ? ["", "## Private services", ...services] : []),
    ...(cases.length ? ["", "## Corporate work", ...cases] : []),
    ...(projects.length ? ["", "## Artist projects", ...projects] : []),
    "",
    "## Optional",
    line("Sitemap", u("/sitemap.xml"), "every page in every language"),
    "",
  ].join("\n");

  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
