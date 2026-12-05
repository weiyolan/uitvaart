# Artist port: detailed implementation plan

_2026-12-05 · builds on `docs/artist-port-plan.md` · status: **waiting for approval and the decisions in §0**. Nothing in code or Sanity has been changed yet._

Sources: four read-only research passes (old repo inventory, new repo integration points, Sanity data and field-name measurement, version docs). The raw data is in the session scratchpad `sanity-map/`, which gets copied to `backups/` in Phase 0.

---

## What changes compared with the draft plan

The research corrected several of the draft's assumptions:

| Draft said | Reality | Effect on the plan |
|---|---|---|
| `artistPage` singleton holds all category texts | That costs about +42 field names. Five separate `artistCategory` documents that reuse existing top-level names cost about **+1**. | Use **`artistCategory` documents** plus a small `artistPage` singleton (§2). |
| Measure with `sanity:attrs --file`, merged with the dataset | The script has no merge. `--file` counts only that file. | Concatenate the files (current export + transformed) and add a `--merge` flag (§2.5). |
| Field names: 1,555 now | Confirmed: **1,556** after cleanup. The 12-04 backup still holds 1,836 (before cleanup). | Measured result for the recommended shape: **≈ 1,600–1,650 / 2,000**. |
| Load 7 fonts (Playfair, Instrument Sans, Space Mono + 4 local) | The live site uses only **serif = fiona, sans = brandon-grotesque, mono = space-mono** (`fontSettings`). Components use only `font-serif`, `font-sans` and `font-mono`. | Load only **3 font families**. Playfair, Instrument Sans and the Monotalic fonts are dropped (§4.4). |
| Images "only those projects use" | 841 distinct assets ≈ **1.75 GB** for art/docu/studio/bts + highlighted. events+corp add 559 assets ≈ 0.96 GB. | Image upload is the bulk of the migration. It is resumable and runs 4 uploads at a time (§3). |
| Alt per image | The main image is always also in `otherImages`. For 44 of 51 shared assets the two placements have **different** alt text. | `photo.alt` takes the alt from the `otherImages` placement. The main-image alt is dropped (it only appears on the card). |
| Hotspot/crop kept | Only 6 images have hotspot/crop, and no existing `photo` has them. Adding them costs +12 field names. | Keep them (6 images, and the +12 is in the budget). |
| Uploads keep their metadata | Default extraction would add 36 `metadata.exif.*` names. | Upload with `extract: ['lqip','palette']` and no exif. Measure 1 asset first (§3.4). |
| Switcher "swipe buttons per third" | The switcher has **no swipe logic**. The phone layout is just two stacked halves with a slanted cut. | Phase 5 is pure CSS/geometry plus the side array. No swipe work. |
| Old pages use ISR | No `revalidate` anywhere. It is a static build and Milo redeploys manually. | Follow the new site's model: `sanityFetch` (live) plus `generateStaticParams`. That is no change for Milo. |
| `location` → plain `city` | The values are translated ("Bruxelles, Belgique" / "Brussel, België"). | Keep an i18n `location` field (+~4). |
| Corporate never calls `SiteArrived` | It does (`CorporateSite.tsx:57`). | No fix needed. The artist layout mounts `SiteArrived site="artist"`. |

---

## 0. Decisions needed before starting

These are the 5 open questions from the draft plus 3 new ones. The recommended answer is in **bold**.

1. **Categories:** **art, docu, studio, bts**. "Highlighted" is currently *disabled* in the old site (`homepageConfig.highlighted.enabled = false`, 11 projects flagged). **Port the flag and the toggle, but leave it off.**
   - events + corp (21 projects, 559 images): **move them to `corporateCase`**. That costs ≈ +0 field names and +0.96 GB of images. They lose per-project SEO texts, `partnerLink`, `commissioned` and the grid positions. The alternative is to drop them and redirect to `/en/corporate`.
2. **URL:** **`/[lang]/artist`**, the same word in every language, like `/corporate`.
3. **Language:** **NL is the default / x-default**, and old EN-root URLs → `/en/artist/…`.
4. **Look:** **keep the artist look** (its own fonts, colours, cursor and dark mode), scoped to `.artist`.
5. **`miloweiler.com/`:** **→ `/en`**, the selection screen.
6. *(new)* **Panel order on the selection screen:** draft = Privé · Corporate · Artist. Recommended: **Privé · Artist · Corporate**. That keeps corporate on the right, where its text is right-aligned and visitors already expect it, and puts artist in the middle.
7. *(new)* **`minimalText`** (4 projects hide their credits): **keep it as `hideCredits`** (+1 field name).
8. *(new)* **Brandon Grotesque and Fiona are commercial fonts.** Is the web licence valid for a second site/domain? If not, swap them for close Google alternatives.

