import { client } from "@/sanity/lib/client";
import { token } from "@/sanity/lib/token";

/* "Site bijwerken" in the Studio (sanity/components/DeployCard.tsx) → Netlify build hook.
   Auth without a secret in the browser: the Studio, logged in as the editor, first
   creates a private `deploy.<uuid>` document (ids with a dot are never public), then
   posts its id here. We only call the hook if that document exists and is fresh.
   NETLIFY_BUILD_HOOK_URL: Netlify → Site configuration → Build & deploy → Build hooks.
   Server-side only; never NEXT_PUBLIC_. */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_AGE_MS = 2 * 60 * 1000;

export async function POST(req: Request) {
  const hook = process.env.NETLIFY_BUILD_HOOK_URL;
  if (!hook) return Response.json({ error: "NETLIFY_BUILD_HOOK_URL is niet ingesteld op Netlify." }, { status: 501 });

  const { id } = (await req.json().catch(() => ({}))) as { id?: unknown };
  if (typeof id !== "string" || !/^deploy\.[\w-]{8,}$/.test(id)) return Response.json({ error: "Ongeldige aanvraag." }, { status: 400 });

  let doc: { _createdAt: string } | null;
  try {
    doc = await client
      .withConfig({ token, useCdn: false, perspective: "raw", stega: false })
      .fetch(`*[_id == $id && _type == "deployRequest"][0]{_createdAt}`, { id });
  } catch (e) {
    return Response.json({ error: `Sanity niet bereikbaar (${(e as Error).message}). Controleer SANITY_API_READ_TOKEN.` }, { status: 500 });
  }
  if (!doc || Date.now() - Date.parse(doc._createdAt) > MAX_AGE_MS) return Response.json({ error: "Aanvraag niet gevonden of verlopen." }, { status: 403 });

  const res = await fetch(hook, { method: "POST", body: "{}", headers: { "content-type": "application/json" } });
  if (!res.ok) return Response.json({ error: `Netlify antwoordde ${res.status}.` }, { status: 502 });
  return Response.json({ ok: true });
}
