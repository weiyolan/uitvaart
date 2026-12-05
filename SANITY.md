# Sanity CMS — operations & handoff

This site's content lives in Sanity (project `daxfkv44`, dataset `production`). The Studio is embedded at `/studio`. All page copy (nl/en/fr) is managed there; `lib/content.ts`, `lib/content-pages.ts` and `lib/constants.ts` remain in the repo **only** as the seed source.

## Architecture

- **Three parts, one domain**: `/[lang]` = Keuzescherm (switcher, `components/entry/`), `/[lang]/prive` + `/[lang]/diensten/*` = private website (route group `app/(frontend)/[lang]/(private)` with its own fonts, `globals.css`, Lenis), `/[lang]/corporate` = corporate website (own layout + `components/corporate/corporate.css`). The shared `[lang]/layout.tsx` only holds `<html>`, the theme script, Sanity live and the `TransitionCurtain` that carries the switcher's page transition. Links between the two sites are full page loads (`<a>`, not `<Link>`), so one site's stylesheet never lingers on the other.
- **Locales**: Dutch (default) has no URL prefix (`/`, `/prive`, `/artist/x`); English and French do (`/en/prive`, `/fr/artist/x`). `proxy.ts` serves unprefixed paths from the `[lang]=nl` routes (rewrite) and 308-redirects old `/nl/…` links to the unprefixed URL. All links are built in `lib/routes.ts` (`langPrefix`, `switchLangPath`). Single source of locales: `lib/i18n.ts`.
- **Field-level localization** via `sanity-plugin-internationalized-array` — one document per page/service; structure, slugs, figures and hero variants are shared across languages.
- **Documents** (all structure-controlled, fixed IDs):
  - `siteSettings` — business facts = the ONE source of Milo's contact/company data for all three sites (private + service footers, corporate header/sheet/menu/footer/ticket, artist contact window, JSON-LD, mails; normalised in `lib/business.ts`, no fallbacks in code), contact labels, footer texts, UI microcopy, default SEO. The artist chapter has no footer: it is always dark and has one Contact window (`components/artist/shell/Contact.tsx`).
  - `homePage` — landing sections (hero, philosophy, process, work, closing).
  - `service` ×3 (`service-uitvaart|portret|huwelijk`) — landing row + full detail page.
- **Data flow**: GROQ in `sanity/lib/queries.ts` projects documents into the legacy `SiteContent`/`ServicePage` shapes (`lib/site-types.ts`, derived from TypeGen). Pages fetch via `sanity/lib/live.ts` (`sanityFetch`) and pass props to the client components.
- **SEO**: per-locale `generateMetadata` (canonical + hreflang incl. x-default), `app/sitemap.ts`, `app/robots.ts`, JSON-LD via `lib/jsonld.ts` + `components/shared/JsonLd.tsx` (ProfessionalService / Service / FAQPage / BreadcrumbList). All metadata/JSON-LD fetches use `stega: false`; logic/serialized values are `stegaClean`-ed.
- **Visual editing**: `defineLive` + `<SanityLive />` + `<VisualEditing />` (draft mode) + the Presentation tool (`sanity/presentation/resolve.ts`).

## Corporate website

- React components in `components/corporate/`, rendered by `CorporateSite.tsx` (`/[lang]/corporate` and `/[lang]/corporate/work/[slug]`, which opens that case; opening a case on the page pushes that URL):
  - `sections/` (Header, Menu, Hero, Services, Clients, Work, Approach, QuoteTeaser, Voices, About, Faq, Contact, Footer, MobileBar, Preloader) and `overlays/` (CaseOverlay + CaseSheet, Lightbox, QuoteBuilder + `overlays/quote/*`, Toast, Cursor).
  - `state/CorpProvider.tsx` — `useCorp()`: content, Lenis smooth scroll, scroll/resize bus, sounds, toast, light/dark, menu, cross-section actions (`act.openQuote()`, `act.openCase(i)` …, registered by their owner with `useCorpAction`), image helpers; `state/quote-bridge.ts` + `quote/store.ts` share the quote form with the rest of the page.
  - `ui/` reusable pieces (SplitHeading, CorpImg, ContactCells, Arrow), `fx/` per-frame motion kept imperative inside hooks (liquid glass, goo cells/rows, line art, timeline, sound), `hooks/`, `lib/`.
  - `quote/pricing.ts` — pure price logic, tested against the original design engine (`npm test`; reference in `scripts/corporate/reference/engine.js`).
  - `styles/*.css` — the design stylesheet split per component, scoped under `.corp`; imported **only** by `CorporateSite.tsx`, in document order (the order keeps the original cascade).
