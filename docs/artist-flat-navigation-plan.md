# Artist chapter — flat navigation (no categories) — plan v1

Goal: the artist home carousel (`/nl/artist`) shows **every project** as a card (not 2 category cards).
Clicking the front card opens **that project's page** (photos) directly. No category overview pages anymore.

Stack versions (docs checked in `node_modules/next/dist/docs`): Next 16.2.8 App Router (SSG, `redirects` in next.config,
`useSearchParams` needs a Suspense boundary on prerendered pages), React 19.2, Sanity 5.30, gsap 3 (Observer/SplitText), Tailwind 4.

## Current state (what changes)

| Now | After |
|---|---|
| `/[lang]/artist` → CardCarousel w/ 2 cards (bts, art) from `artistCategory` docs | CardCarousel w/ 21 project cards (from `artistProject`), date desc |
| `/[lang]/artist/[category]` → CategoryPage (rows list) | removed → 308 to `/[lang]/artist` |
| `/[lang]/artist/[category]/[slug]` → ProjectPage | `/[lang]/artist/[slug]` → ProjectPage; old URL → 308 |
| Left rail (`CategoryList`) = category names | rail = project titles (same component, generic labels) |
| Card meta: `01` · `N projects` · year · category name + category description | `01` · discipline ("Feature film") · year · project title + short description |
| Nav "Artist" w/ category dropdown; mobile nav sub-items; footer "portfolio" items | plain "Artist" link; no sub-items; footer single "Artist" link |
| Project page: back → category; prev/next within category | back → `/artist?p=<slug>` (carousel opens on that card); prev/next across all projects |

Data today: 21 projects (18 `bts`, 3 `art`), all w/ cover + description + 5–51 photos.

## Decisions (defaults chosen — change before build if wanted)

1. **URL** `/[lang]/artist/[slug]` (flat). Category segment carries no meaning anymore; shorter URLs. Old URLs 308-redirect (keeps the 24 already-deployed sitemap URLs + any shared links valid).
2. **Order** date desc (newest first), same as today's category pages. Optional later: manual order field (see §6).
3. **Categories stay in the data** (`artistProject.categories`, `artistCategory` docs) but are not used for navigation. Card shows nothing category-related by default (discipline is more specific). Studio: hide "Categorieën" docs from the artist desk, keep the field on the project (optional, for later filters).
4. **"Open the photos directly"** = the existing project page (title, credits, grid). Not straight into the lightbox (lightbox has no context/SEO text). Alt: autoplay-scroll to grid — not planned.
5. **Infinite loop**: keep the wrap-around, but drop the `[...categories, ...categories]` duplication (only needed for 2 cards); duplicate only when N < 6.

## Phases

### Phase 1 — data/queries (`sanity/lib/queries.ts`)
- `ARTIST_HOME_QUERY`: replace `categories` w/ `projects`:
  ```groq
  "projects": *[_type == "artistProject" && defined(slug.current) && !(_id in path("drafts.**"))]|order(date desc){
    title, "subTitle": discipline, "slug": slug.current, date,
    "description": {…locale coalesce…},
    "cover": cover->{ "alt": {…}, "image": image{hotspot, crop, "asset": asset->{_id, "_ref": _id, url, metadata{lqip, dimensions, palette}}} },
    "count": count(gallery[defined(photo)])
  }
  ```
  keep `seo` (artistPage). Optional `bgColor` per project → not in schema; use cover palette (`darkMuted`), as now.
- `ARTIST_PROJECT_QUERY`: drop `$key in categories` filter; `"slugs"` = all projects date desc (prev/next across all).
- `ARTIST_PROJECT_PATHS_QUERY`: just slugs.
- `ARTIST_SITEMAP_QUERY`: drop `categories`.
- `ARTIST_SHELL_QUERY`: drop `categories` (nav no longer needs them).
- Delete `ARTIST_CATEGORY_QUERY`. `npm run typegen`.

