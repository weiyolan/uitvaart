# Plan: porting the artist site into the new website

_2026-12-05 · status: draft, waiting on the open decisions at the bottom_

## Goal

- The selection screen at `/[lang]` gets three panels: **Privé · Corporate · Artist**.
- Artist becomes a third chapter at `/[lang]/artist`: today's miloweiler.com, showing only the artist categories.
- About and contact are **not** ported.
- One Studio with one Sanity project (`daxfkv44`). The old artist project `erjr84ua` stays untouched as the archive and the only copy of all images.

## Starting point

| | Artist site (`weiyolan/miloweiler`) | New site (`weiyolan/uitvaart`) |
|---|---|---|
| Next.js | 14, Pages Router | 16, App Router |
| React | 18.2 | 19.2 |
| Language | JS | TypeScript |
| Sanity | 3.33, next-sanity 7, project `erjr84ua` | 5.30, next-sanity 13, project `daxfkv44` |
| Tailwind | 3 (JS config) | 4 (`@theme` in CSS) |
| Animation | GSAP 3.13 (SplitText, Observer, Draggable, Inertia, ScrollTrigger, Flip) + Lenis | Lenis |
| i18n | en (root) / fr / nl, `{en,fr,nl}` objects | `/[lang]` nl / en / fr, internationalized arrays |

**Field names (Sanity Free limit 2,000 per dataset), measured 2026-12-04:**

| | Field names |
|---|---|
| `daxfkv44` today | 1,555 |
| `erjr84ua` today | 804 |
| Merged as-is | 2,277, which doesn't fit |

That's why only the needed content is migrated, remodelled onto the existing types.

**Artist projects per category:** bts 18 · docu 13 · events 12 · corp 9 · studio 6 · art 3 (61 total).

**Portfolio routes to port** (old repo, `src/pages`):

| Old URL | File | What it shows |
|---|---|---|
| `/` | `index.js` | Full-screen category card carousel (GSAP Observer, Lenis stopped) |
| `/[category]` | `[category]/index.js` | Project list (`ProjectRow`, ScrollTrigger) |
| `/[category]/[slug]` | `[category]/[slug].js` (533 lines) | Project grid/masonry, lightbox via `?photo=N`, zoom, thumbnail loop |

Category slugs (`src/utils/categories.js`):
- `bts` → `set-photography`
- `docu` → `portraits`
- `studio` → `products`
- `art` → `personal-work`
- `corp` → `brand`
- `events` → `events`
- the pseudo-category `highlighted` → `/highlighted`

Not ported: `about.js`, `contact.js`, legal pages, the 404, `next-pwa`, the build-time redirects that fetch from Sanity, the `Line*` components, `ContactB`.

## Phase 0: decisions & backup (½ day)

1. **Backup:** make both repos private (owner does this on GitHub). Then commit the `erjr84ua` export (NDJSON, 7 MB, no images) and the `daxfkv44` pre-cleanup export to `uitvaart/backups/sanity/`, with a README holding the restore command `sanity dataset import <file> production`.
2. **Decisions:** settle the open decisions below.
3. **Docs** (fetched per CLAUDE.md):
   - Next 16 redirects: `permanent: true` = 308; host matching via `has: [{ type: "host" }]`.
   - Cache Components is opt-in, so the current `generateStaticParams` / `revalidate` model stays.
   - `next/font` loaded in a layout is preloaded only for that segment.
   - Sanity has no cross-project dataset copy, so the migration uses an `@sanity/client` script. Limits: 25 uploads/s, 25 mutations/s, 4 MB per request.

## Phase 1: Sanity schema in `daxfkv44` (1 day)

- **`artistProject`** (new document type), built from the old `project` fields the site actually uses:
  - title, subTitle, slug, cat, date, description, credits (album, directed, produced, designed, created, developed, commissioned, artist), location, grid, gridCols, highlighted, seo.
  - Images (`mainImage`, `otherImages[]` with border/position) become references to the existing `photo` type. That reuses field names already in the dataset.
  - Unused fields are dropped (`commissionedBool`, `minimalText`, `partnerLink` if unused, …).
