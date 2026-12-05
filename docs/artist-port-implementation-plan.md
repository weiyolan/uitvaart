# Artist port: detailed implementation plan

_2026-12-05 · v2, decisions settled · builds on `docs/artist-port-plan.md` · nothing in the code or in Sanity has been changed yet_

## 0. Decisions (settled 2026-12-05)

| # | Decision |
|---|---|
| Scope artist | **bts (set-photography, 18) + art (personal-work, 3)** → `/[lang]/artist`. That is 21 projects and **478 images ≈ 0.84 GB**. |
| docu + studio | Stay in the old studio for now and can be ported later. The script is built so that adding a category later is a flag. |
| events + corp | For now **only the SEO texts** go to the 18 existing `corporateCase`s (§3.3). No photos, no new cases. The 3 missing projects (Blendclub XL 2024, KRAAK KRAAK KRAAK, Allemaal Amerikaans) are passed on to Milo. |
| Highlighted | **Not ported.** No flag, no `/highlighted`. |
| Old studio `erjr84ua` | **Left untouched.** No backup, no changes. It is only read via the public API (GROQ + CDN downloads). |
| Old repo / miloweiler.com | **Left alone for now.** No redirects, no domain move, no archiving. Only work on the new site. |
| URL | `/[lang]/artist/<category>/<slug>` |
| Language | NL default / x-default, plus EN and FR, like the rest |
| Look | **1:1 the old site** ("copy-paste behind `/artist`"): same markup, Tailwind classes, fonts, colours, cursor and dark mode, scoped to `.artist` |
| Migration script | Built for reuse: later content (docu/studio, corporate photos, the 3 missing cases) goes through the same script with a flag. |
| Selection screen | Update the existing one to 3 panels: **Privé · Artist · Corporate** |
| Credits | Port and show all of them (no `minimalText`/hide) |
| Font licences | Out of scope |

Sources: four read-only research passes (old repo, new repo, Sanity data + field-name measurement, version docs). The raw data is in the session scratchpad `sanity-map/`. It is temporary and is not committed, because the old studio needs no backup.

---

## 1. Phase 0: preparation (¼ day)

1. A fresh export of the **new** studio `daxfkv44` → `backups/sanity/daxfkv44-production-<date>.ndjson` + `README.md` (restore: `npx sanity dataset import <file> production --replace`). This only protects the new studio before the migration.
2. Docs still to read (flagged as unverified by the research):
   - `sanity-plugin-internationalized-array` v5 README (data shape `language`, `_key`)
   - GSAP 3.13 ESM paths after `npm i gsap@^3.13 @gsap/react`
   - Tailwind 4: `@import "tailwindcss/utilities" source(none)` + `@source` for one subtree, and the v3→v4 class renames from the upgrade guide
3. Playwright: add `@playwright/test` (matching the pre-installed browser), `playwright.config.ts` (desktop 1440×900 + iPhone 13), `e2e/`.

**Commit:** `Phase 0: daxfkv44 backup + restore README, Playwright setup`

---

## 2. Phase 1: schema in `daxfkv44` (¾ day)

Every new field path costs a slot under the 2,000 field-name limit (1,556 today), so existing top-level names are reused where possible. The research measured the full 4-category version at ≈ +43 → 1,599. With 2 categories and no highlighted it will come out a little lower.

### 2.1 `artistProject` (new, `sanity/schemaTypes/documents/artistProjectType.ts`)

| Field | Type | Old | New paths |
|---|---|---|---|
| `title` | string, required | title | 0 |
| `discipline` | string | subTitle | 0 |
| `slug` | slug (`lib/slug.ts`) | slug | 0 |
| `categories` | string[], list `bts`/`art` (later docu/studio), exactly 1 | cat | 0 |
| `date` | date | date | +1 |
| `location` | internationalizedArrayString | location (translated, e.g. "Bruxelles, Belgique") | ≈ +4 |
| `description` | internationalizedArrayText | description | 0 |
| `cover` | ref → `photo` | mainImage | 0 |
| `gallery[]` | `artistShot` {`photo` ref, `border` bool, `position{lg{x,y,width,height},sm{…}}`} | otherImages | +19 |
| `gridCols` | {lg, sm} number | gridCols | +2 |
| `credits[]` | {`role` list: by, album, directed, produced, designed, created, developed, commissioned, artist · `names` string[]} | 9 separate arrays | +8 |
| `partnerLink` | url | partnerLink | +1 |
| `seo` | existing `seo` object | seoTitle / seoDescription | 0 |