---

## 1. Phase 0: backup and preparation (½ day)

1. Owner: make both repos private.
2. `uitvaart/backups/sanity/`:
   - `erjr84ua-production-20261205.ndjson`: fetched via the public API (7.1 MB, 2,313 docs, image metadata only)
   - `daxfkv44-production-<date>.ndjson`: the existing pre-cleanup backup plus a fresh post-cleanup export
   - `README.md`: what each file is, the restore command `npx sanity dataset import <file> production --replace`, and a note that the images are only in `erjr84ua`.
3. Docs still to read before coding (the research flagged these as unverified):
   - `sanity-plugin-internationalized-array` README (v5 data shape: `language` field, random `_key` in Studio)
   - GSAP 3.13 ESM paths after `npm i gsap @gsap/react` (`gsap/Observer`, `gsap/Draggable`, `gsap/InertiaPlugin`, `gsap/SplitText`, `gsap/ScrollTrigger`)
   - Netlify: Next redirects with `has: host` behind `@netlify/plugin-nextjs`
4. Add the devDependency `@playwright/test`, using the pre-installed browser and the version that matches it. Add `e2e/` and `playwright.config.ts` (desktop 1440×900 + iPhone 13).

**Commit:** `Phase 0: Sanity backups (erjr84ua + daxfkv44), restore README, Playwright setup`

---

## 2. Phase 1: Sanity schema in `daxfkv44` (1 day)

### 2.1 `artistProject` (new document type, `sanity/schemaTypes/documents/artistProjectType.ts`)

Field names reuse existing top-level paths where they can, because every new path costs a slot under the 2,000 limit.

| Field | Type | From (old) | New field names |
|---|---|---|---|
| `title` | string, required | title | 0 |
| `discipline` | string | subTitle | 0 |
| `slug` | slug (source title, `lib/slug.ts`) | slug | 0 |
| `categories` | string[], list bts/docu/studio/art, max 1 | cat | 0 |
| `date` | date | date | +1 |
| `location` | internationalizedArrayString | location | ≈ +4 |
| `description` | internationalizedArrayText | description | 0 |
| `cover` | ref → `photo` | mainImage | 0 |
| `gallery[]` | object `artistShot` {`photo` ref, `border` bool, `position{lg{x,y,width,height},sm{…}}`} | otherImages | +19 |
| `credits[]` | object {`role` (list: by, album, directed, produced, designed, created, commissioned, artist), `names` string[]} | 8 separate arrays | +8 |
| `partnerLink` | url (on the first "by") | partnerLink | +1 |
| `highlighted` | boolean | highlighted | +1 |
| `hideCredits` | boolean | minimalText | +1 |
| `seo` | `seo` (existing object) | seoTitle / seoDescription | 0 |

Dropped: `commissionedBool` (never shown), `developed` (no data), `seoImage` (no data), `grid` / `gridCols` (constant 24/24 within scope), `gridSize`, `by` (it becomes `credits[role=by]`).

Studio:
- Dutch title "Project (artist)".
- Preview: `title` · category · year, media `cover.image`.
- Ordering by date desc.
- A `credits` item preview shows "Geregisseerd door: A, B".
- A Dutch description per field.

### 2.2 `artistCategory` (new document type, 4–5 documents, ids `artistCategory-<cat>`)

| Field | Type | From |
|---|---|---|
| `key` → use `slug` | slug, fixed: set-photography / portraits / products / personal-work / highlighted | categories.js |
| `name` | internationalizedArrayString | categoryNames.<cat> |
| `title` | internationalizedArrayString (short label) | categoryNames.<cat>Short. Check first whether `title` is already used as an i18n array path; otherwise use a new `shortName` (+~4) |
| `description` | internationalizedArrayText | categoryNames.<cat>Description |
| `cover` | ref → photo | homepageConfig.<cat>.image |
| `bgColor` | string (hex, validated) | homepageConfig.<cat>.bgColor, or the palette fallback **computed during migration** |
| `order` | number | the order from categories.js |
| `seo` | seo | categorySeo.<cat> |

- Computing `bgColor` at migration time means the frontend never needs `metadata.palette`. The only remaining runtime use of palette is `ProjectCarousel:231`, which is dead.
- Highlighted is a pseudo-category: it is an `artistCategory` doc with slug `highlighted`, whose projects are `highlighted == true`.

### 2.3 `artistPage` (singleton, `_id: "artistPage"`)

- `showHighlighted` (boolean, default false)
- `seo` (seo): for the carousel page `/[lang]/artist`

