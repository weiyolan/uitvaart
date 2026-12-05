/* Artist port: old studio (erjr84ua, READ ONLY) → new studio (daxfkv44).
 *
 *   npm run migrate:artist                          dry run (default): prints counts + corporate match table
 *   npm run migrate:artist -- --out tmp/artist.ndjson   also write the docs (+ stub assets) for the attrs gate
 *   npm run migrate:artist -- --apply               upload images + write artist docs
 *   npm run migrate:artist -- --apply --only <slug> one project (and its photos) only
 *   npm run migrate:artist -- --apply --corporate-seo   also: SEO texts of events/corp/docu → existing corporateCases (matched only)
 *   npm run migrate:artist -- --apply --corporate-seo-only   only the corporateCase SEO patches (no artist writes)
 *   --cats bts,art (default)   later: --cats docu,studio (needs the category in lib/artist/categories.ts)
 *   --corporate-photos / --corporate-new   reserved for later (not implemented on purpose: refuse)
 *
 * Old studio is read via the public API without a token (no mutations possible).
 * Writes: createOrReplace only for our own ids (photo-artist-*, artist-*, artistCategory-*, artistPage);
 * setIfMissing patches for existing docs (corporateCase seo, entryPage.artistSide.photo).
 * DOWNLOAD: the public CDN serves a compressed copy at the bare URL; the raw original (`?dlRaw=true`) needs an
 * old-studio token, which we deliberately do not use. `?q=100` = full-size, max-quality re-encode of the original.
 * Image uploads are resumable: assets that already exist (same sha1 → same _id) are skipped. */

import fs from "node:fs";
import path from "node:path";
import { Readable } from "node:stream";
import { createClient, type SanityClient } from "@sanity/client";
import { ARTIST_CATEGORIES, LATER_ARTIST_CATEGORIES } from "../../lib/artist/categories";
import {
  artistPageDoc,
  assetId,
  categoryDoc,
  collectPhotos,
  CORPORATE_MATCH,
  corporateMatch,
  corporateSeoPatch,
  photoDoc,
  photoId,
  projectDoc,
  type Doc,
  type OldProject,
} from "./artist-transform";

const argv = process.argv.slice(2);
const flag = (n: string) => argv.includes(`--${n}`);
const opt = (n: string) => {
  const i = argv.indexOf(`--${n}`);
  return i > -1 ? argv[i + 1] : undefined;
};
const APPLY = flag("apply");
const ONLY = opt("only");
const OUT = opt("out");
const CORP_SEO_ONLY = flag("corporate-seo-only");
const CORP_SEO = flag("corporate-seo") || CORP_SEO_ONLY;
const CATS = (opt("cats") ?? "bts,art").split(",").map((s) => s.trim()).filter(Boolean);
if (flag("corporate-photos") || flag("corporate-new")) {
  console.error("--corporate-photos / --corporate-new are reserved for a later port and not implemented yet.");
  process.exit(1);
}
const ALL_CATS = [...ARTIST_CATEGORIES, ...LATER_ARTIST_CATEGORIES];
const catDefs = CATS.map((k) => {
  const c = ALL_CATS.find((x) => x.key === k);
  if (!c) throw new Error(`Unknown category "${k}"`);
  return c;
});

const apiVersion = "2025-02-19";
const OLD = createClient({ projectId: "erjr84ua", dataset: "production", apiVersion, useCdn: false, perspective: "published" });
const token = process.env.SANITY_API_WRITE_TOKEN;
if (APPLY && !token) {
  console.error("Refusing --apply: SANITY_API_WRITE_TOKEN is not set.");
  process.exit(1);
}
const NEW: SanityClient = createClient({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || "daxfkv44",
  dataset: process.env.NEXT_PUBLIC_SANITY_DATASET || "production",
  apiVersion,
  token,
  useCdn: false,
  perspective: "raw",
});
if (NEW.config().projectId === "erjr84ua") throw new Error("Target must not be the old studio.");
console.log(`Source erjr84ua (read only) → target ${NEW.config().projectId}/${NEW.config().dataset}${APPLY ? "" : " (dry run)"}`);
console.log(`Categories: ${CATS.join(", ")}${ONLY ? ` · only ${ONLY}` : ""}${CORP_SEO ? " · + corporate SEO" : ""}`);

