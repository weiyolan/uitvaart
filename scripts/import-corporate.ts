/* One-time import of the corporate website's content and photos into Sanity,
   from the design (scripts/corporate/reference: content, photos, markup
   defaults). English only — NL/FR are added in the Studio.

   npm run seed:corporate            create what does not exist yet
   npm run seed:corporate -- --dry   only print what would be written
   npm run seed:corporate -- --force overwrite (Studio edits are lost)

   npm run seed:corporate -- --patch  fill fields added later (menu, case slugs,
                                      missing design photos …) on existing
                                      documents, never overwriting edits

   Without a token in .env.local, use your `npx sanity login` instead:
   npx sanity exec scripts/import-corporate.ts --with-user-token [-- --dry|--force]

   Photos become `photo` documents (corp-i-<key>, corp-g-<key>, corp-logo-<n>),
   so the engine's image keys stay stable; the documents reference them. */

import fs from "node:fs";
import path from "node:path";
import { createClient } from "@sanity/client";
import { getCliClient } from "sanity/cli";
import content from "./corporate/reference/design-content.json";
import { MARKUP_DEFAULTS } from "./corporate/reference/markup-defaults";
import { MENU_DEFAULTS } from "../components/corporate/content/menu";
import { APPROACH_DEFAULTS } from "../components/corporate/content/approach";
import { QUOTE_DEFAULTS, budgetField } from "../components/corporate/content/quote";
import { caseSlug } from "../components/corporate/content/from-sanity";

const DRY = process.argv.includes("--dry");
const FORCE = process.argv.includes("--force");
const PATCH = process.argv.includes("--patch");
const apiVersion = process.env.NEXT_PUBLIC_SANITY_API_VERSION || "2026-06-01";
const token = process.env.SANITY_API_WRITE_TOKEN;
// No token → the login token `sanity exec --with-user-token` provides.
const cli = token ? null : (() => { try { return getCliClient({ apiVersion, useCdn: false }); } catch { return null; } })();
const authed = Boolean(token || cli?.config().token);
if (!authed && !DRY) {
  console.error("No write access: set SANITY_API_WRITE_TOKEN in .env.local, or run\n  npx sanity exec scripts/import-corporate.ts --with-user-token");
  process.exit(1);
}
const client =
  cli ??
  createClient({
    projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || "daxfkv44",
    dataset: process.env.NEXT_PUBLIC_SANITY_DATASET || "production",
    apiVersion,
    token,
    useCdn: false,
  });
console.log(`Target: ${client.config().projectId}/${client.config().dataset}${DRY ? " (dry run)" : ""}`);