- Dropped: `commissionedBool` (never shown), `seoImage` (no data), `highlighted`, `minimalText`, `grid` (always true in scope; the Masonry variant is not ported), `gridSize`.
- Studio:
  - Title "Project (artist)".
  - Preview: title · category · year, media cover.
  - Ordered by date desc.
  - Credit preview "Geregisseerd door: A, B".
  - Dutch help texts.

### 2.2 `artistCategory` (new, 2 documents `artistCategory-bts`, `artistCategory-art`, locked type)

Replaces `categoryNames` + `homepageConfig` + `categorySeo`. It reuses existing top-level names, so the cost is ≈ +1.

| Field | Type | Old |
|---|---|---|
| `slug` | slug, fixed `set-photography` / `personal-work` | categories.js |
| `name` | i18n string | categoryNames.<cat> |
| `shortName` | i18n string | categoryNames.<cat>Short |
| `description` | i18n text | categoryNames.<cat>Description |
| `cover` | ref → photo | homepageConfig.<cat>.image (or the latest project) |
| `bgColor` | string hex | homepageConfig.<cat>.bgColor → else `palette.darkMuted.background`, **computed during migration** (no runtime palette needed) |
| `order` | number | order from categories.js |
| `seo` | seo | categorySeo.<cat> |

### 2.3 `artistPage` (singleton `artistPage`)

- `seo` for `/[lang]/artist`, filled from `pageSeo.home` of the old site.
- `components.input = ArtistOverviewInput`.

### 2.4 `corporateCase`: one addition

- `seo` (existing object, ≈ +0 paths), so the per-project SEO texts of events/corp are not lost.
- `generateMetadata` of `corporate/work/[slug]` uses `seo` first, with the current fallback.

### 2.5 `entryPage`

- `artistSide` via the existing `side()` factory (≈ +6).
- Groups "1. Links · Privé / 2. Midden · Artist / 3. Rechts · Corporate".

### 2.6 Wiring

- `schemaTypes/index.ts`: register the 3 types.
- `sanity.config.ts`:
  - `artistPage` → `SINGLETON_TYPES`.
  - `artistCategory` → `LOCKED_TYPES`.
- `sanity/structure.ts`: divider **"Artist website"** with:
  - Overzicht (artistPage)
  - Categorieën
  - Projecten, with child lists "Set-fotografie" / "Persoonlijk werk"
- `sanity/components/overviews.tsx`:
  - `ARTIST_SECTIONS`: carousel page SEO, plus `there()` chips per category for name, description, cover and colour.
  - `ENTRY_SECTIONS` gets "Midden · artist website".
- `sanity/presentation/resolve.ts`: `/:lang/artist`, `/:lang/artist/:category`, `/:lang/artist/:category/:slug`.
- `npm run typegen`.

### 2.7 Measuring (gate before Phase 2)

1. `scripts/attribute-report.ts`: add `--merge <file>` (repeatable; concatenates docs before counting) + a unit test.
2. `npm run migrate:artist -- --dry --out tmp/artist.ndjson` writes the transformed docs plus stub imageAssets with only the metadata that will be uploaded.
3. `npm run sanity:attrs -- --file backups/sanity/daxfkv44-<date>.ndjson --merge tmp/artist.ndjson --schema schema.json`
4. **Gate ≤ 1,800.** If the count is higher, the fallbacks in order are:
   - compact `position` to `[x,y,w,h]` (−8)
   - drop hotspot/crop (−12)
   - drop `location` i18n → string (−4)

**Commit:** `Phase 1: artistProject / artistCategory / artistPage, corporateCase.seo, entryPage.artistSide, Studio section + overview, attrs --merge`

---

## 3. Phase 2: content migration (1 day, of which ~1 h is upload time)

### 3.1 Script `scripts/migrate/artist-import.ts`

