/* Corporate photo port: old studio (erjr84ua, READ ONLY) → corporateCases in the new studio (daxfkv44).
 *
 *   npm run migrate:corporate-photos              dry run (default): which cases get how many photos
 *   npm run migrate:corporate-photos -- --apply   upload the photos + fill the empty cases
 *
 * Only cases WITHOUT photos are filled (matched via CORPORATE_MATCH): photos = old mainImage + otherImages
 * in order, cover = old mainImage. Cases that already have photos, or a cover, are left alone.
 * Photo docs are photo-artist-<hash> (same ids as the artist port) and only created when missing.
 * Old studio is read via the public API without a token; see artist-import.ts for the DOWNLOAD note. */

import { Readable } from "node:stream";
import { createClient } from "@sanity/client";
import { assetId, CORPORATE_MATCH, photoDoc, photoId, type Doc, type OldProject } from "./artist-transform";

const APPLY = process.argv.includes("--apply");
const apiVersion = "2025-02-19";
const OLD = createClient({ projectId: "erjr84ua", dataset: "production", apiVersion, useCdn: false, perspective: "published" });
const token = process.env.SANITY_API_WRITE_TOKEN;
if (APPLY && !token) {
  console.error("Refusing --apply: SANITY_API_WRITE_TOKEN is not set.");
  process.exit(1);
}
const NEW = createClient({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || "daxfkv44",
  dataset: process.env.NEXT_PUBLIC_SANITY_DATASET || "production",
  apiVersion,
  token,
  useCdn: false,
  perspective: "raw",
});
if (NEW.config().projectId === "erjr84ua") throw new Error("Target must not be the old studio.");
console.log(`Source erjr84ua (read only) → target ${NEW.config().projectId}/${NEW.config().dataset}${APPLY ? "" : " (dry run)"}`);

const IMG = `{..., asset->{_id, url, originalFilename, size}}`;
type Case = { _id: string; slug?: string; client: string; n: number; cover: boolean };
type Asset = { _id: string; url: string; originalFilename?: string; size?: number };

async function main() {
  const [old, cases] = await Promise.all([
    OLD.fetch<OldProject[]>(`*[_type == "project" && slug.current in $slugs]{..., mainImage{..., image${IMG}}, otherImages[]{..., image${IMG}}}`, {
      slugs: Object.keys(CORPORATE_MATCH),
    }),
    NEW.fetch<Case[]>(`*[_type == "corporateCase" && !(_id in path("drafts.**"))]{_id, "slug": slug.current, client, "n": count(photos), "cover": defined(cover)}`),
  ]);

  const plan: { c: Case; photos: Doc[]; cover?: string }[] = [];
  const assets = new Map<string, Asset>();
  for (const p of old) {
    const c = cases.find((x) => x.slug === CORPORATE_MATCH[p.slug?.current ?? ""]);
    if (!c || c.n > 0) continue;
    const photos = new Map<string, Doc>();
    for (const ai of [p.mainImage, ...(p.otherImages ?? [])]) {
      const id = assetId(ai?.image);
      if (!id || !ai?.image || photos.has(id)) continue;
      const d = photoDoc(ai.image, ai.alt, p.title);
      if (!d) continue;
      photos.set(id, d);
      const a = ai.image.asset as Asset | undefined;
      if (a?.url) assets.set(id, a);
    }
    const main = assetId(p.mainImage?.image);
    plan.push({ c, photos: [...photos.values()], cover: !c.cover && main ? photoId(main) : undefined });
  }

  const bytes = [...assets.values()].reduce((n, a) => n + (a.size ?? 0), 0);
  for (const r of plan) console.log(`  ${r.c.slug?.padEnd(52)} ${String(r.photos.length).padStart(3)} photos${r.cover ? " + cover" : ""}`);
  console.log(`\nCases: ${plan.length} · photos ${plan.reduce((n, r) => n + r.photos.length, 0)} · assets ${assets.size} (${(bytes / 1e9).toFixed(2)} GB)`);
  const empty = cases.filter((c) => c.n === 0 && !plan.some((r) => r.c._id === c._id));
  if (empty.length) console.log(`Still empty (no match in the old studio): ${empty.map((c) => c.slug).join(", ")}`);
  if (!APPLY) return;

  // 1. assets (same sha1 → same asset id: existing ones are skipped)
  const ids = [...assets.keys()];
  const have = new Set(await NEW.fetch<string[]>(`*[_id in $ids]._id`, { ids }));
  const todo = ids.filter((id) => !have.has(id));
  console.log(`\nUploading ${todo.length} of ${ids.length} assets`);
  let done = 0;
  const remap: Record<string, string> = {};
  const upload = async (id: string) => {
    const a = assets.get(id)!;
    for (let attempt = 1; ; attempt++) {
      try {
        const res = await fetch(`${a.url}?q=100`);
        if (!res.ok || !res.body) throw new Error(`download HTTP ${res.status}`);
        const doc = await NEW.assets.upload("image", Readable.fromWeb(res.body as never), { filename: a.originalFilename });
        if (doc._id !== id) remap[id] = doc._id;
        if (++done % 10 === 0 || done === todo.length) console.log(`  ${done}/${todo.length}`);
        return;
      } catch (e) {
        if (attempt >= 5) throw new Error(`${id}: ${(e as Error).message}`);
        await new Promise((r) => setTimeout(r, 1000 * 2 ** attempt));
      }
    }
  };
  const queue = [...todo];
  await Promise.all(Array.from({ length: 4 }, async () => { for (let id; (id = queue.shift()); ) await upload(id); }));

  // 2. photo docs (never replace: alts may have been edited in the Studio) + case fields (only if empty),
  //    on the published case and on its open draft (else publishing the draft would drop them).
  const drafts = new Set(await NEW.fetch<string[]>(`*[_id in $ids]._id`, { ids: plan.map((r) => `drafts.${r.c._id}`) }));
  for (const r of plan) {
    let tx = NEW.transaction();
    for (const d of r.photos) {
      const img = d.image as { asset: { _ref: string } };
      if (remap[img.asset._ref]) img.asset._ref = remap[img.asset._ref];
      tx = tx.createIfNotExists(d as never);
    }
    const refs = r.photos.map((d, i) => ({ _key: `p${i}`, _type: "reference", _ref: d._id }));
    for (const id of [r.c._id, ...(drafts.has(`drafts.${r.c._id}`) ? [`drafts.${r.c._id}`] : [])]) {
      tx = tx.patch(id, (q) => q.setIfMissing({ photos: [] }).insert("after", "photos[-1]", refs));
      if (r.cover) tx = tx.patch(id, (q) => q.setIfMissing({ cover: { _type: "reference", _ref: r.cover } }));
    }
    await tx.commit({ visibility: "async" });
    console.log(`  ✓ ${r.c.slug}: ${r.photos.length}${r.cover ? " + cover" : ""}${drafts.has(`drafts.${r.c._id}`) ? " (+ draft)" : ""}`);
  }
  console.log("\nDone.");
}

main().catch((e) => {
  console.error(e instanceof Error ? e.stack : e);
  process.exit(1);
});