- **`artistPage`** (singleton) replaces `categoryNames`, `categorySeo` and `homepageConfig`.
  - Per kept category: label, short label, description, cover photo, background colour, and SEO via the existing `seo` object.
  - Plus a highlighted toggle.
- **Measure before migrating:** transform the export locally into the new shape and count with `npm run sanity:attrs -- --file <transformed.ndjson>`, merged with the current dataset.
  - Target ≤ 1,800 / 2,000, leaving room to grow.
  - No scratch dataset needed; the Free plan dataset limit is not confirmed.
  - If the count comes out higher → trim the schema before Phase 2.
- **Studio:** an "Artist" section in `sanity/structure.ts` and an overview page in the style of the existing ones (`sanity/components/overviews.tsx`). Dutch titles and help texts, like the rest.
- `npm run typegen`.

## Phase 2: content migration (1 day)

- **Script:** `scripts/migrate/artist-import.ts`, with `--dry` (default) and `--apply`, safe to run twice. Document ids are fixed:
  - `artist-<slug>`
  - `photo-artist-<assetId>`
  - `artistPage`
- **Selection:** only projects in the kept categories, and only the images those projects use. The other ~2,000 images stay in `erjr84ua`.
- **Images:** downloaded from the Sanity CDN and uploaded to `daxfkv44`, keeping alt text, hotspot, crop and filename.
- **Localized fields:** `{en,fr,nl}` objects become internationalized arrays, and empty languages are left out.
- **Checks:** `npm run sanity:usage` before/after, a dry-run listing, a Studio spot check, and a backup of `daxfkv44` right before `--apply`.
- **Token:** the Sanity write token for `daxfkv44` is already saved through the secure form. `erjr84ua` is read through the public API.

## Phase 3: artist chapter in the website (4–6 days, the bulk)

- **Routes:**
  - `app/(frontend)/[lang]/artist/page.tsx`: category carousel
  - `app/(frontend)/[lang]/artist/[category]/page.tsx`: project list
  - `app/(frontend)/[lang]/artist/[category]/[slug]/page.tsx`: project + lightbox (`?photo=N`)
  - `generateStaticParams` per language, category and project; `generateMetadata` per page.
- **Components:** in `components/artist/*`, converted to TS, `"use client"` only where needed.
  - Carousel: CardCarousel, CarouselCard, CategoryList, ScrollHint, AsciiMarkers
  - Project list: ProjectRow, GalleryTitle
  - Project page: ProjectGrid, ProjectCarousel (lightbox), ProjectPictures / PictureThumb (`horizontalLoopCenter`), ZoomableImage (`zoomMath`), PictureIndicator, ProjectDescription*
  - Cursor
  - The 533-line project page is split up before porting.
- **Libraries:**
  - Add `gsap` 3.13 (imports from `gsap/*`, not `gsap/dist/*`). Every effect runs in `gsap.context()` / `useGSAP` and is cleaned up on unmount (React 19 StrictMode).
  - Reuse the existing `lenis` setup.
  - Images via the existing `urlFor` + `lib/sanity-image-loader.ts`; `next-sanity-image` is dropped.
- **Styling:**
  - Fonts in `artist/layout.tsx` only: Playfair Display, Instrument Sans, Space Mono (next/font/google), plus the 4 local fonts (brandon-grotesque, fiona, monotalic, monotalic-narrow) via `next/font/local`.
  - The old global CSS reset (`* { margin:0; padding:0 }`, `body { overflow: overlay }`) is **not** ported. All artist styles are scoped under a `.artist` wrapper.
  - Colour tokens (were injected by `_document` from `siteSettings` / `fontSettings`) become CSS variables + Tailwind 4 `@theme` in the artist stylesheet.
  - Custom screens (`xs` 480, `mobl` 420, `mobm` 350), keyframes and `darkMode: class` are redone in CSS.
- **Labels:** fixed labels go into `lib/ui-strings` (new `artist` block, NL/EN/FR), replacing the old inline `locale === 'fr' ? …` ternaries. Category texts stay in the Studio (`artistPage`).
- **Navigation:** links to the selection screen and to the other two chapters; no about/contact. Small footer using `siteSettings.business`.
- **Language switch:** same pattern as the other chapters (`/nl/artist/…` ↔ `/en/artist/…`).