- Same pattern as `import-corporate.ts` / `b-cleanup.ts`.
- Flags:
  - `--dry` (default)
  - `--apply` (needs `SANITY_API_WRITE_TOKEN`, already saved)
  - `--only <slug>`
  - `--cats bts,art` (default; `docu,studio` later)
  - `--corporate-seo` (events+corp: SEO → existing corporateCase)
  - prepared for later, not run now: `--cats docu,studio`, `--corporate-photos`, `--corporate-new`
  - `--out <file>`
- `package.json`: `"migrate:artist": "tsx --env-file-if-exists=.env.local scripts/migrate/artist-import.ts"`.
- The old studio is read **without a token** via `createClient({projectId:"erjr84ua", dataset:"production", useCdn:false, apiVersion:"2024-01-01"})`: read-only, no mutations possible.
- Pure transform functions with vitest tests (`scripts/migrate/artist-transform.test.ts`):
  - `i18n(obj, "String"|"Text")`:
    - `{en,fr,nl}` → `[{_key: lang, _type: "internationalizedArray<T>Value", language: lang, value}]`
    - Empty languages are skipped. Order nl, en, fr.
  - `photoDoc(asset, placement)`:
    - id `photo-artist-<assetHash>`
    - `title` = filename without extension
    - `image{asset, hotspot?, crop?}`
    - `alt` = alt of the `otherImages` placement (falling back to mainImage alt). For 44 of 51 shared images the two differ; the gallery alt describes the photo itself.
    - `credit: "Milo Weiler"`
    - One photo per asset.
  - `projectDoc(p)`:
    - id `artist-<slug>`, mapping §2.1
    - credits in a fixed role order; `by` + `partnerLink` stay linked
    - gallery `_key` = the old `_key`
  - `categoryDoc(cat)`, `artistPageDoc()`
  - `corporateMatch(p, cases)` + `corporateSeoPatch(p, case)` (§3.3)

### 3.2 Images

- For each unique asset:
  - Does `daxfkv44` already have the `_id`? Asset ids are sha1-based, so identical bytes give the same id. If yes, skip it.
  - Otherwise stream from the CDN → `client.assets.upload('image', stream, {filename: originalFilename, extract: ['lqip','palette']})`. Exif is not extracted (that would add +36 field names).
- Keep the old→new asset id map in `tmp/artist-asset-map.json`, in case an id comes out different.
- 4 at a time, retry with backoff on 429/5xx, progress log. **Safe to stop and restart.**
- Volume:
  - artist: 478 assets / 0.84 GB
  - corporate: none for now (SEO only)

### 3.3 events + corp → SEO of existing `corporateCase`s

- Only `seo.metaTitle` / `seo.metaDescription` (NL/EN/FR) from the old `seoTitle` / `seoDescription`.
- Written as a patch with `setIfMissing`, so SEO texts Milo has already written are never overwritten.
- Fixed match map `oldSlug → corporateCase _id` in the script. The `--dry` output shows it for review.

| Old project | Existing case |
|---|---|
| Mastercard & SCEWC | mastercard-global-smart-city-expo-world-congress |
| Teamday VRT Studio's | vrt-studio-team-day |
| 20km through Brussels | vrt-20-km-through-brussels |
| Blendclub XL (2026) | vrt-blendclub-xl |
| Mastercard & ECES | mastercard-uk-excellence-in-consumer-engagement-summit |
| Come Back at Film Festival Oostende | eyeworks-come-back-film-festival-oostende |
| Fungtional Autumn Event | fungtional-autumn-event |
| Fungtional Product Launch | fungtional-product-launch |
| The Brand ReFitCo | refitco-the-brand-refitco |
| 70 jaar TV | vrt-70-years-of-television |
| VRT Retiree Reunion | vrt-retiree-reunion |
| Vlaanderen Feest 2024 | vrt-vlaanderen-feest |
| KU Leuven 600 Years | ku-leuven-600-years-wetenschap-is-overal |
| Miko Coffee Roaster | miko-coffee-miko-coffee-roaster |
| Mastercard at Money20/20 Europe 2026 | mastercard-global-money20-20-europe |
| MNM - Back to the 90's | mnm-back-to-the-90-s |
| Padelfinale in Bar August | vrt-padel-final-at-bar-august |
| Plan VRT - Foodmaker Keynote | foodmaker-vrt-plan-vrt-foodmaker-keynote |