### Phase 2 — routes (`app/(frontend)/[lang]/artist/`)
- Move `[category]/[slug]/page.tsx` → `[slug]/page.tsx`; params `{lang, slug}`; `generateStaticParams` = LOCALE_IDS × slugs; `dynamicParams = false`.
- Delete `[category]/page.tsx`, `components/artist/CategoryPage.tsx`, `ProjectRow.tsx`, `GalleryTitle.tsx` (only used by CategoryPage; `ProjectCarousel`/`ProjectPictures`/`PictureThumb` stay: used by the project gallery).
- `load.ts`: `loadProject(lang, slug)`; remove `loadCategory`.
- `lib/routes.ts`: `artistProjectPath(lang, slug)`; remove `artistCategoryPath`.
- `next.config.ts` `redirects()` (308, checked before filesystem):
  ```ts
  { source: "/:lang(nl|en|fr)/artist/:cat(set-photography|personal-work|portraits|products)", destination: "/:lang/artist", permanent: true },
  { source: "/:lang(nl|en|fr)/artist/:cat(set-photography|personal-work|portraits|products)/:slug", destination: "/:lang/artist/:slug", permanent: true },
  ```
  Guard: a project slug must never equal a category slug (none do; add Studio slug validation, §6). Verify Netlify honours next.config redirects (`@netlify/plugin-nextjs` does) via `curl -I` on the deploy preview.
- `ArtistApp.tsx` legacy `useRouter`/`query` shim: drop `category` param, pathname map `"/[slug]"`.

### Phase 3 — home carousel (`components/artist/carousel/`)
- `ArtistHome.tsx`: props `projects`; map → `CarouselItem` `{slug, label: title, kicker: subTitle, description: plainExcerpt(description, 220), image, alt, count, year, href: "/"+slug, bgColor: palette.darkMuted ?? "#1a1a1a"}`. Rename `CarouselCategory` → `CarouselItem`.
  - `plainExcerpt`: strip markdown (`*_#>`), cut at word boundary + "…". Card description stays short; the full text lives on the project page.
  - sr-only nav: list all 21 project links (crawlers / screen readers; carousel is client-only).
- `CardCarousel.tsx`:
  - rename props; `duplicated` only when N < 6.
  - **perf**: today every card mounts a `SanityImage` (fill, sizes 80vw). 21+ full-width images → only mount the image for cards within depth ±3 of the front (others render the lqip background only); preload next/prev. `priority` on the first card only.
  - rail labels: project titles; drop `categoryShortLabels` logic + `| 01` suffix stays (width > 1180).
  - `goToIndex` from rail click: already shortest-path; for far jumps (e.g. 1 → 15) `scrollBy(delta)` animates through all cards → cap: if |delta| > 3, snap `currentValue` near target first (instant) then animate last step.
  - initial index from `?p=<slug>` (back link from project page). Read via `window.location.search` in an effect (carousel is client-only already, so no Suspense issue) → set `cardIndex/scrollValue/currentValue`.
  - Keyboard: ←/→/↑/↓ = scrollBy, Enter = open front card (currently wheel/touch only; 21 cards makes this matter).
- `CategoryList.tsx` → rename `CarouselRail.tsx` (generic `labels`). With 21 items `WINDOW 2.5` culling already keeps it light. Mobile strip: titles ≤ 2 lines (existing clamp).
- `CarouselCard.tsx`: top-right `N photos` (`t.homePhotoOne/Other`) instead of `N projects`; top-left index; add kicker (discipline) above title; title words reveal unchanged (long titles like "What Remains the Dernière" → check wrap at 22px mobile).
- `AsciiMarkers.tsx`: 21 `*` across the bar is fine on desktop; on < 400px use every-other marker or just the `07 / 21` counter.
- Copy (`lib/ui-strings/artist/home.ts`): `homeGalleries` → "Projecten/Projects/Projets"; add `homePhotoOne/Other`; remove `homeProject*` if unused.

### Phase 4 — project page (`components/artist/project/`)
- `ProjectPage`/`ProjectHeader`: drop `category` prop; back → `href("/?p=" + slug)`, label "Alle projecten" (`t.projectBack`); prev/next `href("/" + slug)`.
- Optional: small category/discipline line under the title — discipline already shown as `(subTitle)`; nothing to add.

### Phase 5 — shell
- `Navigation.tsx`: remove dropdown under "Artist" (plain `NavButton`). `NavigationMobile.tsx`: remove sub-items. `Footer.tsx`: portfolio column → single "Artist" link (or the 5 newest projects — default: single link).
- `ArtistApp` context: remove `categories`, `categoryLabels`, `categoryShortLabels`, `categoryDescriptions`; `layout.tsx` stops passing them.

### Phase 6 — Studio (`sanity/`)
- **Dependency**: the `/[lang]` selection screen's Artist panel image = `artistCategory-bts`.cover (query in `sanity/lib/queries.ts`, see typegen line ~1925). Default: switch it to a new `artistPage.cover` field (fallback: newest project cover) so the category doc can leave the desk.
- Artist desk structure (`sanity/structure.ts:87`): remove the category items (docs stay in dataset; nothing deleted).
- `artistProjectType`: `categories` field → description "Niet meer gebruikt voor de navigatie"; keep. Slug validation: reject `set-photography|personal-work|portraits|products` (redirect collision).
- Optional (not default): manual order — `orderRank` w/ `@sanity/orderable-document-list` or a simple `pinned` boolean sorted first. Only if Milo wants a non-chronological lead project.