- Content: `content/types.ts` (`CorporateContent`) ← `content/from-sanity.ts` (+ `quote-from-sanity.ts`) ← `CORPORATE_QUERY`. Empty fields fall back to the design's copy (`content/defaults.ts`, `menu.ts`, `approach.ts`, `work.ts`, `quote.ts`). **English first** (EN required, NL/FR fall back to EN). Headings take the accent word between `*asterisks*`. Phone/e-mail/WhatsApp come from `siteSettings.business`.
- Studio, organised like the page (yoga Studio UX guide, `studio/SANITY-UI.md` in weiyolan/yoga):
  - `corporatePage` (**Homepagina**): tabs in page order — 1. Bovenaan · 2. Diensten · 3. Klanten · 4. Projecten · 5. Werkwijze · 6. Offerte · 7. Reviews · 8. Over mij · 9. FAQ · 10. Contact · Menu & overal · Google (the corporate footer reads Bedrijfsgegevens only). Each tab holds that block's **title** (`xHeading`), its content and a collapsed **Kleine teksten** box. "Waar staat wat?" on top maps every chip to its tab.
  - `corporateCase` (**Projecten**, `slug` → its page) is reused by reference: `hero.project` (empty hero photo/caption = that project's cover, "client · title", city) and `reviews[].project` (empty "Soort & plaats" = discipline · city).
  - `corporateQuote` (**Offerte-instellingen**): tabs in the visitor's order — the block on the page, steps 1 → 4, ticket & sent, Prijzen. Prices/licence %/budget brackets drive the pricing; every option's texts (button, small text, ticket line …), the ⓘ example cards (text + photo) and all builder/ticket texts are editable. The options themselves (keys, which choices exist) stay in code (`content/quote.ts`).
  - Name, VAT, address, Instagram, phone and e-mail come from `siteSettings.business` (shared with the private site); texts used in several places ("Build your quote", "Call", "Close ×" …) live once in Menu & overal → Knoppen & zinnen.
- **Small texts** (`content/ui.ts`): every label/button/hint of the components, per area, EN defaults. The Studio fields are **generated** from these defaults (`sanity/schemaTypes/corporate-texts.ts`; field title = the text as it is on the site) and read back by `textsFrom()`. Adding a text = add it to `UI_DEFAULTS` / `QUOTE_UI_DEFAULTS` and read it from `content.ui` / `content.quoteUi`; no schema work. Strings without letters stay fixed; `{n}`-style placeholders are filled by `fill()`.
- Mail: quote requests get `mailSettings.corporateConfirmation` (per language), else the built-in quote wording.
- `npm run seed:corporate` (needs `SANITY_API_WRITE_TOKEN`) — or, with just `npx sanity login`, `npx sanity exec scripts/import-corporate.ts --with-user-token` — imports the design from `scripts/corporate/reference/` (content, photos, markup defaults): 198 `photo` documents (`corp-i-*`, `corp-g-*`, `corp-logo-*`), `corporatePage` and 22 cases. Creates only what is missing; `-- --force` overwrites, `-- --dry` prints counts. **`-- --patch`** fills what later versions read (missing design photos, case slugs, menu, approach, Offerte-instellingen, the hero's project) without touching edits, and moves the old "Titels per blok" (`headings.*`) into each tab (`*Heading`); until then the site still reads `headings.*`.
- The quote builder posts to `/api/contact` (`service: "corporate"`) → stored with `site: "corporate"` (Studio → Zakelijke aanvragen).

## Commands

```
npm run dev       # app + studio at http://localhost:3000/studio
npm run seed      # (re)populate the 5 documents from lib/content*.ts — OVERWRITES studio edits
npm run seed:corporate   # import the corporate design (photos, page, cases) — creates only what is missing
npm run seed:corporate -- --patch   # add fields introduced later (menu, approach, quote settings, slugs)
npm test          # vitest (corporate pricing, quote settings mapping, small texts)
npm run typegen   # regenerate sanity/types.ts after changing GROQ or schema
npm run build
```

After editing GROQ in `sanity/lib/queries.ts` or any schema, run `npm run typegen` and commit `sanity/types.ts`.

**Localized field shape (plugin v5):** the locale is stored on a dedicated `language` field, not `_key` (v4 stored it on `_key`). So queries filter with `field[language == $lang][0].value` and the seed writes `{ _key, _type: "internationalizedArray…Value", language, value }`. If you ever see a "migrate from v4 to v5" banner in the Studio, it means some values lack the `language` field — re-running `npm run seed` rewrites them in the v5 shape.

## Environment

`.env.local` (see `.env.example`):
- `NEXT_PUBLIC_SANITY_PROJECT_ID`, `NEXT_PUBLIC_SANITY_DATASET`, `NEXT_PUBLIC_SANITY_API_VERSION`
- `NEXT_PUBLIC_SITE_URL` — drives canonical/sitemap/JSON-LD URLs. Set to the real domain in production.
- `SANITY_API_READ_TOKEN` — runtime reads (live + draft mode).
- `SANITY_API_WRITE_TOKEN` — **seed script only**.

## Manual steps before/after deploy

1. **Netlify env vars** (Site settings → Environment): all `NEXT_PUBLIC_*` (with `NEXT_PUBLIC_SITE_URL=https://<your-domain>`) and `SANITY_API_READ_TOKEN`. **Do not** set `SANITY_API_WRITE_TOKEN` on Netlify.
2. **Sanity CORS** (sanity.io/manage → project → API → CORS origins): add `http://localhost:3000` and the production + deploy-preview Netlify origins, with credentials allowed.
3. **Token hygiene** (recommended): the token currently in `.env.local` is a read/write token that was shared in plaintext. Create a dedicated **Viewer** token for `SANITY_API_READ_TOKEN`, and **rotate** the write token. The browser only ever receives `SANITY_API_READ_TOKEN`, and only during an authenticated Draft Mode session — a Viewer token keeps that exposure read-only.
4. Deploy a **branch preview first** and confirm `/studio` loads in production (guards against the jsdom/parse5 serverless bug — `package.json` `overrides` preempt it; if it still 500s, drop `visionTool` from `sanity.config.ts`).

## Adding real photographs

Photographs live in a central **Beeldbibliotheek** (`photo` documents). Each photo holds the image (hotspot/crop), a localized SEO `alt` (managed **once**, reused everywhere), an internal title and optional credit. Everywhere an image appears — `filmFigure` scans, the service index frame, and `seo.ogImage` — is a **strong reference** to a `photo`, not an embedded image. In the Studio, pick (or create inline) a photo from the reference picker; the frontend swaps the striped placeholder for the real `next/image` automatically (`components/shared/SanityImage.tsx`, LQIP blur included). Queries dereference the photo back into the `{asset, hotspot, crop, alt}` shape the components consume, so adding photos needs no code change. Remote images are allow-listed in `next.config.ts` (`cdn.sanity.io`).

**Publish discipline:** references are strong — a `photo` that exists only as a draft resolves to `null` in the published site (placeholder shows, OG image omitted), so publish a photo together with the page that references it. Deleting a photo still in use is blocked by Sanity. Click-to-edit on an alt text in Presentation opens the `photo` document (alt's home), not the page.

## Studio UX

Adopted from the yoga Studio UX guide (`weiyolan/yoga`, branch `sanity-ui-guide`, `studio/SANITY-UI.md`). All in `sanity/components/StudioFields.tsx`, registered as `form.components.field` / `item` in `sanity.config.ts`:

- **Help behind ⓘ** — every single-value field `description` moves into a hover/tap popover after the title (`Help`). Boxes (objects) and lists (arrays) keep their description visible: it says where on the site that part is.
- **One-row fields** — short `string`/`number`/`url`/`date`/`slug`/`reference` fields render as `title | input | …` (CSS grid on Sanity's own markup; stacks below 300px). Text, booleans, option lists, arrays, objects and custom inputs keep full width.
- **NL | EN | FR tabs** on localized fields (replaces the old "Andere talen" toggle). Non-active languages get `display: none` — never dropped from `members`, so the plugin's add/translate actions keep working. A `·` on a tab = still empty. The plugin's language header and ⊖ remove-language button are hidden via CSS.
- **No releases / scheduled drafts** — one flow: edit the draft, then Publiceren.
- Everything wraps `renderDefault`, so comments, the "…" menu, validation and change bars are unchanged.

- **"Waar staat wat?" map** (`sanity/components/PageOverview.tsx`, page definitions in `sanity/components/overviews.tsx`) on top of Homepagina, each Dienst and Op elke pagina: the page on the website top → bottom, one block per section, every text/photo as a chip (green dot = filled). A chip jumps to its field (switches tab, nested tab, scrolls); a dashed chip lives in another document and opens it. Progress bar + count of texts without EN/FR. Collapsible (remembered per browser). **Keep `overviews.tsx` in sync** when a section is added/moved in `LandingApp.tsx` / `ServicePageApp.tsx`.
- **Tabs follow the page**, numbered like the map ("1. Bovenaan", "2. Waarom" …), each with an icon. The Dienstpagina tab has nested tabs per section. Boxes and lists keep their description visible (where on the site); single fields keep the ⓘ.
- **Fields the site never renders are `hidden`** (kept in the schema so data stays): `landing.overline/bodyTitle/paragraphs`, `philosophy.indexOverline`, `ui.navHow/navPackages/navFaq`.
- **Misplaced-by-history fields are labelled by where they show**, not where they're stored: `philosophy.pull` = the big line over the homepage photo gallery; `hero.cta` = the button in the closing section; `ui.navWhy`/`ui.navPiece` = captions under service gallery frames A/C; `note`/`indexImage`/`indexFig*` on a Dienst = its card at the bottom of the *other* service pages. Moving them would need a data migration; the map + titles make it unnecessary.
- **Presentation**: `mainDocuments` (no `locations` → no "Used on x pages" banner).
- Field names/paths are unchanged by the restructure: queries, data and `sanity/types.ts` shapes are the same.

Rules for new schema: Dutch titles named after what the visitor sees (“Kleine regel boven de titel”, not “Overline”); write a `description` saying *where on the site* and *what for*; add the field to the page map in `overviews.tsx` (+ "bv. …" / "Leeg = …"); only the default language is `required`; previews use `nlValue()` (never select an i18n array raw as `title`).

### Studio tools (Overzicht, Te doen, per-site preview)

- **Overzicht** (first tool, `sanity/components/Dashboard.tsx`): "Site bijwerken" button, Te doen counts, latest new messages, the three websites (open / edit live).
- **Site bijwerken** → `app/api/deploy/route.ts` → Netlify build hook. Needs **`NETLIFY_BUILD_HOOK_URL`** on Netlify (Site configuration → Build & deploy → Build hooks → add hook → copy URL → Environment variables). Server-side only. Auth without a browser secret: the logged-in Studio first writes a private `deploy.<uuid>` doc (`_type: "deployRequest"`), the route only calls the hook for a doc younger than 2 min (read with `SANITY_API_READ_TOKEN`). Status: `app/api/build-info` is prerendered at build time, so its `builtAt` only changes with a new deploy; the dashboard shows "Bezig…" while the latest request is newer than the live build (gives up after 20 min).
- **Inhoud → Te doen** (`sanity/todo.ts`, same filters as the dashboard counts): niet gepubliceerd, foto's zonder alt-tekst, ongebruikte foto's, corporate projecten zonder (hoofd)foto, vertalingen ontbreken. Filters run in the `drafts` perspective (use `_originalId` for "is a draft").
- **Corporate → Projecten** is a drag-and-drop pane (`CaseOrderPane.tsx`, also ↑ ↓): writes `order` 1…n on the published case + its draft, live after the next deploy. New cases get `order = max + 1`.
- **Beeldbibliotheek**: search, filter per website / "nergens gebruikt" / "zonder alt-tekst", a badge per site on each tile (`usePhotoUsage.ts`, one query, refreshed after upload/delete). Delete warnings name where a photo is still used.
- **Photo pickers** on corporate cases and artist projects only offer photos of that site + unused ones (`schemaTypes/photoFilter.ts`, sites in `sanity/sites.ts`).
- **Project → ⋯ → Alt-tekst voor alle foto's** (`BulkAltAction.tsx`): one alt per language on every photo of the project that has none (optionally replace existing).
- **Privé / Artist / Corporate** in the top bar: one Presentation tool per site, opening on its homepage.
- `artistProject.categories` is hidden (no longer used; data kept).

## Mailing & messaging

Owner / default recipient: `milo.weiler@gmail.com` (`lib/mail-config.ts`).

Flow of a contact-form request (`app/api/contact/route.ts`):
1. Validate (+ honeypot) → read **Mail & berichten** settings from Sanity.
2. **Store** it as a private `contactMessage` (`contactMessage.<uuid>`, needs `SANITY_API_MESSAGES_TOKEN`) so nothing is lost if mail fails.
3. **Send** via Resend: notification to the owner (if `notifyOwner`) + confirmation to the visitor (if `sendConfirmation`). Recipient = Studio `ownerEmail` → `CONTACT_TO_EMAIL` → default. Result is written back to the message (`delivery`). If mail fails but the message was stored, the visitor still sees success.

Studio structure (follows the website, most-used first, every page 1 click away):
`Nieuwe berichten` · `Alle berichten` · `Zakelijke aanvragen` ─ **Startpagina**: `Keuzescherm` ─ **Privé website, per pagina**: `Homepagina` · `Dienstpagina Uitvaart/Portret/Huwelijk` · `Op elke pagina` (= `siteSettings`: menu & labels, contact, footer, bedrijfsgegevens — also the corporate site's phone/e-mail in JSON-LD) ─ **Corporate website**: `Homepagina` · `Projecten` · `Offerte-instellingen` ─ `Beeldbibliotheek` (shared) ─ `Mail & berichten`.

- **Berichten**: readable card (who, service, answers, mail status, one-click *Antwoorden*), then status (Nieuw → Beantwoord → Gearchiveerd) + internal note. Created only by the site form; no duplicate action.
- **Mail & berichten** (singleton): owner address, mail-me / confirm-visitor switches, sender name, reply-to, per-language confirmation subject/heading/lead/closing (empty = built-in copy in `lib/contact-email.ts`).
- Env: `RESEND_API_KEY`, `CONTACT_FROM_EMAIL` (verified domain), `SANITY_API_MESSAGES_TOKEN`.
- Language tabs own the "add language" action (plugin `buttonLocations: []`): an empty tab shows "<Taal> toevoegen". A dot on a tab = still empty (red on NL when the field is required).
- Messages use `liveEdit`: status/notitie save instantly, no Publiceren.