- 18 of the 21 old projects have a case; Blendclub XL 2024 has none (the existing Blendclub case is the 2026 edition).
- **Not ported, passed on to Milo:** Blendclub XL 2024, KRAAK KRAAK KRAAK, Allemaal Amerikaans.
- Prepared in the script for later (not run now): `--corporate-photos` (fill photos into empty cases) and `--corporate-new` (create the missing cases).

### 3.4 Writing

- Transactions of ≤ 50 docs / ≤ 3 MB, ≤ 10/s.
- `createOrReplace` only for our own fixed ids (`photo-artist-*`, `artist-*`, `artistCategory-*`, `artistPage`). Patches (`setIfMissing`) for existing docs (`corporateCase-*` seo, `entryPage`).
- Order: assets → photos → categories → projects → artistPage → corporate SEO patches → `entryPage.artistSide` (`setIfMissing`, texts from `ENTRY_DEFAULTS` + the cover of set-photography).

### 3.5 Run order

1. `npm run sanity:usage` (baseline)
2. Backup (Phase 0)
3. `--dry --out` → field-name gate + review of counts and the corporate match table
4. `--apply --only <small art project>` → `sanity:usage` (the real metadata cost) → Studio check
5. `--apply --corporate-seo` (everything) → `sanity:usage` → Studio spot check: 3 projects per category + 3 corporate cases (SEO NL/EN/FR)

**Commit:** `Phase 2: artist-import (artist + corporate SEO), tests, run log in docs/`

---

## 4. Phase 3: artist chapter = the old site 1:1 behind `/artist` (4–5 days)

The principle is **copy, then adapt as little as possible**:
- Same JSX structure, Tailwind classes, GSAP timings and texts.
- What changes:
  - JS → TS
  - Pages Router → App Router (server data, client components)
  - Sanity shape → the new GROQ projections
  - Effects → `useGSAP` (cleanup for React 19 StrictMode)
  - Labels → ui-strings
  - about/contact/legal links dropped

### 4.1 Routes (`app/(frontend)/[lang]/artist/`)

| File | Content |
|---|---|
| `layout.tsx` | fonts (§4.4), `import "@/components/artist/styles/artist.css"`, `<div className="artist {fontVars}" data-mode>`, `<SiteArrived site="artist"/>`, `<ArtistLenis>`, `<ArtistNav/>`, `<ArtistCursor/>` |
| `page.tsx` | category carousel (old `pages/index.js`): sr-only h1 + category nav, `CardCarousel`, JSON-LD |
| `[category]/page.tsx` | project list (old `[category]/index.js`). `generateStaticParams` = locales × `set-photography`/`personal-work`. Unknown slug → `notFound()`. |
| `[category]/[slug]/page.tsx` | project + lightbox (old `[slug].js`). Params from `ARTIST_PROJECT_PATHS_QUERY`. Category ≠ the project's category → `notFound()`. |

- `await params`.
- `generateMetadata` everywhere: title/description from `seo`, `alternates` via `languageAlternates`, OG 1200×630, robots.
- `useSearchParams` only inside `<Suspense>`.
- No `revalidate`, following the existing `sanityFetch` model. Milo's Netlify deploy works as before.

### 4.2 Data (`sanity/lib/queries.ts`, `defineQuery`, written out)

- `ARTIST_HOME_QUERY`: categories (order) + name/shortName/description/cover/bgColor + `count(projects)` + year of the latest project.
- `ARTIST_CATEGORY_QUERY`: category + projects (date desc) {title, discipline, slug, date, credits[role=="by"], partnerLink, cover}.
- `ARTIST_PROJECT_QUERY`: all fields + `gallery[]{border, position, photo->{alt, asset->{_id,url,metadata{lqip,dimensions}}, hotspot, crop}}` + slugs in the same category (prev/next).
- `ARTIST_PROJECT_PATHS_QUERY`, `ARTIST_SITEMAP_QUERY`.
- Language fallback: `coalesce(x[language==$lang][0].value, x[language=="en"][0].value, x[language=="nl"][0].value)`. EN comes second because the artist content was written in EN.
- A thin `toOldShape()` adapter turns the projection into the props the copied components expect: `alt` as a string, `image` with `asset.url`/`metadata`. That keeps the component diffs small.