const IMG = `{..., asset->{_id, url, originalFilename, size, metadata{palette{darkMuted{background}}}}}`;
const PROJECT_Q = `*[_type == "project" && cat in $cats]|order(date desc){
  ..., mainImage{..., image${IMG}}, otherImages[]{..., image${IMG}}
}`;

const MAP_FILE = "tmp/artist-asset-map.json";

async function main() {
  const [projectsAll, names, config, catSeo, pageSeo] = await Promise.all([
    OLD.fetch<OldProject[]>(PROJECT_Q, { cats: CATS }),
    OLD.fetch(`*[_id == "categoryNames"][0]`),
    OLD.fetch(`*[_id == "homepageConfig"][0]{${CATS.map((c) => `"${c}": ${c}{bgColor, image${IMG}}`).join(",")}}`),
    OLD.fetch(`*[_id == "categorySeo"][0]{${CATS.map((c) => `"${c}": ${c}{seoTitle, seoDescription, seoImage${IMG}}`).join(",")}}`),
    OLD.fetch(`*[_id == "pageSeo"][0].home{seoTitle, seoDescription, seoImage${IMG}}`),
  ]);
  const projects = ONLY ? projectsAll.filter((p) => p.slug?.current === ONLY) : projectsAll;
  if (ONLY && !projects.length) throw new Error(`No project with slug "${ONLY}" in ${CATS.join(",")}`);

  // ---- assets + photos
  const assetMap: Record<string, string> = fs.existsSync(MAP_FILE) ? JSON.parse(fs.readFileSync(MAP_FILE, "utf8")) : {};
  const photos = collectPhotos(projects, assetMap);
  const assetsById = new Map<string, { url: string; originalFilename?: string; size?: number }>();
  const noteAsset = (img?: { asset?: { _id?: string; url?: string; originalFilename?: string; size?: number } }) => {
    if (img?.asset?._id && img.asset.url) assetsById.set(img.asset._id, img.asset as { url: string });
  };
  for (const p of projects) {
    noteAsset(p.mainImage?.image);
    p.otherImages?.forEach((o) => noteAsset(o.image));
  }
  // Extra photos for category covers / SEO images that are not in a project.
  const extraPhoto = (img: Parameters<typeof photoDoc>[0] | undefined, title: string) => {
    const id = assetId(img);
    if (!id || !img) return undefined;
    if (!photos.has(id)) {
      const d = photoDoc(img, { nl: "Foto door Milo Weiler", en: "Photo by Milo Weiler", fr: "Photo de Milo Weiler" }, title, assetMap);
      if (d) photos.set(id, d);
    }
    noteAsset(img as never);
    return photoId(id);
  };

  // ---- docs
  const projectDocs = projects.map(projectDoc);
  const catDocs: Doc[] = [];
  let pageDoc: Doc | undefined;
  if (!ONLY) {
    for (const c of catDefs) {
      const latest = projectsAll.find((p) => p.cat === c.key)?.mainImage?.image;
      catDocs.push(
        categoryDoc(
          {
            key: c.key,
            slug: c.slug,
            order: c.order,
            name: names?.[c.key],
            shortName: names?.[`${c.key}Short`],
            description: names?.[`${c.key}Description`],
            config: config?.[c.key],
            seo: catSeo?.[c.key],
            latestCover: latest,
          },
          (img) => extraPhoto(img, `${c.slug} cover`),
        ),
      );
    }
    pageDoc = artistPageDoc(pageSeo ?? undefined, (img) => extraPhoto(img, "artist home seo"));
  }
  const photoDocs = [...photos.values()];
  // Photo alt is required (NL) in the Studio; report which have none.
  const noAlt = photoDocs.filter((p) => !(p.alt as unknown[] | undefined)?.some((a) => (a as { language: string }).language === "nl"));

  // ---- corporate SEO
  type Patch = { id: string; setIfMissing: Record<string, unknown> };
  const corpPatches: { from: string; to?: string; patch?: Patch }[] = [];
  if (CORP_SEO || !APPLY) {
    const [corpOld, cases] = await Promise.all([
      OLD.fetch<OldProject[]>(`*[_type == "project" && cat in ["events","corp","docu"]]|order(title){_id, title, slug, date, seoTitle, seoDescription}`),
      NEW.fetch<{ _id: string; slug?: string }[]>(`*[_type == "corporateCase" && !(_id in path("drafts.**"))]{_id, "slug": slug.current}`),
    ]);
    for (const p of corpOld) {
      const c = corporateMatch(p, cases);
      corpPatches.push({ from: `${p.title} (${p.slug?.current})`, to: c ? `${c._id} ${c.slug}` : undefined, patch: c && corporateSeoPatch(p, c._id) });
    }
    const missing = Object.values(CORPORATE_MATCH).filter((s) => !cases.some((c) => c.slug === s));
    if (missing.length) console.warn(`! corporateCase slugs in the match map that do not exist: ${missing.join(", ")}`);
  }

  // ---- report
  const bytes = [...assetsById.values()].reduce((n, a) => n + (a.size ?? 0), 0);
  console.log(`\nProjects: ${projectDocs.length} (${CATS.map((c) => `${c} ${projectDocs.filter((d) => (d.categories as string[])[0] === c).length}`).join(", ")})`);
  console.log(`Photos: ${photoDocs.length} · assets ${assetsById.size} (${(bytes / 1e9).toFixed(2)} GB) · without NL alt: ${noAlt.length}`);
  console.log(`Categories: ${catDocs.map((d) => `${d._id} bg ${d.bgColor ?? "–"}`).join(" · ") || "–"}`);
  if (corpPatches.length) {
    console.log(`\nCorporate SEO (setIfMissing):`);
    for (const r of corpPatches) console.log(`  ${r.to ? "→" : "✗"} ${r.from.padEnd(70)} ${r.to ?? "(no case: not ported)"}`);
  }

  if (OUT) {
    fs.mkdirSync(path.dirname(OUT), { recursive: true });
    // Stub assets carry the metadata keys an upload creates (default extraction), so the attrs gate counts them.
    const stubs = [...assetsById.keys()].map((id) => ({
      _id: id,
      _type: "sanity.imageAsset",
      metadata: { _type: "sanity.imageMetadata", blurHash: "", thumbHash: "", lqip: "", hasAlpha: false, isOpaque: true, dimensions: { _type: "sanity.imageDimensions", width: 1, height: 1, aspectRatio: 1 }, palette: { _type: "sanity.imagePalette" } },
    }));
    const all = [...stubs, ...photoDocs, ...catDocs, ...(pageDoc ? [pageDoc] : []), ...projectDocs];
    fs.writeFileSync(OUT, all.map((d) => JSON.stringify(d)).join("\n") + "\n");
    console.log(`\nWrote ${all.length} docs to ${OUT}`);
  }
  if (!APPLY) return;

  // setIfMissing on the published case and on its draft, if one is open (else publishing the draft would drop it).
  async function patchCorporateSeo() {
    const ps = corpPatches.filter((r) => r.patch).map((r) => r.patch!);
    const drafts = new Set(await NEW.fetch<string[]>(`*[_id in $ids]._id`, { ids: ps.map((p) => `drafts.${p.id}`) }));
    let tx = NEW.transaction();
    for (const p of ps) {
      const { seo, ...nested } = p.setIfMissing;
      for (const id of [p.id, ...(drafts.has(`drafts.${p.id}`) ? [`drafts.${p.id}`] : [])]) {
        tx = tx.patch(id, (q) => q.setIfMissing({ seo }));
        tx = tx.patch(id, (q) => q.setIfMissing(nested));
      }
    }
    if (ps.length) await tx.commit();
    console.log(`  ✓ corporateCase SEO: ${ps.length}${drafts.size ? ` (+ ${drafts.size} drafts)` : ""}`);
  }
  if (CORP_SEO_ONLY) {
    console.log("\nPatching corporateCase SEO only");
    await patchCorporateSeo();
    return;
  }

  // ---- 1. upload assets (resumable)
  const ids = [...assetsById.keys()];
  const existing = new Set(await NEW.fetch<string[]>(`*[_id in $ids]._id`, { ids: [...ids, ...ids.map((i) => assetMap[i]).filter(Boolean)] }));
  const todo = ids.filter((id) => !existing.has(id) && !(assetMap[id] && existing.has(assetMap[id])));
  console.log(`\nUploading ${todo.length} of ${ids.length} assets (${ids.length - todo.length} already there)`);
  let done = 0;
  const upload = async (id: string) => {
    const a = assetsById.get(id)!;
    for (let attempt = 1; ; attempt++) {
      try {
        const res = await fetch(`${a.url}?q=100`); // see DOWNLOAD note at the top
        if (!res.ok || !res.body) throw new Error(`download HTTP ${res.status}`);
        const doc = await NEW.assets.upload("image", Readable.fromWeb(res.body as never), { filename: a.originalFilename });
        if (doc._id !== id) {
          assetMap[id] = doc._id;
          fs.mkdirSync("tmp", { recursive: true });
          fs.writeFileSync(MAP_FILE, JSON.stringify(assetMap, null, 1));
        }
        done++;
        if (done % 10 === 0 || done === todo.length) console.log(`  ${done}/${todo.length}`);
        return;
      } catch (e) {
        if (attempt >= 5) throw new Error(`${id}: ${(e as Error).message}`);
        await new Promise((r) => setTimeout(r, 1000 * 2 ** attempt));
      }
    }
  };
  const queue = [...todo];
  await Promise.all(Array.from({ length: 4 }, async () => { for (let id; (id = queue.shift()); ) await upload(id); }));

  // Re-point photos at remapped asset ids (if any upload produced a different id).
  for (const p of photoDocs) {
    const img = p.image as { asset: { _ref: string } };
    if (assetMap[img.asset._ref]) img.asset._ref = assetMap[img.asset._ref];
  }

  // ---- 2. docs in transactions (≤ 50 docs, ≤ 3 MB)
  const writeAll = async (label: string, docs: Doc[]) => {
    for (let i = 0; i < docs.length; ) {
      let tx = NEW.transaction();
      let n = 0;
      let size = 0;
      while (i < docs.length && n < 50 && size < 3e6) {
        tx = tx.createOrReplace(docs[i] as never);
        size += JSON.stringify(docs[i]).length;
        n++;
        i++;
      }
      await tx.commit({ visibility: "async" });
      await new Promise((r) => setTimeout(r, 150));
    }
    console.log(`  ✓ ${label}: ${docs.length}`);
  };
  console.log("\nWriting documents");
  await writeAll("photos", photoDocs);
  if (catDocs.length) await writeAll("categories", catDocs);
  await writeAll("projects", projectDocs);
  if (pageDoc) await writeAll("artistPage", [pageDoc]);

  // ---- 3. patches on existing docs (never overwrite)
  if (CORP_SEO) await patchCorporateSeo();
  if (!ONLY) {
    const cover = catDocs.find((d) => d._id === "artistCategory-bts")?.cover;
    const entry = await NEW.fetch<string | null>(`*[_id == "entryPage"][0]._id`);
    if (!entry) console.log("  – entryPage not published yet: the selection screen falls back to the set-photography cover");
    if (cover && entry) {
      await NEW.transaction()
        .patch("entryPage", (q) => q.setIfMissing({ artistSide: {} }))
        .patch("entryPage", (q) => q.setIfMissing({ "artistSide.photo": cover }))
        .commit();
      console.log("  ✓ entryPage.artistSide.photo (if empty)");
    }
  }
  console.log("\nDone.");
}

main().catch((e) => {
  console.error(e instanceof Error ? e.stack : e);
  process.exit(1);
});