### 2.4 Wiring

- `sanity/schemaTypes/index.ts`: register the 3 types.
- `sanity.config.ts`:
  - `artistPage` → `SINGLETON_TYPES`.
  - `artistCategory` → `LOCKED_TYPES`, so no new categories can be made without code.
- `sanity/structure.ts`: new divider **"Artist website"** with:
  - "Overzicht & instellingen" (artistPage)
  - "Categorieën" (artistCategory list, sorted on `order`)
  - "Projecten" (artistProject, `S.documentTypeList` with a filter per category as child lists: "Set-fotografie", "Portretten", "Producten", "Persoonlijk werk")
- `sanity/components/overviews.tsx`:
  - `ARTIST_SECTIONS`: carousel page (seo, highlighted toggle), and per category `there(label, {type:"artistCategory", id})` chips for name, description, cover and colour.
  - Export `ArtistOverviewInput`, set as `components.input` on `artistPage`.
- `sanity/presentation/resolve.ts`: routes `/:lang/artist`, `/:lang/artist/:category`, `/:lang/artist/:category/:slug`.
- Entry: `entryPageType.ts` gets `artistSide` via the existing `side()` factory. The group labels become "1. Links · Privé / 2. Midden · Artist / 3. Rechts · Corporate" (depends on decision 6). `ENTRY_SECTIONS` gets a third block. This costs ≈ +0 field names: the `artistSide.*` subpaths are new, so in practice about +6.
- `npm run typegen` → `sanity/types.ts`, `schema.json`.

### 2.5 Measuring before migrating (gate)

1. `scripts/attribute-report.ts`: add `--merge <file>` (repeatable), which concatenates the docs before counting. Add a unit test.
2. `scripts/migrate/artist-import.ts --dry --out tmp/artist-transformed.ndjson` (from §3) writes the transformed docs, including stub `sanity.imageAsset` docs with only the metadata that will be uploaded.
3. `npm run sanity:attrs -- --file backups/sanity/daxfkv44-<post-cleanup>.ndjson --merge tmp/artist-transformed.ndjson --schema schema.json`
4. **Gate:** ≤ 1,800. If the count is higher, the fallbacks in order are: (a) compact `position` to `[x,y,w,h]` (−8), (b) drop `border`/`position` and use a fixed grid (−20), (c) drop hotspot/crop (−12).

**Commit:** `Phase 1: artistProject / artistCategory / artistPage schema, Studio section + overview, entryPage.artistSide, attrs --merge`

---

## 3. Phase 2: content migration (1 day, of which ~1–2 h is upload time)

### 3.1 Script `scripts/migrate/artist-import.ts`

Same pattern as `import-corporate.ts` and `b-cleanup.ts`. Flags:
- `--dry` (default): read and transform, print a plan, and optionally `--out`
- `--apply`: needs `SANITY_API_WRITE_TOKEN`
- `--only <slug>`
- `--include-corporate` (decision 1)
- `--skip-images` (only docs, assuming the assets are already there)

`package.json`: `"migrate:artist": "tsx --env-file-if-exists=.env.local scripts/migrate/artist-import.ts"`.

Structure, split into small pure functions with vitest tests in `scripts/migrate/artist-transform.test.ts`:
1. `readOld()`: `@sanity/client` to `erjr84ua`, no token, `useCdn:false`. GROQ selects only `project`, `categoryNames`, `categorySeo`, `homepageConfig`, with asset expansion (`_id, url, originalFilename, mimeType, size, metadata{palette, dimensions}`).
2. `selectProjects(cat ∈ kept ∪ highlighted)`
3. `i18n(obj, type)`:
   - `{en,fr,nl}` → `[{_key: lang, _type: "internationalizedArray<Type>Value", language: lang, value}]`
   - Empty or whitespace-only languages are skipped. The order is nl, en, fr.
4. `photoDoc(placement)`:
   - id `photo-artist-<assetHash>`
   - `title` = `originalFilename` without extension
   - `image{asset ref, hotspot?, crop?}`
   - `alt` = alt of the `otherImages` placement (falling back to mainImage alt)
   - `credit: "Milo Weiler"`
   - One photo per asset, deduplicated.
5. `projectDoc(p)`: id `artist-<slug>`, mapping §2.1, `credits` built from the 8 arrays in a fixed role order, and the `gallery` keys taken from the old `_key`.
6. `categoryDocs()`, `artistPageDoc()`: `bgColor` = override → palette.darkMuted.background (cover) → `#1a1a1a`.
7. `corporateCaseDoc(p)` (with `--include-corporate`):
   - id `corporateCase-artist-<slug>`
   - `client` = by.join(", "), `categories` ev/br, `year`, `city` = EN location
   - `order` after the existing cases
   - Photos `photo-artist-<hash>`, cover the same way