### 4.3 Components (`components/artist/`, a 1:1 copy with the old structure)

| New | Old (lines) | Adaptations |
|---|---|---|
| `carousel/CardCarousel.tsx` | 434 | `useGSAP` + Observer `.kill()`; clear the 800 ms timeout; `[data-transition=…]` selectors only within `.artist` (scope); setState only on index change; `useLenis()?.stop()`; mount guard instead of `dynamic(ssr:false)` |
| `carousel/CarouselCard.tsx` | 241 | `SplitText.create({type:"lines", autoSplit, mask:"lines", onSplit})` in `useGSAP`; `router.push` → `<Link>` |
| `carousel/CategoryList.tsx`, `ScrollHint.tsx`, `AsciiMarkers.tsx` | 134/30/29 | ticker in `useGSAP`; "Scroll" → ui-strings; `animate-bounce` defined (it was missing from the old config) |
| `ProjectRow.tsx`, `GalleryTitle.tsx`, `Layout.tsx` | 107/17/17 | ScrollTrigger in `useGSAP`; `twMerge` stays (dependency `tailwind-merge`, small) or becomes string concatenation |
| `project/ProjectPage.tsx` (client shell) + server parts `ProjectHeader`, `ProjectDetails` | `[slug].js` 533 | split per the inventory: header (299-361), details (362-384, 485-508), gallery (386-391, 436-482), lightbox controller (36-224). Dead code is removed. All credits shown. |
| `project/useLightbox.ts` | [slug] 36-224 | `?photo=N` via `history.pushState`/`replaceState` (synced with `useSearchParams` in Next 16); Back closes; deep link; Lenis stop/start; swipe Observer; `vanish` cross-fade |
| `ProjectGrid.tsx` | 90 | as-is, `useGSAP` |
| `ProjectCarousel.tsx` | 475 (~330 dead) | dialog/focus trap/keys/Draggable+Inertia as-is; `html.carousel-open` → `.artist[data-lightbox]` |
| `ProjectPicture.tsx`, `ZoomableImage.tsx`, `lib/artist/zoomMath.ts` | 132/270/37 | `ref` as a prop (React 19); kill the zoom tween on unmount; zoomMath unit tests |
| `ProjectPictures.tsx`, `PictureThumb.tsx`, `PictureIndicator.tsx`, `lib/artist/horizontalLoopCenter.ts` | 75/42/62/232 | revert the loop context; `data-lenis-prevent` |
| `SanityImage.tsx` | 63 + next-sanity-image | `next/image` via the existing `lib/sanity-image-loader.ts`; `urlFor` (hotspot/crop); lqip blur; vanity filename (`withVanity`) |
| `Cursor.tsx` | 114 | mounted in the artist layout; removes itself from `body` when leaving the chapter |
| `ArtistNav.tsx` / `NavigationMobile.tsx` / `NavToggle.tsx` | 131/178/67 | the same look; links: wordmark → `/[lang]` (selection screen), categories, **Privé** and **Corporate** instead of About/Contact; `LangSwitch` = the existing generic one in the old styling; `ThemeToggle` (33) |
| `Footer.tsx` | Footer2 191 | the same look; data from `siteSettings.business` (email, phone, Instagram, VAT, Google review); legal and contact links dropped |
| `ArtistLenis.tsx` | `_app` | `<ReactLenis root options={{autoRaf:false, wheelMultiplier:.9}}>` + `gsap.ticker` (`lagSmoothing(0)`) + `ScrollTrigger.update` on scroll; cleanup |
| `lib/artist/gsap.ts` | `_app` registrations | `"use client"`, `registerPlugin(useGSAP, Observer, ScrollTrigger, SplitText, Draggable, InertiaPlugin)` |
| `lib/artist/categories.ts` | categories.js | `bts↔set-photography`, `art↔personal-work` (+ docu/studio ready for later) |