## Phase 4: three-way selection screen (1–2 days)

- **Schema:** `entryPage` gets an `artistSide` (overline, title, line, cta, photo), same shape as the two existing sides.
- **Routes:** `lib/routes.ts` gets `Site = "private" | "corporate" | "artist"` and `artistPath(lang)`, and `siteHomePath` handles artist.
- **Switcher:** `components/entry/Switcher.tsx` takes `sides: SwitcherSide[]` (3) instead of a fixed pair. `TransitionCurtain` gets an artist variant.
- **Layout** (`components/entry/switcher.css`):
  - desktop: 3 columns, the hovered one widens
  - phone: 3 stacked rows; the swipe buttons and per-panel photo cropping work per third
- The existing entry animation is kept; JSON-LD in `entryJsonLd` lists 3 sections.

## Phase 5: SEO & go-live (1–2 days)

- **Search data:**
  - Metadata + hreflang (`languageAlternates`) on every artist page.
  - JSON-LD: CollectionPage/ItemList per category, CreativeWork + ImageObject per project, breadcrumbs.
  - `app/sitemap.ts`: artist pages + image entries.
- **Redirects (308)** in `next.config.ts`, matched on host `miloweiler.com` / `www.miloweiler.com`:
  - `/<cat-slug>/<slug>` → `/en/artist/<cat-slug>/<slug>`
  - `/fr/…` → `/fr/artist/…` and `/nl/…` → `/nl/artist/…`
  - `/` → `/en`, i.e. the selection screen (or `/en/artist`, see decisions)
  - `/about` and `/contact` → `/en/artist`
  - the old legacy redirects (`/commissioned/…`, `/personal/…`, `/projects/…`, `/corporate-events`) carried over, statically
  - events/corp project URLs → their corporate cases (or `/en/corporate`)
- **Domain switch:** point miloweiler.com at the new Netlify site; `analoog.miloweiler.com` → redirect to `miloweiler.com`. The old artist Netlify site stays reachable on its `*.netlify.app` address for a few weeks.
- **Afterwards:** remove `/studio` from the old repo, archive `weiyolan/miloweiler`, keep `erjr84ua` read-only.

## Testing (every phase)

- Playwright on desktop (1440×900) and phone, NL/EN/FR:
  - carousel (wheel, touch, keys), project list, project page, lightbox, zoom, thumbnail loop, cursor, curtain transitions, three-way switcher
- Private and corporate chapters: text compared page by page before/after (same method as the labels change).
- `npm test` (incl. the ui-strings key check), `npm run build`, `npm run sanity:usage`.

## Estimate & order

| Phase | Days |
|---|---|
| 0 Decisions & backup | ½ |
| 1 Schema + measure | 1 |
| 2 Migration | 1 |
| 3 Artist chapter | 4–6 |
| 4 Three-way switcher | 1–2 |
| 5 SEO & go-live | 1–2 |
| **Total** | **≈ 9–13** |

Order: 0 → 1 → 2 first. Once the field-name count is measured, we know the merge fits, before any frontend work. Then 3 → 4 → 5, one commit per phase on branch `ccr-2efd6b23-ev7csz`.

## Open decisions

1. **Categories on the artist site:** art (personal-work), docu (portraits), studio (products), bts (set-photography), plus "highlighted"?
   - The 12 events + 9 corp projects: move them to corporate as `corporateCase` (≈ +0 field names) or drop them?
2. **URL:** `/[lang]/artist`, or localized (`/nl/kunst`, `/fr/artiste`)?
3. **Language:** the artist site has EN at the root today. On the new site it becomes `/en/artist` with NL as the default (x-default), like the rest. OK?
4. **Look:** keep the artist chapter's own look (fonts, colours, custom cursor), or bring it closer to the other two chapters?
5. **Old homepage `miloweiler.com/`:** redirect to the selection screen (`/en`) or straight to `/en/artist`?