### Phase 7 — SEO
- `artistHomeJsonLd`: `CollectionPage` + `ItemList` of all projects (`ListItem` → `artistProjectPath(lang, slug)`); drop category `hasPart`.
- `artistProjectJsonLd`: breadcrumb Artist › Project (drop category level); `artistCollectionJsonLd` deleted.
- Home metadata fallback description: from `artistPage.seo` → else first project's excerpt; og image fallback: newest project cover.
- `app/sitemap.ts`: `/artist` + `/artist/<slug>` (21 × 3 locales, w/ images); categories gone → total artist URLs 22 per locale.
- Canonicals/hreflang via `artistMetadata` unchanged (path fn now `(l) => artistProjectPath(l, slug)`).

### Phase 8 — tests & verification
- `e2e/artist.spec.ts`: rewrite —
  - home renders 21 cards' sr-only links; wheel/keys move front card; rail click jumps; front-card click → `/nl/artist/<slug>` w/ h1 = title;
  - `?p=<slug>` opens on that card; back link round-trip;
  - prev/next across category boundary (e.g. `platonic-twins` → neighbours by date);
  - 308: `/nl/artist/set-photography` → `/nl/artist`, `/nl/artist/set-photography/talvez-ao` → `/nl/artist/talvez-ao`;
  - sitemap has no category URLs, all project URLs 200.
- Vitest: `plainExcerpt` unit tests; existing 36 migration tests untouched.
- `npm run lint && npx tsc --noEmit && npm test && npm run build`; Playwright (`--trace off`) desktop 1440 + phone; screenshots of home (first card, card 7, mobile) for review.
- Perf check: home network panel — ≤ 7 full images on first load (Playwright `page.on('request')` count of `cdn.sanity.io/images` w/ `w>=1000`).

## Files touched (estimate)
- edit: `sanity/lib/queries.ts`, `sanity/types.ts` (typegen), `lib/routes.ts`, `next.config.ts`, `app/sitemap.ts`, `lib/artist/jsonld.ts`, `lib/artist/categories.ts` (keep CREDIT_ROLES; categories only for schema), `app/(frontend)/[lang]/artist/{page,load,layout}.tsx`, `components/artist/carousel/*`, `components/artist/project/{ProjectPage,ProjectHeader}.tsx`, `components/artist/shell/{Navigation,NavigationMobile,Footer}.tsx`, `components/artist/context/ArtistApp.tsx`, `lib/ui-strings/artist/*`, Studio structure + `artistProjectType.ts`, `e2e/artist.spec.ts`.
- move: `[category]/[slug]/page.tsx` → `[slug]/page.tsx`.
- delete: `[category]/page.tsx`, `components/artist/CategoryPage.tsx`, `ProjectRow.tsx`, `GalleryTitle.tsx`.
- No content migration needed (Sanity data unchanged).

## Risks
- Carousel feel w/ 21 cards: the stacked-depth look was tuned for few cards (`Z_DISTANCE 150`, back-fade over `halfTotal`). With N=21 `halfTotal` is large → back cards stay visible longer; may need `backDepth` relative to a fixed depth (e.g. 6 cards) instead of `halfTotal`. Tune visually in Phase 3.
- Background colour per project changes on every scroll step (0.8s transition) — fine, but check flashing on fast wheel.
- Old miloweiler.com stays as is → no redirects from that domain needed now.

## Phase 9 — visual testing (screenshots + Playwright)
Detail in `docs/artist-flat-navigation-plan.html` §9:
- **A. Baseline:** screenshots of the current site before the work starts.
- **B. Screenshot suite:** 17 states × 5 viewports (1440 / 1180 / 1024 / iPhone 13 / 360), saved as a contact sheet and checked against pass criteria.
- **C. Frame strips:** capture one scroll step, a fast wheel and a far jump to tune `BACK_VISIBLE`.
- **D. Visual regression:** a committed `e2e/artist-visual.spec.ts` with `toHaveScreenshot` on the stable parts (project header, nav, mobile menu, footer). The carousel is excluded because it's animated.
- **Per-commit gate:** every commit must pass its functional and screenshot checks. Repeat B and the e2e run against the Netlify host after deploy.