Not ported:
- dead or empty code: `CategoryDescriptions` (hidden), `TransitionOverlay`, `transitionContext` (→ local state), `PageWrapper`, `useLocalStorage`, `Spinner cube` (class did not exist)
- dropped functionality: Masonry, Toaster, highlighted, about/contact/legal

StrictMode check: in `next dev`, every page opened twice should leave no duplicate Observers or ticker callbacks.

### 4.4 Styling: the old look 1:1, scoped

- **Fonts** in `artist/layout.tsx`, preloaded only under `/artist`. These are what the old site actually uses (`fontSettings`):
  - `next/font/local` Fiona Regular (`declarations: size-adjust 150%`) → `--font-serif-family`
  - `next/font/local` Brandon Grotesque 400/500/700 → `--font-sans-family`
  - `next/font/google` Space Mono 400 → `--font-mono-family`
  - The woff2 files are copied to `components/artist/fonts/`.
- **`components/artist/styles/artist.css`**, keeping the copied Tailwind classes:
  ```css
  @import "tailwindcss/theme" layer(theme);
  @import "tailwindcss/utilities" layer(utilities) source(none);
  @source "../";                                   /* only components/artist + app/.../artist */
  @source "../../../app/(frontend)/[lang]/artist";
  @custom-variant dark (&:where(.artist[data-mode=dark], .artist[data-mode=dark] *));
  @theme {
    --breakpoint-xs: 480px; --breakpoint-mobl: 420px; --breakpoint-mobm: 350px;
    --color-background: rgb(var(--color-background-rgb)); /* … foreground, accent, link, surface, muted, white */
    --font-sans: var(--font-sans-family), ui-sans-serif, system-ui; /* serif, mono */
    --tracking-max: .25em;
    --animate-loading-bar: …; --animate-wiggle: …; --animate-outline-pulse: …; --animate-border-pulse: …; --animate-bounce: …;
    /* + shadows top-xl, top-2xl, 3xl, inner-3xl and bg blackWhite */
  }
  ```
  - **No preflight** (`tailwindcss/preflight` is not imported). The old reset is ported **scoped**: `.artist, .artist :where(*) { margin:0; padding:0; box-sizing:border-box }`. That keeps margins and spacing the same as before.
  - The colour tokens are the current `siteSettings` values, now static on `.artist` / `.artist[data-mode=dark]`:
    - light: bg #FCF9EE, fg #3C0B03, accent #7A9688, link #3C0B03, …
    - dark: bg #2A0803, fg #FCF9EE, link #cf9530, …
  - The portfolio part of the old `globals.css`, scoped under `.artist`: cursor, focus-visible, skip-link, scrollbar, selection, Lenis rules, spinner, reduced-motion, `html.carousel-open` → `.artist[data-lightbox]`.
  - **Tailwind 3 → 4 class renames** in the copied files: `shadow-sm`→`shadow-xs`, `rounded`→`rounded-sm`, `outline-none`→`outline-hidden`, `ring`→`ring-3`, `*-opacity-*`→`/opacity`, `flex-shrink`→`shrink`, … Done by running `npx @tailwindcss/upgrade` on a temporary copy of the old components, then copying the result.
  - The generated utilities are global classes, but only for classes that exist in artist files. They are the same definitions as the private site's Tailwind, so they don't conflict. No `--color-*` names exist in the new site yet (checked).
  - **Guard against globals.css** of the private site (it stays loaded after client navigation): `.artist` sets its own font-family, size, line-height, letter-spacing, colour and a full-height background. `body:has(.artist)` gets the artist background. There is an E2E test for private → artist → corporate.
- **Dark mode:** `ThemeToggle` writes `localStorage['mw-artist-mode']`. `NO_FLASH_THEME` in `[lang]/layout.tsx` gets the `.artist` variant, the same as the existing `.corp` MutationObserver. The carousel page forces dark (`force-dark` → `data-force="dark"`), as before.

### 4.5 Labels (`lib/ui-strings`)