type Doc = { _id: string; _type: string; [k: string]: unknown };
const enS = (value: string) => [{ _key: "en", _type: "internationalizedArrayStringValue", language: "en", value }];
const enT = (value: string) => [{ _key: "en", _type: "internationalizedArrayTextValue", language: "en", value }];
const ref = (id: string) => ({ _type: "reference", _ref: id });
const key = (i: number) => `k${i}`;
const slugId = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/* ---- photos ---------------------------------------------------------- */
const REF = path.join(process.cwd(), "scripts/corporate/reference");
/* The design data keeps its old public URLs ("/corporate/img/x.webp"); the files live in REF/img. */
const refFile = (url: string) => path.join(REF, url.replace(/^\/corporate\//, ""));
const photoIdOf = (k: string) => (k.startsWith("g:") ? `corp-g-${slugId(k.slice(2))}` : `corp-i-${slugId(k)}`);
const fileOf = (k: string) => {
  const url = k.startsWith("g:") ? (content.GAL as Record<string, string>)[k.slice(2)] : (content.IMG as Record<string, string>)[k];
  return url ? refFile(url) : null;
};

const caseOf = new Map<string, (typeof content.PROJ)[number]>();
for (const p of content.PROJ) for (const k of [p.cover, ...p.imgs]) if (k && !caseOf.has(k)) caseOf.set(k, p);
const altOf = (k: string) => {
  const p = caseOf.get(k);
  if (k === MARKUP_DEFAULTS.heroImg) return MARKUP_DEFAULTS.heroAlt;
  if (k === MARKUP_DEFAULTS.aboutImg) return MARKUP_DEFAULTS.aboutAlt;
  return p ? `${p.client} · ${p.title}${p.city ? `, ${p.city}` : ""}` : "Corporate event photography by Milo Weiler";
};

const wanted = new Set<string>([MARKUP_DEFAULTS.heroImg, MARKUP_DEFAULTS.aboutImg, ...content.SERV.map((s) => s.img)]);
for (const p of content.PROJ) for (const k of [p.cover, ...p.imgs]) if (k) wanted.add(k);

async function photoDoc(k: string): Promise<Doc | null> {
  const file = fileOf(k);
  if (!file || !fs.existsSync(file)) {
    console.warn(`  ! no file for image ${k}`);
    return null;
  }
  const asset = DRY ? { _id: `image-dry-${slugId(k)}` } : await client.assets.upload("image", fs.createReadStream(file), { filename: path.basename(file) });
  return {
    _id: photoIdOf(k),
    _type: "photo",
    title: `Corporate · ${caseOf.get(k)?.client ?? "site"} · ${k}`,
    image: { _type: "image", asset: ref(asset._id) },
    alt: enS(altOf(k)),
  };
}

async function logoDoc(l: (typeof content.LOGOS)[number]): Promise<Doc> {
  const file = refFile(l.s);
  const asset = DRY ? { _id: `image-dry-logo-${slugId(l.n)}` } : await client.assets.upload("image", fs.createReadStream(file), { filename: path.basename(file) });
  return { _id: `corp-logo-${slugId(l.n)}`, _type: "photo", title: `Logo · ${l.n}`, image: { _type: "image", asset: ref(asset._id) }, alt: enS(`${l.n} logo`) };
}

/* --patch: add what later versions of the site read, without touching edits. */
async function patch() {
  const allIds = Object.keys(content.IMG).map((k) => photoIdOf(k));
  const have = new Set<string>(await client.fetch<string[]>(`*[_id in $ids]._id`, { ids: allIds }));
  const missing = Object.keys(content.IMG).filter((k) => !have.has(photoIdOf(k)));
  console.log(`Design photos missing in Sanity: ${missing.length ? missing.join(", ") : "none"}`);
  const photos: Doc[] = [];
  for (const k of missing) {
    const d = await photoDoc(k);
    if (d) photos.push(d);
  }

  const cases = await client.fetch<{ _id: string; client: string; title: string; slug?: string }[]>(
    `*[_type == "corporateCase"]{ _id, client, "title": coalesce(title[language == "en"][0].value, ""), "slug": slug.current }`,
  );
  const menu = Object.fromEntries(
    MENU_DEFAULTS.items.map((m) => [
      m.id,
      { _type: "object", label: enS(m.label), blurb: enT(m.blurb), ...(m.img ? { photo: ref(m.img) } : {}) },
    ]),
  );

  const A = APPROACH_DEFAULTS;
  const approach = {
    _type: "object",
    heading: enS(`${A.heading[0]}*${A.heading[1]}*${A.heading[2]}`),
    lead: enT(A.lead),
    ctaKicker: enS(A.ctaKicker),
    ctaText: enS(A.ctaText),
    steps: A.steps.map((st, i) => ({
      _key: key(i),
      _type: "corporateStep",
      title: enS(st.title),
      kicker: enS(st.kicker),
      text: enT(st.paragraphs.join("\n\n")),
      facts: st.facts.map(([l, v], j) => ({ _key: key(j), _type: "corporateFact", label: enS(l), value: enS(v) })),
    })),
  };

  // Offerte-instellingen, pre-filled with the design's prices and texts.
  const Q = QUOTE_DEFAULTS;
  const quote: Doc = {
    _id: "corporateQuote",
    _type: "corporateQuote",
    prices: {
      dayRate: Q.pricing.dayRate,
      material: Q.pricing.material,
      rushPerDay: Q.pricing.rushPerDay,
      maxDays: Q.pricing.maxDays,
      ...Object.fromEntries(Q.speed.filter((x) => x.price > 0).map((x) => [`speed_${x.key}`, x.price])),
    },
    licences: Object.fromEntries(Q.lic.flatMap((l) => [[`${l.key}_factor`, Math.round(l.factor * 100)], [`${l.key}_waiver`, Math.round(l.waiver * 100)]])),
    budgets: Object.fromEntries(
      Q.budgetBrackets.map((b) => [budgetField(b.key), { _type: "object", label: enS(b.value), ...(b.max < 1e9 ? { max: b.max } : {}) }]),
    ),
    events: Object.fromEntries(Q.eventTypes.map((e) => [e.key, enS(e.value)])),
    teaser: Object.fromEntries(
      Q.teaser.groups.map((g) => [
        g.key,
        {
          _type: "object",
          tab: enS(g.tab),
          title: enS(`${g.title[0]}*${g.title[1]}*`),
          includedTitle: enS(g.included.title),
          includedText: enT(g.included.text),
          ...Object.fromEntries(g.cards.flatMap((c) => [[`${c.pre}_title`, enS(c.title)], [`${c.pre}_text`, enT(c.text)]])),
        },
      ]),
    ),
    alwaysIncluded: Q.teaser.alwaysIncluded.map((t, i) => ({ _key: key(i), _type: "corporateIncluded", text: enS(t) })),
    knowledge: Q.knowledge.map((k, i) => ({ _key: key(i), _type: "corporateQuoteFaq", q: enS(k.q), a: enT(k.a) })),
  };

  // Block titles moved from "Titels per blok" (headings.x) into each tab (xHeading).
  const page = await client.fetch<{ headings?: Record<string, unknown>; moved: Record<string, unknown>; heroProject?: string } | null>(
    `*[_id == "corporatePage"][0]{ headings, "moved": { servicesHeading, clientsHeading, workHeading, quoteHeading, voicesHeading, aboutHeading, faqHeading, contactHeading }, "heroProject": hero.project._ref }`,
  );
  const moveHeadings = Object.fromEntries(
    Object.entries(page?.headings ?? {})
      .filter(([k, v]) => !k.startsWith("_") && Array.isArray(v) && !page?.moved[`${k}Heading`])
      .map(([k, v]) => [`${k}Heading`, v]),
  );
  // The hero photo belongs to a project: link it, so caption + photo follow that project.
  const heroCase = page?.heroProject
    ? null
    : cases.find((c) => c.client === "Mastercard" && /personali[sz]ation pioneers/i.test(c.title));

  const tx = client.transaction();
  for (const d of photos) tx.createIfNotExists(d);
  tx.createIfNotExists(quote);
  tx.patch("corporatePage", (p) => p.setIfMissing({ menu, approach, ...moveHeadings }));
  if (page?.headings) tx.patch("corporatePage", (p) => p.unset(["headings"]));
  if (heroCase) tx.patch("corporatePage", (p) => p.set({ "hero.project": { _type: "reference", _ref: heroCase._id } }));
  let slugs = 0;
  for (const c of cases)
    if (!c.slug) {
      slugs++;
      tx.patch(c._id, (p) => p.setIfMissing({ slug: { _type: "slug", current: caseSlug(c.client, c.title) } }));
    }
  console.log(
    `Would patch: ${photos.length} photos, corporatePage.menu + approach (if empty), ${slugs} case slugs, corporateQuote (if missing), ` +
      `${Object.keys(moveHeadings).length} block titles moved into their tab, hero project: ${heroCase ? heroCase._id : "unchanged"}`,
  );
  if (DRY) return;
  await tx.commit();
  console.log("Patched.");
}

async function main() {
  if (PATCH) return patch();
  const existing = new Set<string>(DRY || !authed ? [] : await client.fetch<string[]>(`*[_id in $ids]._id`, { ids: [...[...wanted].map(photoIdOf), "corporatePage"] }));
  const docs: Doc[] = [];

  console.log(`Photos: ${wanted.size} + ${content.LOGOS.length} logos`);
  for (const k of wanted) {
    if (existing.has(photoIdOf(k)) && !FORCE) continue;
    const d = await photoDoc(k);
    if (d) docs.push(d);
  }
  for (const l of content.LOGOS) docs.push(await logoDoc(l));

  docs.push({
    _id: "corporatePage",
    _type: "corporatePage",
    hero: {
      line1: enS(MARKUP_DEFAULTS.heroLine1),
      line2: enS(MARKUP_DEFAULTS.heroLine2),
      line3: enS(MARKUP_DEFAULTS.heroLine3),
      lead: enT(MARKUP_DEFAULTS.heroLead),
      photo: ref(photoIdOf(MARKUP_DEFAULTS.heroImg)),
      caption1: enS(MARKUP_DEFAULTS.heroCap1),
      caption2: enS(MARKUP_DEFAULTS.heroCap2),
    },
    about: {
      photo: ref(photoIdOf(MARKUP_DEFAULTS.aboutImg)),
      p1: enT(MARKUP_DEFAULTS.aboutP1),
      p2: enT(MARKUP_DEFAULTS.aboutP2),
      based: enS(MARKUP_DEFAULTS.aboutBased),
      across: enS(MARKUP_DEFAULTS.aboutAcross),
      languages: enS(MARKUP_DEFAULTS.aboutLangs),
    },
    contact: { lead: enT(MARKUP_DEFAULTS.contactLead) },
    headings: Object.fromEntries(
      (["services", "clients", "work", "quote", "voices", "about", "faq", "contact"] as const).map((k) => {
        const d = MARKUP_DEFAULTS as Record<string, string>;
        return [k, enS(`${d[`h_${k}_a`]}*${d[`h_${k}_b`]}*${d[`h_${k}_c`]}`)];
      }),
    ),
    services: content.SERV.map((s, i) => ({
      _key: key(i),
      _type: "corporateService",
      title: enS(s.t),
      text: enT(s.d),
      tags: s.tags.map((t, j) => ({ _key: key(j), _type: "localizedItem", value: enS(t) })),
      photo: ref(photoIdOf(s.img)),
    })),
    clients: content.LOGOS.map((l, i) => ({ _key: key(i), _type: "corporateClient", name: l.n, shape: l.c, logo: ref(`corp-logo-${slugId(l.n)}`) })),
    reviews: content.REV.map((r, i) => ({
      _key: key(i),
      _type: "corporateReview",
      quote: enT(r.q),
      short: enS(r.short),
      tag: enS(r.tag),
      name: r.name,
      role: enS(r.role),
    })),
    faq: content.FAQ.map((g, i) => ({
      _key: key(i),
      _type: "corporateFaqGroup",
      category: enS(g.c),
      items: g.q.map(([q, a], j) => ({ _key: key(j), _type: "corporateFaqItem", q: enS(q), a: enT(a) })),
    })),
  });

  for (const p of content.PROJ) {
    docs.push({
      _id: `corporateCase-${p.order}`,
      _type: "corporateCase",
      order: p.order,
      client: p.client,
      title: enS(p.title),
      city: p.city || undefined,
      year: "year" in p ? (p as { year?: string }).year : undefined,
      discipline: p.disc,
      categories: p.cat.split(" ").filter(Boolean),
      description: p.desc ? enT(p.desc) : undefined,
      cover: p.cover ? ref(photoIdOf(p.cover)) : undefined,
      photos: p.imgs.map((k, i) => ({ _key: key(i), ...ref(photoIdOf(k)) })),
    });
  }

  if (DRY) {
    const byType = docs.reduce<Record<string, number>>((m, d) => ((m[d._type] = (m[d._type] ?? 0) + 1), m), {});
    console.log("Would write:", byType);
    return;
  }
  const tx = client.transaction();
  for (const d of docs) {
    if (FORCE) tx.createOrReplace(d);
    else tx.createIfNotExists(d);
  }
  await tx.commit();
  console.log(`Done: ${docs.length} documents ${FORCE ? "written" : "created if missing"}.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