### 3.2 Images

- Per unique asset:
  - Check whether `daxfkv44` already has it (`*[_id == $assetId]`): asset ids are sha1-based, so an identical upload gets the same id.
  - If not, download `asset.url` as a stream → `client.assets.upload('image', stream, {filename: originalFilename, extract: ['lqip','palette']})`.
  - Then verify that the returned `_id` equals the old id. If it differs, keep a mapping table in `tmp/artist-asset-map.json`.
- 4 uploads at a time (p-limit), retry with backoff on 429/5xx, and a progress log. Re-running skips what exists, so the script is **safe to stop and restart**.
- The largest file is 22 MB, which is fine (max 5 min/upload).

### 3.3 Documents

- Transactions of ≤ 50 docs or ≤ 3 MB, `createOrReplace` for our own fixed ids, and ≤ 10 transactions/s.
- Order: photos → categories → projects → artistPage → (corporateCases).
- The `entryPage.artistSide` content is set via `setIfMissing` patch (overline/title/line/cta NL/EN/FR from `ENTRY_DEFAULTS`, plus a cover photo).

### 3.4 Run order

1. `npm run sanity:usage` (baseline)
2. Fresh export `daxfkv44` → `backups/sanity/` (commit)
3. `--dry --out` → field-name gate (§2.5) and review of the plan output (number of docs/assets per category)
4. `--apply --only <one-small-art-project>` → check field names again with `sanity:usage` (this is where the real exif/palette cost is visible) → Studio spot check
5. `--apply` (everything) → `sanity:usage` → spot-check 3 projects per category in Studio (alt NL/EN/FR, hotspot, credits, gallery order)

**Commit:** `Phase 2: artist-import migration script (+ tests), run log` (the run log goes to `docs/`, without the token)

---

## 4. Phase 3: artist chapter (4–6 days)

### 4.1 Routes (`app/(frontend)/[lang]/artist/`)

| File | Type | Content |
|---|---|---|
| `layout.tsx` | server | fonts (§4.4), `import "@/components/artist/styles/artist.css"`, `<div className="artist {fontVars}" data-mode>`, `<SiteArrived site="artist"/>`, `<ArtistLenis>`, `<ArtistCursor/>`, `<ArtistHeader/>` |
| `page.tsx` | server | `ARTIST_HOME_QUERY` → `<CardCarousel categories/>` (client), sr-only h1 + category nav, JSON-LD |
| `[category]/page.tsx` | server | `generateStaticParams` → locales × category slugs (visible ones). `notFound()` for unknown slugs, and for `highlighted` when `showHighlighted` is false. `ARTIST_CATEGORY_QUERY` → `ProjectList`. |
| `[category]/[slug]/page.tsx` | server | `generateStaticParams` → locales × (category, slug) from `ARTIST_PROJECT_PATHS_QUERY`. `notFound()` when the project's category ≠ the URL category (the old site did not check this). `ARTIST_PROJECT_QUERY` → `<ProjectPage>`. |

- `params` is a Promise (`await params`), as in the existing pages.
- `generateMetadata` on every page: title, description, `alternates: {canonical, languages: languageAlternates(...)}`, OG 1200×630 from `seo.ogImage ?? cover`, robots noIndex.
- `dynamicParams`: not set, following the existing pattern. Unknown slugs → `notFound()`.
- `useSearchParams` only in the client lightbox, inside `<Suspense>` (otherwise the build fails).

### 4.2 Data (`sanity/lib/queries.ts`, `defineQuery`, written out in full for TypeGen)

- `ARTIST_HOME_QUERY($lang)`: categories (order asc) with `name`, `short`, `description`, `cover{photo projection}`, `bgColor`, `count(projects)`, `year(latest)`, `showHighlighted`.
- `ARTIST_CATEGORY_QUERY($lang,$cat)`: category + projects (date desc) {title, discipline, slug, date, by-credit, cover}.
- `ARTIST_PROJECT_QUERY($lang,$slug)`: project + `gallery[]{border, position, photo->{alt, asset->{_id,url,metadata{lqip,dimensions}}, hotspot, crop}}` + siblings `*[_type=="artistProject" && $cat in categories]|order(date desc).slug.current`.
- `ARTIST_PROJECT_PATHS_QUERY`, `ARTIST_SITEMAP_QUERY`.
- Language fallback: `coalesce(x[language==$lang][0].value, x[language=="en"][0].value, x[language=="nl"][0].value)`. EN comes first because the artist content was written in EN.
- Static params and sitemap use `client.withConfig({useCdn:false, stega:false, perspective:"published"})` (the existing pattern).