- New `artist` block in `en.ts` / `nl.ts` / `fr.ts` with the existing texts from the old site (inventory §5, ~40 keys):
  - nav: galleries, back, prev/next (+ short)
  - credits: year, location, album, directed, produced, designed, created, developed, commissioned, artist, by, and
  - lightbox: gallery, close, prev/next image, zoom ×5, open photo
  - cursorView, scroll, projectCount one/other, region "Brussels — Antwerp — Belgium", skip, breadcrumb home, footer titles, theme toggle
- The existing key test checks that all 3 languages are complete.

### 4.6 `lib/routes.ts`

- `Site = "private" | "corporate" | "artist"`
- `artistPath`, `artistCategoryPath`, `artistProjectPath`
- `siteHomePath` + artist
- TypeScript then forces the remaining spots (`ENTRY_DEFAULTS.sides`, `SITE_BG`, `FOCUS`).

**Commits:**
- 3a: routes + data + list/detail pages (static)
- 3b: carousel
- 3c: lightbox/zoom/thumbs
- 3d: nav/footer/cursor/dark mode/fonts

---

## 5. Phase 4: existing selection screen → 3 panels (1–1½ days)

- `lib/entry-content.ts`:
  - `ENTRY_DEFAULTS[*].sides.artist`, NL/EN/FR (overline/title/line/cta)
  - `SITE_BG.artist = {light:"#FCF9EE", dark:"#2A0803"}`
- `TransitionCurtain.tsx`: `isDark("artist")` reads `mw-artist-mode`.
- `Switcher.tsx`:
  - `sides: SwitcherSide[]`
  - The cookie regex gets `artist`.
  - `sw-last-${side.site}` instead of index l/r.
  - A `.sw-rule` + `.sw-or` ("of") per seam (`sides.slice(1)`).
  - Real `<a href>` stays. `choose()` is unchanged.
- `switcher.css`, order **Privé · Artist · Corporate**:
  - `@property --t1 --b1 --t2 --b2`. Default `37% 30%` / `70% 63%` (two parallel diagonals, as today).
  - Polygons:
    - private `(0 0, t1 0, b1 100%, 0 100%)`
    - artist `(t1 0, t2 0, b2 100%, b1 100%)`
    - corporate `(t2 0, 100% 0, 100% 100%, b2 100%)`
  - `data-hot=<site>`: both seams move so the hot panel gets about 46%. `data-go=<site>`: the panel opens to 100% (the existing 640 ms).
  - `.sw-img` insets per third, and text max-width `min(26vw,380px)`.
  - Artist text is centred, in its own typography (Fiona/Brandon/Space Mono variables loaded on `.sw-root`).
  - The hover dim of the other panels is generalised (`:not([data-hot=x])`).
  - **Phone** (`max-width:760px`, `max-aspect-ratio:4/5`): 3 rows with two slanted horizontal seams (~34/66%). `.sw-img` insets per row, `.sw-line` hidden, the last-visited tag per row.
- `app/(frontend)/[lang]/page.tsx`:
  - third side `{site:"artist", href: artistPath(lang)}`
  - `ENTRY_QUERY` + `artistSide{…}`
  - `ENTRY_FALLBACK_PHOTO_QUERY.artist` = cover of `artistCategory-bts`
- `lib/jsonld.ts` `entryJsonLd`: third Offer "Set and artistic photography" → `artistPath`.

**Commit:** `Phase 4: selection screen with 3 panels (Privé · Artist · Corporate), desktop + phone`

---

## 6. Phase 5: SEO on the new site (½–1 day)

- JSON-LD (`lib/jsonld.ts`, schema-dts):
  - `artistCollectionJsonLd` (CollectionPage + ItemList) per category
  - `artistProjectJsonLd` (CreativeWork + `ImageObject[]` with vanity `contentUrl`, creator/copyrightHolder Person, contentLocation, dateCreated, contributors from credits)
  - `breadcrumbs()`
  - The same content as the old site, ported.
- `app/sitemap.ts`: `/artist`, 2 categories, 21 projects, all with `alternates.languages`, plus `images:` (cover + gallery, `?w=1600&auto=format`). Exclude noIndex.
- `corporate/work/[slug]` metadata uses `corporateCase.seo` (§2.4).
- **No redirects, no domain work**: miloweiler.com and the old repo stay as they are. A later go-live gets its own plan, including 308 redirects; the URL mapping is already known.

**Commit:** `Phase 5: artist JSON-LD + sitemap with images, corporateCase SEO`

---

## 7. Testing

| What | How | When |
|---|---|---|
| Unit | vitest: artist-transform (i18n, credits, dedup, ids, bgColor, corporate match/patch), zoomMath, attrs `--merge`, ui-strings key check | each phase |
| Types/build | `npm run typegen`, `npx tsc --noEmit`, `npm run build` | each phase |
| Sanity | `sanity:usage` before/after, attrs gate | Phase 1–2 |
| E2E Playwright (`e2e/artist.spec.ts`, `e2e/entry.spec.ts`) | desktop 1440×900 + iPhone 13, NL/EN/FR:<br>carousel: wheel + `expect.poll`, keys, touch swipe via CDP<br>list → project<br>lightbox: `?photo=N` deep link, Back closes, Escape, arrows<br>zoom: double-click / wheel / reset<br>thumbnail loop<br>cursor label "View"<br>dark mode without flash<br>curtain transition<br>3-panel switcher: hover, click → right chapter, "last visited" cookie<br>console without errors<br>private → artist → corporate without style leaks | Phase 3–5 |
| Visual 1:1 | old site (`npm run build && start` of the old repo locally, read-only) vs new `/en/artist`: screenshots at the same viewports (carousel, list, project, lightbox, mobile) side by side | end of Phase 3 |
| Regression private + corporate | text snapshot per page before/after + corporate case pages (SEO in `<head>`) | Phase 2, 4 |

## 8. Order and estimate

| # | Phase | Days | Gate |
|---|---|---|---|
| 0 | Preparation | ¼ | backup new studio committed |
| 1 | Schema + measure | ¾ | field names ≤ 1,800 |
| 2 | Migration (artist + corporate SEO) | 1 | usage OK, Studio check, corporate match table approved |
| 3 | Artist chapter (3a–3d) | 4–5 | build + E2E + visual 1:1 |
| 4 | 3-panel selection screen | 1–1½ | E2E entry, private/corporate unchanged |
| 5 | SEO | ½–1 | sitemap/JSON-LD validated |
| | **Total** | **≈ 7½–9½** | |

- Everything goes on `ccr-2efd6b23-ev7csz` in `weiyolan/uitvaart`, one commit per (sub)phase, pushed after each phase.
- `weiyolan/miloweiler` and `erjr84ua` are only read.

**Risks:**
- Upload time: ~0.84 GB, resumable.
- The real metadata field-name cost (step 4 in §3.5 does one project first).
- Tailwind 3→4 renames causing visual differences (caught by the visual 1:1 comparison).
- globals.css leaking in after client navigation (scope guard + E2E).

---

## 9. Status (2026-12-05): implemented

All phases are done on `ccr-2efd6b23-ev7csz`.

- **Migration:** 21 projects, 480 photos, 2 categories and `artistPage` are in `daxfkv44`, and SEO is on 18 corporateCases. Field names are at 1,607 of 2,000. Logs are in `docs/runs/`.
- **Images:** downloaded with `?q=100`. The public CDN only serves a compressed copy at the bare URL, and raw originals need an old-studio token, which was deliberately not used.
- **Slugs:** normalized to ASCII (`talvez-Ão` → `talvez-ao`).
- **Selection screen:** the `entryPage` document doesn't exist yet. The artist panel uses `ENTRY_DEFAULTS` and the cover of `artistCategory-bts`.
- **Checks:** `npm run build` passes. `npx vitest run` passes 36 tests. `npm run e2e` (`e2e/artist.spec.ts`, `e2e/entry.spec.ts`) passes 20 tests on desktop and iPhone 13.
- **Known differences from the old site:**
  - Space Mono now really loads; the old site fell back to the system monospace.
  - The nav has Privé and Corporate in place of About and Contact. The category dropdown works on hover (it was dead on the old site).
  - The footer drops legal, contact, WhatsApp, Unsplash and LinkedIn.
  - The Google review button only shows if a URL is added (`siteSettings.business` has no field for it).
- **Content note:** the old `blendclub-xl-2026` SEO title says "2024". It was copied as-is onto `vrt-blendclub-xl`.