### 4.3 Components (`components/artist/`, TS)

| New file | From (old) | Notes |
|---|---|---|
| `carousel/CardCarousel.tsx` | CardCarousel.jsx (434) | `"use client"`, `useGSAP` + Observer. `.kill()` instead of `.disable()`. Clear the 800 ms timeout. Global selectors `[data-transition=…]` → refs/scope inside `.artist`. Don't call setState on every tick, only when the index changes. Lenis `stop()` on mount via `useLenis`. Replaces `dynamic(ssr:false)`: no window access during render (mount guard). |
| `carousel/CarouselCard.tsx` | 241 | `SplitText.create(..., {type:"lines", autoSplit:true, mask:"lines", onSplit})` in `useGSAP`. `router.push` → `<Link>` + prefetch. |
| `carousel/CategoryList.tsx`, `ScrollHint.tsx`, `AsciiMarkers.tsx` | 134/30/29 | Ticker in `useGSAP`. "Scroll" → ui-strings. |
| `list/ProjectList.tsx` + `ProjectRow.tsx` | `[category]/index.js` + ProjectRow (107) | ScrollTrigger in `useGSAP`. Hairline hover state. Pipe nav with short/long labels. |
| `project/ProjectHeader.tsx` | [slug] :299-361, :423-434 | server: back / prev / next, title, by + partnerLink |
| `project/ProjectDetails.tsx` | [slug] :362-384, :485-508 | server: credits table with `hideCredits`, "and"/"et"/"en" join via ui-strings |
| `project/ProjectGallery.tsx` | ProjectGrid (90) + Photo (:436-482) | client: grid on `position.sm/lg` with breakpoint 648. ScrollTrigger reveal. Click → `openAt(i)`. Masonry dropped (in scope, `grid` is always true). |
| `project/useLightbox.ts` | [slug] :36-224 | `?photo=N` via `window.history.pushState`/`replaceState` (Next 16 syncs this with `useSearchParams`, with no server round trip). Back closes. Deep link supported. Lenis stop/start. Swipe Observer. `vanish` cross-fade. |
| `project/Lightbox.tsx` | ProjectCarousel (475, ~330 dead) | dialog, focus trap, Escape/arrows, Draggable y + Inertia close, `html.carousel-open` → `.artist[data-lightbox]` |
| `project/LightboxStage.tsx` | ProjectPicture (132) | prev/next, zoom controls |
| `project/ZoomableImage.tsx` + `lib/artist/zoomMath.ts` | 270 + 37 | `ref` as a prop (React 19), `useImperativeHandle`. Kill the tween on unmount. Unit tests for zoomMath. |
| `project/Thumbs.tsx` + `PictureThumb.tsx` + `lib/artist/horizontalLoopCenter.ts` | 75 + 42 + 232 | `data-lenis-prevent`. Revert the context of the loop. |
| `project/PictureIndicator.tsx` | 62 | |
| `ArtistImage.tsx` | SanityImage (63) + next-sanity-image | `next/image` via the existing loader; `urlFor(photo)` applies hotspot/crop. Blur from lqip. `withVanity` → vanity filename in the URL (SEO). |
| `ArtistCursor.tsx` | Cursor (114) | Mounted in the artist layout and removed from `body` on unmount (navigating to another chapter). |
| `ArtistHeader.tsx`, `ArtistFooter.tsx` | Navigation/Footer2 (subset) | wordmark → `/[lang]` (selection screen), category links, links to Privé/Corporate, `LangSwitch` (the existing generic one), theme toggle. Footer: `siteSettings.business` (email, phone, Instagram, VAT), no legal/about/contact. |
| `ArtistLenis.tsx` | `_app` ReactLenis | `<ReactLenis root options={{autoRaf:false, wheelMultiplier:.9}}>`, `gsap.ticker.add(t => lenis.raf(t*1000))`, `lagSmoothing(0)`, `lenis.on('scroll', ScrollTrigger.update)`, cleanup on unmount |
| `lib/artist/gsap.ts` | `_app` registrations | One `"use client"` module: `gsap.registerPlugin(useGSAP, Observer, ScrollTrigger, SplitText, Draggable, InertiaPlugin)`, imported by each artist client component. ScrollToPlugin, Flip and MotionPath are not used, so they are not added. |
| `lib/artist/categories.ts` | categories.js | `CAT_SLUG` map + types `ArtistCat`. Labels come from Sanity, fallbacks from ui-strings. |

Not ported (dead or out of scope): `CategoryDescriptions` (hidden), `TransitionOverlay`, `transitionContext` (only `depthReveal` → local state in CardCarousel), `PageWrapper`, `useDimensions` (→ a small `useRect`), `useLocalStorage`, `Spinner cube` (the class does not exist → use the lqip blur), react-masonry-css, react-hot-toast, tailwind-merge (→ `clsx`-free string concatenation, as in the existing code).

React 19 / StrictMode: every effect is in `useGSAP` (`gsap.context` revert) or has its own cleanup. Event handlers get `contextSafe`. Check: `next dev`, open each page twice, and look for no duplicate Observers/tickers (`gsap.ticker` callback count in the console).

### 4.4 Styling

- **Fonts** in `artist/layout.tsx`, preloaded only under `/[lang]/artist`:
  - `next/font/local` Fiona Regular (`size-adjust: 150%` → `declarations: [{prop:'size-adjust', value:'150%'}]`) → `--af-serif`
  - `next/font/local` Brandon Grotesque 400/500/700 → `--af-sans`
  - `next/font/google` Space Mono 400 → `--af-mono`
  - The woff2 files are copied to `components/artist/fonts/` (the new repo has no `public/`).
- **`components/artist/styles/artist.css`**, plain CSS like the corporate site. globals.css has no `@theme`, so no Tailwind dependency is added. The old Tailwind classes get converted:
  - Tokens on `.artist`: `--a-bg #FCF9EE`, `--a-fg #3C0B03`, `--a-accent #7A9688`, `--a-link #3C0B03`, … `.artist[data-mode="dark"]` uses the dark values (bg #2A0803, fg #FCF9EE, link #cf9530). The values are the current `siteSettings` values, now static.
  - The old Tailwind utility classes become BEM-like class names under `.artist` (`.a-card`, `.a-row`, …). Alternatively use Tailwind 4 utilities from globals.css, but globals.css is only loaded by the private site, so that does not work. Plain CSS is the honest choice. Custom screens become media queries 350 / 420 / 480 / 648 px. Keyframes (`cursor-bounce`, `loading-bar`, `wiggle`, …) are prefixed `a-`.
  - **Guard against globals.css** (it stays loaded after client navigation from the private site): `.artist` sets its own `font-family`, `font-size`, `line-height`, `letter-spacing`, `color` and a full-viewport `background`. `body:has(> … .artist)` sets the body background. No generic class names (`.nav`, `.overline`, `.display`, `.wrap`, `.reveal`, `.lang`).
  - Do **not** port the `* {margin:0;padding:0}` reset or `body{overflow:overlay}`. Margins are set explicitly per component.
  - Lenis CSS: `lenis/dist/lenis.css` (as in SmoothScroll).
- **Dark mode:** a toggle in ArtistHeader, `localStorage['mw-artist-mode']`. `NO_FLASH_THEME` in `[lang]/layout.tsx` gets the `.artist` variant, following the existing `.corp` MutationObserver pattern. The carousel page forces dark (`data-force="dark"`), as the old `force-dark` did.

### 4.5 Labels (`lib/ui-strings`)

- New `artist` block in `en.ts`, `nl.ts` and `fr.ts`, with all strings from the inventory (~35 keys):
  - `nav.galleries`, `nav.back`, `nav.prev`/`prevShort`, `nav.next`/`nextShort`
  - `credits.{year,location,album,directed,produced,designed,created,commissioned,artist,by,and}`
  - `lightbox.{gallery(title),close,prevImage,nextImage,zoom,zoomIn,zoomOut,resetZoom,exitZoom,openPhoto}`
  - `cursorView`, `scroll`, `projectCount.{one,other}`, `region`, `skip`, `breadcrumbHome`
- The existing key test covers it automatically (it requires all 3 languages).

### 4.6 Routes helper (`lib/routes.ts`)

- `Site = "private" | "corporate" | "artist"`
- `artistPath(lang)`, `artistCategoryPath(lang, cat)`, `artistProjectPath(lang, cat, slug)`
- `siteHomePath` gets the artist case.
- TypeScript then flags `ENTRY_DEFAULTS.sides`, `SITE_BG` and `FOCUS`, so all spots are forced.

**Commits (split up so each can be reviewed):**
- 3a: routes + data + server parts (list/detail without animation)
- 3b: carousel
- 3c: lightbox + zoom + thumbs
- 3d: cursor/header/footer/dark mode/fonts

---

## 5. Phase 4: three-way selection screen (1–2 days)

- `lib/entry-content.ts`:
  - `ENTRY_DEFAULTS[*].sides.artist` (NL/EN/FR texts)
  - `SITE_BG.artist = {light:"#FCF9EE", dark:"#2A0803"}`
  - `centerWord` is used once per seam (2×)
- `TransitionCurtain.tsx`: `isDark("artist")` → `localStorage['mw-artist-mode']==="dark"`.
- `Switcher.tsx`:
  - `sides: SwitcherSide[]` (length 3)
  - The cookie regex gets `artist`.
  - `sw-last-${i?…}` → `sw-last-${side.site}`.
  - Render the rule/"of" per seam: `sides.slice(1).map`.
- `switcher.css`, geometry for N=3, with order per decision 6:
  - Variables `--t1/--b1` (seam 1) and `--t2/--b2` (seam 2), each an `@property` for transitions.
  - Default `--t1:37% --b1:30% --t2:70% --b2:63%`.
  - Polygons:
    - left `(0 0, t1 0, b1 100%, 0 100%)`
    - middle `(t1 0, t2 0, b2 100%, b1 100%)`
    - right `(t2 0, 100% 0, 100% 100%, b2 100%)`
  - `data-hot=<site>` moves both seams so the hot panel gets about 46%. `data-go=<site>` opens it to 100%.
  - Per-panel `.sw-img inset` (crops per third), text width `min(26vw, 380px)`.
  - The middle panel's text is centred.
  - The two `.sw-rule` and `.sw-or` sit at their own seam.
  - **Phone** (`max-width:760px`, `max-aspect-ratio:4/5`): 3 rows with slanted horizontal seams (`0 var(--t1)` → `100% var(--b1)`, …) at ~34/66%. `.sw-line` stays hidden. Text per row, `.sw-img` insets per third.
- `app/(frontend)/[lang]/page.tsx`: third side, with `FOCUS.artist`, `ENTRY_QUERY` adding `artistSide{…}`, and `ENTRY_FALLBACK_PHOTO_QUERY.artist` = the cover of `artistCategory-portraits`. The `artistSide` photo is set via the migration.
- `lib/jsonld.ts` `entryJsonLd`: third `Offer` ("Artistic, set and portrait photography" → `artistPath`).
- `overviews.tsx` `ENTRY_SECTIONS`: "Midden · artist website".

**Commit:** `Phase 4: three-way selection screen (Site "artist", Switcher N sides, CSS geometry desktop + phone)`

---

## 6. Phase 5: SEO and go-live (1–2 days)

### 6.1 Search data

- JSON-LD (`lib/jsonld.ts`):
  - `artistCollectionJsonLd` (CollectionPage + ItemList) per category
  - `artistProjectJsonLd` (CreativeWork + `ImageObject[]` with `contentUrl` vanity URL, `creator`/`copyrightHolder` Person, `contentLocation`, `dateCreated`)
  - Reuse `breadcrumbs()`.
- `app/sitemap.ts`: `/artist`, categories, projects × alternates. `images:` = cover + gallery URLs (`?w=1600&auto=format`). Exclude noIndex.
- `robots.ts`: no change.

### 6.2 Redirects (`next.config.ts` `redirects()`, 308 via `permanent:true`)

- Config redirects run **before** `proxy.ts`, so old URLs are caught before the locale proxy sends them to `/nl/…`.
- The `has: [{type:"host", value:"(www\\.)?miloweiler\\.com"}]` condition is only needed if the new site gets **another domain as well**. If miloweiler.com becomes the only domain, these paths don't overlap with new routes (new paths always start with nl/en/fr; the old FR/NL artist paths become `/fr/artist/…`). Recommendation: keep the host condition for safety.
- All rules are static. The old config-time Sanity fetch goes away.

```ts
const CAT = "set-photography|portraits|products|personal-work|highlighted";
[
  { source: "/",                                  destination: "/en", permanent: true },       // decision 5
  { source: `/:cat(${CAT})`,                      destination: "/en/artist/:cat", permanent: true },
  { source: `/:cat(${CAT})/:slug`,                destination: "/en/artist/:cat/:slug", permanent: true },
  { source: `/:lang(fr|nl)/:cat(${CAT})`,          destination: "/:lang/artist/:cat", permanent: true },
  { source: `/:lang(fr|nl)/:cat(${CAT})/:slug`,    destination: "/:lang/artist/:cat/:slug", permanent: true },
  { source: "/:lang(fr|nl)?/(about|contact)",      destination: "/:lang/artist", ... },  // en case separately, without :lang
  { source: "/:lang(fr|nl)?/(legal-notice|terms-of-use|cookie-notice)", destination: "/en/artist" },
  // legacy (statically carried over)
  { source: "/corporate-events/:path*", destination: "/en/corporate", ... },
  { source: "/commissioned", destination: "/en/artist/set-photography" },
  { source: "/personal",     destination: "/en/artist/personal-work" },
  { source: "/projects/:cat/:slug", destination: "/en/artist/:cat/:slug" },
  { source: "/projects/:cat",       destination: "/en/artist/:cat" },
  // /commissioned|personal/<slug>: generated statically from the migration output (`lib/artist/legacy-redirects.json`, ~40 entries)
  // events/brand: `/:lang?/(events|brand)/:slug` → corporate case (generated JSON) or `/:lang/corporate`
]
```

- `lib/artist/legacy-redirects.json` is generated by `artist-import --apply`. It is committed and loaded statically into `next.config.ts`, with no network call at build time.
- Test: `scripts/check-redirects.ts`, which takes all old URLs from the old sitemap (`erjr84ua` projects × 3 locales + legacy) and checks each one against `next start` → 308 → 200.

### 6.3 Go-live

1. Netlify deploy preview of the branch: run the full Playwright suite plus the redirect check against it.
2. Netlify (owner):
   - Add the `miloweiler.com` + `www` domain to the new site.
   - Add `analoog.miloweiler.com` → a 301 to `miloweiler.com` (Netlify redirect on the domain).
   - Set `NEXT_PUBLIC_SITE_URL=https://miloweiler.com`.
   - Sanity CORS origin for the new domain.
3. The old Netlify site stays available on `*.netlify.app` for a few weeks.
4. Search Console: submit the sitemap, and do a change of address if the domain changes.
5. Afterwards: remove `/studio` from the old repo, archive `weiyolan/miloweiler`, and keep `erjr84ua` (read-only, no deletion).

**Commit:** `Phase 5: artist JSON-LD, sitemap with images, static 308 redirects for miloweiler.com + check script`

---

## 7. Testing

| What | How | When |
|---|---|---|
| Unit | vitest: `artist-transform` (i18n, credits, dedup, ids, bgColor), `zoomMath`, `attribute-report --merge`, ui-strings key check (exists), redirect table (sources → destinations) | each phase, `npm test` |
| Types/build | `npm run typegen`, `npx tsc --noEmit`, `npm run build` (catches Suspense/useSearchParams errors) | each phase |
| Sanity | `npm run sanity:usage` before/after, `sanity:attrs --merge` gate | Phase 1–2 |
| E2E (Playwright, `e2e/artist.spec.ts`, `e2e/entry.spec.ts`) | Desktop 1440×900 + iPhone 13, NL/EN/FR:<br>carousel: `mouse.wheel` + `expect.poll` index, keys, touch swipe (CDP `Input.dispatchTouchEvent`)<br>list → project<br>lightbox: open/next/prev, `?photo=N` deep link, Back closes, Escape<br>zoom: double-click, wheel, reset<br>thumbnail loop<br>cursor label<br>curtain transition<br>3-way switcher: hover, click → right chapter, cookie "last visited"<br>console without errors/warnings<br>no duplicate GSAP tickers | Phase 3–5 |
| Regression of private + corporate | Text snapshot per page before/after (same method as the labels change), plus screenshots of the selection screen | Phase 4–5 |
| Redirects | `scripts/check-redirects.ts` against `next start` and the deploy preview | Phase 5 |
| Visual | Screenshots of old vs new site side by side (carousel, list, project, lightbox) at the same viewport, for Milo | end of Phase 3 |

---

## 8. Order, commits and estimate

| # | Phase | Days | Gate before continuing |
|---|---|---|---|
| 0 | Backup + setup | ½ | backups committed, decisions settled |
| 1 | Schema + measure | 1 | field names ≤ 1,800 measured (`--merge`) |
| 2 | Migration | 1 | `sanity:usage` OK, Studio spot check, backup before `--apply` |
| 3 | Artist chapter (3a–3d) | 4–6 | build + E2E artist green |
| 4 | 3-way switcher | 1–2 | E2E entry + private/corporate text snapshot unchanged |
| 5 | SEO + redirects + go-live | 1–2 | redirect check 100 %, deploy preview OK |
| | **Total** | **≈ 9–13** | |

- All of it goes on `ccr-2efd6b23-ev7csz` in `weiyolan/uitvaart`, one commit per (sub)phase, pushed after each phase.
- `weiyolan/miloweiler` stays unchanged until after go-live.

**Risks:**
- Upload time and bandwidth (1.75–2.7 GB). The script is resumable.
- Font licence (decision 8).
- Field-name count after upload differs from the estimate. That's why step 4 in §3.4 does one project first.
- globals.css leaking into `.artist` after client navigation (§4.4 guard + E2E test "private → artist").
