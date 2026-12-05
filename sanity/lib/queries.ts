import { defineQuery } from "next-sanity";

/* All queries project Sanity documents into the exact shapes the components
   already consume (legacy SiteContent / ServicePage contracts), localized via
   the internationalized-array pattern:
     coalesce(field[language == $lang][0].value, field[language == "nl"][0].value, "")
   Queries are fully written out (no string-building) so TypeGen can analyze
   them statically. */

export const HOME_QUERY = defineQuery(`{
  "settings": *[_type == "siteSettings"][0]{
    "contact": {
      "overline": coalesce(contactSection.overline[language == $lang][0].value, contactSection.overline[language == "nl"][0].value, ""),
      "title": coalesce(contactSection.title[language == $lang][0].value, contactSection.title[language == "nl"][0].value, ""),
      "body": coalesce(contactSection.body[language == $lang][0].value, contactSection.body[language == "nl"][0].value, ""),
      "callBtn": coalesce(contactSection.callBtn[language == $lang][0].value, contactSection.callBtn[language == "nl"][0].value, ""),
      "mailBtn": coalesce(contactSection.mailBtn[language == $lang][0].value, contactSection.mailBtn[language == "nl"][0].value, ""),
      "callHref": coalesce("tel:" + business.phone, ""),
      "mailHref": coalesce("mailto:" + business.email, ""),
      "lines": [
        {
          "k": coalesce(contactSection.phoneLabel[language == $lang][0].value, contactSection.phoneLabel[language == "nl"][0].value, ""),
          "v": coalesce(business.phoneDisplay, ""),
          "href": coalesce("tel:" + business.phone, "")
        },
        {
          "k": coalesce(contactSection.emailLabel[language == $lang][0].value, contactSection.emailLabel[language == "nl"][0].value, ""),
          "v": coalesce(business.email, ""),
          "href": coalesce("mailto:" + business.email, "")
        },
        {
          "k": coalesce(contactSection.studioLabel[language == $lang][0].value, contactSection.studioLabel[language == "nl"][0].value, ""),
          "v": coalesce(business.streetAddress + ", " + business.postalCode + " " + business.city, ""),
          "href": ""
        },
        {
          "k": coalesce(contactSection.instagramLabel[language == $lang][0].value, contactSection.instagramLabel[language == "nl"][0].value, ""),
          "v": coalesce(business.instagramHandle, ""),
          "href": coalesce(business.instagramUrl, "")
        }
      ]
    },
    "foot": {
      "tagline": coalesce(footer.tagline[language == $lang][0].value, footer.tagline[language == "nl"][0].value, ""),
      "legal": [
        coalesce(business.vatNumber, ""),
        coalesce(business.bankName + " " + business.iban, "")
      ],
      "rights": coalesce(footer.rights[language == $lang][0].value, footer.rights[language == "nl"][0].value, ""),
      "made": coalesce(footer.made[language == $lang][0].value, footer.made[language == "nl"][0].value, "")
    },
    "ui": {
      "showcaseHeading": coalesce(ui.showcaseHeading[language == $lang][0].value, ui.showcaseHeading[language == "nl"][0].value, "")
    },
    "business": {
      "siteName": coalesce(business.siteName, "Milo Weiler"),
      "jobTitle": coalesce(business.jobTitle[language == $lang][0].value, business.jobTitle[language == "nl"][0].value, ""),
      "streetAddress": coalesce(business.streetAddress, ""),
      "postalCode": coalesce(business.postalCode, ""),
      "city": coalesce(business.city, ""),
      "countryCode": coalesce(business.countryCode, "BE"),
      "phone": coalesce(business.phone, ""),
      "phoneDisplay": coalesce(business.phoneDisplay, ""),
      "email": coalesce(business.email, ""),
      "instagramUrl": coalesce(business.instagramUrl, ""),
      "instagramHandle": coalesce(business.instagramHandle, ""),
      "vatNumber": coalesce(business.vatNumber, ""),
      "areaServed": coalesce(business.areaServed, []),
      "geo": business.geo,
      "priceRange": business.priceRange
    }
  },
  "home": *[_type == "homePage"][0]{
    "hero": {
      "overline": coalesce(hero.overline[language == $lang][0].value, hero.overline[language == "nl"][0].value, ""),
      "title": [
        coalesce(hero.titleLine1[language == $lang][0].value, hero.titleLine1[language == "nl"][0].value, ""),
        coalesce(hero.titleLine2[language == $lang][0].value, hero.titleLine2[language == "nl"][0].value, "")
      ],
      "sub": coalesce(hero.sub[language == $lang][0].value, hero.sub[language == "nl"][0].value, ""),
      "cue": coalesce(hero.cue[language == $lang][0].value, hero.cue[language == "nl"][0].value, ""),
      "cta": coalesce(hero.cta[language == $lang][0].value, hero.cta[language == "nl"][0].value, "")
    },
    "philosophy": {
      "overline": coalesce(philosophy.overline[language == $lang][0].value, philosophy.overline[language == "nl"][0].value, ""),
      "pull": coalesce(philosophy.pull[language == $lang][0].value, philosophy.pull[language == "nl"][0].value, ""),
      "lead": coalesce(philosophy.lead[language == $lang][0].value, philosophy.lead[language == "nl"][0].value, ""),
      "body": coalesce(philosophy.body[language == $lang][0].value, philosophy.body[language == "nl"][0].value, ""),
      "indexOverline": coalesce(philosophy.indexOverline[language == $lang][0].value, philosophy.indexOverline[language == "nl"][0].value, ""),
      "portrait": philosophy.portrait->{
        "alt": coalesce(alt[language == $lang][0].value, alt[language == "nl"][0].value, ""),
        "asset": image.asset->{ _id, url, metadata{ lqip, dimensions{ width, height } } },
        "hotspot": image.hotspot,
        "crop": image.crop
      }
    },
    "process": {
      "overline": coalesce(process.overline[language == $lang][0].value, process.overline[language == "nl"][0].value, ""),
      "title": coalesce(process.title[language == $lang][0].value, process.title[language == "nl"][0].value, ""),
      "note": coalesce(process.note[language == $lang][0].value, process.note[language == "nl"][0].value, ""),
      "steps": coalesce(process.steps[]{
        "no": coalesce(no, ""),
        "name": coalesce(name[language == $lang][0].value, name[language == "nl"][0].value, ""),
        "text": coalesce(text[language == $lang][0].value, text[language == "nl"][0].value, "")
      }, [])
    },
    "closing": {
      "overline": coalesce(closing.overline[language == $lang][0].value, closing.overline[language == "nl"][0].value, ""),
      "statement": coalesce(closing.statement[language == $lang][0].value, closing.statement[language == "nl"][0].value, ""),
      "sub": coalesce(closing.sub[language == $lang][0].value, closing.sub[language == "nl"][0].value, "")
    },
    "gallery": coalesce(gallery[]{
      "tag": coalesce(tag, ""),
      "meta": coalesce(meta[language == $lang][0].value, meta[language == "nl"][0].value, ""),
      "corner": coalesce(corner, ""),
      "image": image->{
        "alt": coalesce(alt[language == $lang][0].value, alt[language == "nl"][0].value, ""),
        "asset": image.asset->{ _id, url, metadata{ lqip, dimensions{ width, height } } },
        "hotspot": image.hotspot,
        "crop": image.crop
      }
    }, [])
  },
  "services": *[_type == "service"] | order(order asc){
    "key": coalesce(slug.current, ""),
    "no": coalesce(number, ""),
    "name": coalesce(name[language == $lang][0].value, name[language == "nl"][0].value, ""),
    "note": coalesce(note[language == $lang][0].value, note[language == "nl"][0].value, ""),
    "fig": [
      coalesce(indexFigLabel[language == $lang][0].value, indexFigLabel[language == "nl"][0].value, ""),
      coalesce(indexFigCorner, "")
    ],
    "overline": coalesce(landing.overline[language == $lang][0].value, landing.overline[language == "nl"][0].value, ""),
    "kicker": coalesce(landing.kicker[language == $lang][0].value, landing.kicker[language == "nl"][0].value, ""),
    "title": coalesce(landing.title[language == $lang][0].value, landing.title[language == "nl"][0].value, ""),
    "why": coalesce(landing.why[language == $lang][0].value, landing.why[language == "nl"][0].value, ""),
    "bodyTitle": coalesce(landing.bodyTitle[language == $lang][0].value, landing.bodyTitle[language == "nl"][0].value, ""),
    "body": coalesce(landing.paragraphs[]{
      "value": coalesce(text[language == $lang][0].value, text[language == "nl"][0].value, "")
    }, []),
    "specs": coalesce(landing.specs[]{
      "value": coalesce(value[language == $lang][0].value, value[language == "nl"][0].value, "")
    }, []),
    "result": [
      coalesce(landing.resultLabel[language == $lang][0].value, landing.resultLabel[language == "nl"][0].value, ""),
      coalesce(landing.resultValue[language == $lang][0].value, landing.resultValue[language == "nl"][0].value, "")
    ],
    "homeFrames": *[_type == "homePage"][0].showcase[service._ref == ^._id][0]{
      "showcase": showcaseFigure{
        "tag": coalesce(tag, ""),
        "meta": coalesce(meta[language == $lang][0].value, meta[language == "nl"][0].value, ""),
        "corner": coalesce(corner, ""),
        "image": image->{
          "alt": coalesce(alt[language == $lang][0].value, alt[language == "nl"][0].value, ""),
          "asset": image.asset->{ _id, url, metadata{ lqip, dimensions{ width, height } } },
          "hotspot": image.hotspot,
          "crop": image.crop
        }
      },
      "row": rowFigure{
        "tag": coalesce(tag, ""),
        "meta": coalesce(meta[language == $lang][0].value, meta[language == "nl"][0].value, ""),
        "corner": coalesce(corner, ""),
        "image": image->{
          "alt": coalesce(alt[language == $lang][0].value, alt[language == "nl"][0].value, ""),
          "asset": image.asset->{ _id, url, metadata{ lqip, dimensions{ width, height } } },
          "hotspot": image.hotspot,
          "crop": image.crop
        }
      }
    }
  }
}`);

export const SERVICE_QUERY = defineQuery(`{
  "settings": *[_type == "siteSettings"][0]{
    "contact": {
      "overline": coalesce(contactSection.overline[language == $lang][0].value, contactSection.overline[language == "nl"][0].value, ""),
      "title": coalesce(contactSection.title[language == $lang][0].value, contactSection.title[language == "nl"][0].value, ""),
      "body": coalesce(contactSection.body[language == $lang][0].value, contactSection.body[language == "nl"][0].value, ""),
      "callBtn": coalesce(contactSection.callBtn[language == $lang][0].value, contactSection.callBtn[language == "nl"][0].value, ""),
      "mailBtn": coalesce(contactSection.mailBtn[language == $lang][0].value, contactSection.mailBtn[language == "nl"][0].value, ""),
      "callHref": coalesce("tel:" + business.phone, ""),
      "mailHref": coalesce("mailto:" + business.email, "")
    },
    "foot": {
      "tagline": coalesce(footer.tagline[language == $lang][0].value, footer.tagline[language == "nl"][0].value, ""),
      "legal": [
        coalesce(business.vatNumber, ""),
        coalesce(business.bankName + " " + business.iban, "")
      ],
      "rights": coalesce(footer.rights[language == $lang][0].value, footer.rights[language == "nl"][0].value, ""),
      "made": coalesce(footer.made[language == $lang][0].value, footer.made[language == "nl"][0].value, "")
    },
    "ui": {
      "galleryOverline": coalesce(ui.spGalleryOverline[language == $lang][0].value, ui.spGalleryOverline[language == "nl"][0].value, ""),
      "galleryTitle": coalesce(ui.spGalleryTitle[language == $lang][0].value, ui.spGalleryTitle[language == "nl"][0].value, ""),
      "galleryNote": coalesce(ui.spGalleryNote[language == $lang][0].value, ui.spGalleryNote[language == "nl"][0].value, "")
    },
    "business": {
      "siteName": coalesce(business.siteName, "Milo Weiler"),
      "jobTitle": coalesce(business.jobTitle[language == $lang][0].value, business.jobTitle[language == "nl"][0].value, ""),
      "streetAddress": coalesce(business.streetAddress, ""),
      "postalCode": coalesce(business.postalCode, ""),
      "city": coalesce(business.city, ""),
      "countryCode": coalesce(business.countryCode, "BE"),
      "phone": coalesce(business.phone, ""),
      "phoneDisplay": coalesce(business.phoneDisplay, ""),
      "email": coalesce(business.email, ""),
      "instagramUrl": coalesce(business.instagramUrl, ""),
      "instagramHandle": coalesce(business.instagramHandle, ""),
      "vatNumber": coalesce(business.vatNumber, ""),
      "areaServed": coalesce(business.areaServed, []),
      "geo": business.geo,
      "priceRange": business.priceRange
    }
  },
  "page": *[_type == "service" && slug.current == $slug][0]{
    "svc": coalesce(slug.current, ""),
    "name": coalesce(name[language == $lang][0].value, name[language == "nl"][0].value, ""),
    "hero": coalesce(page.heroVariant, "centered"),
    "crumb": coalesce(page.crumb[language == $lang][0].value, page.crumb[language == "nl"][0].value, ""),
    "head": {
      "overline": coalesce(page.head.overline[language == $lang][0].value, page.head.overline[language == "nl"][0].value, ""),
      "title": [
        coalesce(page.head.titleLine1[language == $lang][0].value, page.head.titleLine1[language == "nl"][0].value, ""),
        coalesce(page.head.titleLine2[language == $lang][0].value, page.head.titleLine2[language == "nl"][0].value, "")
      ],
      "sub": coalesce(page.head.sub[language == $lang][0].value, page.head.sub[language == "nl"][0].value, ""),
      "fig": page.head.fig{
        "tag": coalesce(tag, ""),
        "meta": coalesce(meta[language == $lang][0].value, meta[language == "nl"][0].value, ""),
        "corner": coalesce(corner, ""),
        "image": image->{
          "alt": coalesce(alt[language == $lang][0].value, alt[language == "nl"][0].value, ""),
          "asset": image.asset->{ _id, url, metadata{ lqip, dimensions{ width, height } } },
          "hotspot": image.hotspot,
          "crop": image.crop
        }
      }
    },
    "why": {
      "overline": coalesce(page.why.overline[language == $lang][0].value, page.why.overline[language == "nl"][0].value, ""),
      "lead": coalesce(page.why.lead[language == $lang][0].value, page.why.lead[language == "nl"][0].value, ""),
      "body": coalesce(page.why.paragraphs[]{
        "value": coalesce(text[language == $lang][0].value, text[language == "nl"][0].value, "")
      }, []),
      "pull": coalesce(page.why.pull[language == $lang][0].value, page.why.pull[language == "nl"][0].value, ""),
      "fig": page.why.fig{
        "tag": coalesce(tag, ""),
        "meta": coalesce(meta[language == $lang][0].value, meta[language == "nl"][0].value, ""),
        "corner": coalesce(corner, ""),
        "image": image->{
          "alt": coalesce(alt[language == $lang][0].value, alt[language == "nl"][0].value, ""),
          "asset": image.asset->{ _id, url, metadata{ lqip, dimensions{ width, height } } },
          "hotspot": image.hotspot,
          "crop": image.crop
        }
      }
    },
    "how": {
      "overline": coalesce(page.how.overline[language == $lang][0].value, page.how.overline[language == "nl"][0].value, ""),
      "title": coalesce(page.how.title[language == $lang][0].value, page.how.title[language == "nl"][0].value, ""),
      "note": coalesce(page.how.note[language == $lang][0].value, page.how.note[language == "nl"][0].value, ""),
      "steps": coalesce(page.how.steps[]{
        "no": coalesce(no, ""),
        "name": coalesce(name[language == $lang][0].value, name[language == "nl"][0].value, ""),
        "text": coalesce(text[language == $lang][0].value, text[language == "nl"][0].value, "")
      }, [])
    },
    "piece": {
      "overline": coalesce(page.piece.overline[language == $lang][0].value, page.piece.overline[language == "nl"][0].value, ""),
      "title": coalesce(page.piece.title[language == $lang][0].value, page.piece.title[language == "nl"][0].value, ""),
      "body": coalesce(page.piece.body[language == $lang][0].value, page.piece.body[language == "nl"][0].value, ""),
      "specs": coalesce(page.piece.specs[]{
        "value": coalesce(value[language == $lang][0].value, value[language == "nl"][0].value, "")
      }, []),
      "result": [
        coalesce(page.piece.resultLabel[language == $lang][0].value, page.piece.resultLabel[language == "nl"][0].value, ""),
        coalesce(page.piece.resultValue[language == $lang][0].value, page.piece.resultValue[language == "nl"][0].value, "")
      ],
      "fig": page.piece.fig{
        "tag": coalesce(tag, ""),
        "meta": coalesce(meta[language == $lang][0].value, meta[language == "nl"][0].value, ""),
        "corner": coalesce(corner, ""),
        "image": image->{
          "alt": coalesce(alt[language == $lang][0].value, alt[language == "nl"][0].value, ""),
          "asset": image.asset->{ _id, url, metadata{ lqip, dimensions{ width, height } } },
          "hotspot": image.hotspot,
          "crop": image.crop
        }
      }
    },
    "packages": {
      "overline": coalesce(page.packages.overline[language == $lang][0].value, page.packages.overline[language == "nl"][0].value, ""),
      "title": coalesce(page.packages.title[language == $lang][0].value, page.packages.title[language == "nl"][0].value, ""),
      "note": coalesce(page.packages.note[language == $lang][0].value, page.packages.note[language == "nl"][0].value, ""),
      "priceNote": coalesce(page.packages.priceNote[language == $lang][0].value, page.packages.priceNote[language == "nl"][0].value, ""),
      "koffietafelNote": coalesce(page.packages.koffietafelNote[language == $lang][0].value, page.packages.koffietafelNote[language == "nl"][0].value, ""),
      "bookAddon": {
        "enabled": page.packages.bookAddon.enabled == true,
        "label": coalesce(page.packages.bookAddon.label[language == $lang][0].value, page.packages.bookAddon.label[language == "nl"][0].value, ""),
        "priceNote": coalesce(page.packages.bookAddon.priceNote[language == $lang][0].value, page.packages.bookAddon.priceNote[language == "nl"][0].value, "")
      },
      "items": coalesce(page.packages.items[]{
        _key,
        "name": coalesce(name[language == $lang][0].value, name[language == "nl"][0].value, ""),
        "tagline": coalesce(tagline[language == $lang][0].value, tagline[language == "nl"][0].value, ""),
        "includes": coalesce(includes[]{
          "value": coalesce(value[language == $lang][0].value, value[language == "nl"][0].value, "")
        }, []),
        "featured": featured == true
      }, [])
    },
    "faq": {
      "overline": coalesce(page.faq.overline[language == $lang][0].value, page.faq.overline[language == "nl"][0].value, ""),
      "title": coalesce(page.faq.title[language == $lang][0].value, page.faq.title[language == "nl"][0].value, ""),
      "items": coalesce(page.faq.items[]{
        _key,
        "q": coalesce(q[language == $lang][0].value, q[language == "nl"][0].value, ""),
        "a": coalesce(a[language == $lang][0].value, a[language == "nl"][0].value, "")
      }, [])
    },
    "galleryImage": page.galleryImage->{
      "alt": coalesce(alt[language == $lang][0].value, alt[language == "nl"][0].value, ""),
      "asset": image.asset->{ _id, url, metadata{ lqip, dimensions{ width, height } } },
      "hotspot": image.hotspot,
      "crop": image.crop
    },
    "contactForm": {
      "overline": coalesce(contactForm.overline[language == $lang][0].value, contactForm.overline[language == "nl"][0].value, ""),
      "title": coalesce(contactForm.title[language == $lang][0].value, contactForm.title[language == "nl"][0].value, ""),
      "intro": coalesce(contactForm.intro[language == $lang][0].value, contactForm.intro[language == "nl"][0].value, ""),
      "successTitle": coalesce(contactForm.successTitle[language == $lang][0].value, contactForm.successTitle[language == "nl"][0].value, ""),
      "successBody": coalesce(contactForm.successBody[language == $lang][0].value, contactForm.successBody[language == "nl"][0].value, ""),
      "steps": coalesce(contactForm.steps[]{
        "key": coalesce(key, ""),
        "type": coalesce(type, "short-text"),
        "label": coalesce(label[language == $lang][0].value, label[language == "nl"][0].value, ""),
        "help": coalesce(help[language == $lang][0].value, help[language == "nl"][0].value, ""),
        "placeholder": coalesce(placeholder[language == $lang][0].value, placeholder[language == "nl"][0].value, ""),
        "required": required == true,
        "options": coalesce(options[]{
          "value": lower(coalesce(value[language == "nl"][0].value, "")),
          "label": coalesce(value[language == $lang][0].value, value[language == "nl"][0].value, "")
        }, [])
      }, [])
    }
  },
  "others": *[_type == "service" && slug.current != $slug] | order(order asc){
    "key": coalesce(slug.current, ""),
    "no": coalesce(number, ""),
    "name": coalesce(name[language == $lang][0].value, name[language == "nl"][0].value, ""),
    "note": coalesce(note[language == $lang][0].value, note[language == "nl"][0].value, ""),
    "fig": [
      coalesce(indexFigLabel[language == $lang][0].value, indexFigLabel[language == "nl"][0].value, ""),
      coalesce(indexFigCorner, "")
    ],
    "image": indexImage->{
      "alt": coalesce(alt[language == $lang][0].value, alt[language == "nl"][0].value, ""),
      "asset": image.asset->{ _id, url, metadata{ lqip, dimensions{ width, height } } },
      "hotspot": image.hotspot,
      "crop": image.crop
    }
  }
}`);

/* Minimal business facts for the contact emails' branded footer — fetched
   server-side in app/api/contact/route.ts (published, stega-free). */
export const CONTACT_BUSINESS_QUERY = defineQuery(`*[_type == "siteSettings"][0].business{
  "siteName": coalesce(siteName, "Milo Weiler"),
  "email": coalesce(email, ""),
  "phone": coalesce(phone, ""),
  "phoneDisplay": coalesce(phoneDisplay, ""),
  "instagramUrl": coalesce(instagramUrl, ""),
  "instagramHandle": coalesce(instagramHandle, ""),
  "streetAddress": coalesce(streetAddress, ""),
  "postalCode": coalesce(postalCode, ""),
  "city": coalesce(city, "")
}`);

export const SERVICE_SLUGS_QUERY = defineQuery(`
  *[_type == "service" && defined(slug.current)]{ "slug": slug.current }
`);

/* Sitemap excludes noindex services (!= true keeps unset/null included,
   matching the page's `seo.noIndex == true` truthiness check). */
export const SITEMAP_SERVICE_SLUGS_QUERY = defineQuery(`
  *[_type == "service" && defined(slug.current) && seo.noIndex != true]{ "slug": slug.current }
`);

/* ---- SEO / metadata queries (always fetched with stega: false) -------- */

export const SETTINGS_SEO_QUERY = defineQuery(`*[_type == "siteSettings"][0]{
  "siteName": coalesce(business.siteName, "Milo Weiler"),
  "title": coalesce(seo.metaTitle[language == $lang][0].value, seo.metaTitle[language == "nl"][0].value, "Milo Weiler"),
  "description": coalesce(seo.metaDescription[language == $lang][0].value, seo.metaDescription[language == "nl"][0].value, ""),
  "ogImage": seo.ogImage->{
    "url": image.asset->url,
    "alt": coalesce(alt[language == $lang][0].value, alt[language == "nl"][0].value, "")
  },
  "noIndex": seo.noIndex == true
}`);

export const HOME_SEO_QUERY = defineQuery(`*[_type == "homePage"][0]{
  "title": coalesce(
    seo.metaTitle[language == $lang][0].value,
    seo.metaTitle[language == "nl"][0].value,
    *[_type == "siteSettings"][0].seo.metaTitle[language == $lang][0].value,
    *[_type == "siteSettings"][0].seo.metaTitle[language == "nl"][0].value,
    "Milo Weiler"
  ),
  "description": coalesce(
    seo.metaDescription[language == $lang][0].value,
    seo.metaDescription[language == "nl"][0].value,
    *[_type == "siteSettings"][0].seo.metaDescription[language == $lang][0].value,
    *[_type == "siteSettings"][0].seo.metaDescription[language == "nl"][0].value,
    ""
  ),
  "ogImage": coalesce(
    seo.ogImage->{
      "url": image.asset->url,
      "alt": coalesce(alt[language == $lang][0].value, alt[language == "nl"][0].value, "")
    },
    *[_type == "siteSettings"][0].seo.ogImage->{
      "url": image.asset->url,
      "alt": coalesce(alt[language == $lang][0].value, alt[language == "nl"][0].value, "")
    }
  ),
  "noIndex": seo.noIndex == true
}`);

export const SERVICE_SEO_QUERY = defineQuery(`*[_type == "service" && slug.current == $slug][0]{
  "title": coalesce(
    seo.metaTitle[language == $lang][0].value,
    seo.metaTitle[language == "nl"][0].value,
    coalesce(page.head.titleLine1[language == $lang][0].value, page.head.titleLine1[language == "nl"][0].value, "") + " " + coalesce(page.head.titleLine2[language == $lang][0].value, page.head.titleLine2[language == "nl"][0].value, "") + " — Milo Weiler"
  ),
  "description": coalesce(
    seo.metaDescription[language == $lang][0].value,
    seo.metaDescription[language == "nl"][0].value,
    page.head.sub[language == $lang][0].value,
    page.head.sub[language == "nl"][0].value,
    ""
  ),
  "ogImage": coalesce(
    seo.ogImage->{
      "url": image.asset->url,
      "alt": coalesce(alt[language == $lang][0].value, alt[language == "nl"][0].value, "")
    },
    *[_type == "siteSettings"][0].seo.ogImage->{
      "url": image.asset->url,
      "alt": coalesce(alt[language == $lang][0].value, alt[language == "nl"][0].value, "")
    }
  ),
  "noIndex": seo.noIndex == true,
  "name": coalesce(name[language == $lang][0].value, name[language == "nl"][0].value, ""),
  "faqItems": coalesce(page.faq.items[]{
    "q": coalesce(q[language == $lang][0].value, q[language == "nl"][0].value, ""),
    "a": coalesce(a[language == $lang][0].value, a[language == "nl"][0].value, "")
  }, [])
}`);

/* Mail & berichten singleton (published, stega-free) for /api/contact. */
export const MAIL_SETTINGS_QUERY = defineQuery(`*[_id == "mailSettings"][0]{
  "ownerEmail": coalesce(ownerEmail, ""),
  "notifyOwner": coalesce(notifyOwner, true),
  "sendConfirmation": coalesce(sendConfirmation, true),
  "fromName": coalesce(fromName, ""),
  "replyTo": coalesce(replyTo, ""),
  confirmation,
  corporateConfirmation
}`);

/* Keuzescherm (/[lang]). Empty fields → defaults in lib/entry-content.ts.
   The private side falls back to a fixed wedding photo until one is picked. */
export const ENTRY_QUERY = defineQuery(`*[_type == "entryPage" && _id == "entryPage"][0]{
  "heading": coalesce(heading[language == $lang][0].value, heading[language == "nl"][0].value, ""),
  "centerWord": coalesce(centerWord[language == $lang][0].value, centerWord[language == "nl"][0].value, ""),
  "lastVisited": coalesce(lastVisited[language == $lang][0].value, lastVisited[language == "nl"][0].value, ""),
  "privateSide": privateSide{
    "overline": coalesce(overline[language == $lang][0].value, overline[language == "nl"][0].value, ""),
    "title": coalesce(title[language == $lang][0].value, title[language == "nl"][0].value, ""),
    "line": coalesce(line[language == $lang][0].value, line[language == "nl"][0].value, ""),
    "cta": coalesce(cta[language == $lang][0].value, cta[language == "nl"][0].value, ""),
    "photo": photo->{
      "alt": coalesce(alt[language == $lang][0].value, alt[language == "nl"][0].value, ""),
      "asset": image.asset->{ _id, url, metadata{ lqip, dimensions{ width, height } } },
      "hotspot": image.hotspot,
      "crop": image.crop
    }
  },
  "artistSide": artistSide{
    "overline": coalesce(overline[language == $lang][0].value, overline[language == "nl"][0].value, ""),
    "title": coalesce(title[language == $lang][0].value, title[language == "nl"][0].value, ""),
    "line": coalesce(line[language == $lang][0].value, line[language == "nl"][0].value, ""),
    "cta": coalesce(cta[language == $lang][0].value, cta[language == "nl"][0].value, ""),
    "photo": photo->{
      "alt": coalesce(alt[language == $lang][0].value, alt[language == "nl"][0].value, ""),
      "asset": image.asset->{ _id, url, metadata{ lqip, dimensions{ width, height } } },
      "hotspot": image.hotspot,
      "crop": image.crop
    }
  },
  "corporateSide": corporateSide{
    "overline": coalesce(overline[language == $lang][0].value, overline[language == "nl"][0].value, ""),
    "title": coalesce(title[language == $lang][0].value, title[language == "nl"][0].value, ""),
    "line": coalesce(line[language == $lang][0].value, line[language == "nl"][0].value, ""),
    "cta": coalesce(cta[language == $lang][0].value, cta[language == "nl"][0].value, ""),
    "photo": photo->{
      "alt": coalesce(alt[language == $lang][0].value, alt[language == "nl"][0].value, ""),
      "asset": image.asset->{ _id, url, metadata{ lqip, dimensions{ width, height } } },
      "hotspot": image.hotspot,
      "crop": image.crop
    }
  },
  "seo": {
    "title": coalesce(seo.metaTitle[language == $lang][0].value, seo.metaTitle[language == "nl"][0].value, ""),
    "description": coalesce(seo.metaDescription[language == $lang][0].value, seo.metaDescription[language == "nl"][0].value, ""),
    "ogImage": seo.ogImage->image.asset->url,
    "noIndex": seo.noIndex == true
  }
}`);

export const ENTRY_FALLBACK_PHOTO_QUERY = defineQuery(`{
  "private": *[_type == "photo" && _id == "EUu68UeorVzjHC33r47n25"][0]{
    "alt": coalesce(alt[language == $lang][0].value, alt[language == "en"][0].value, alt[language == "nl"][0].value, ""),
    "asset": image.asset->{ _id, url, metadata{ lqip, dimensions{ width, height } } },
    "hotspot": image.hotspot,
    "crop": image.crop
  },
  "artist": *[_id == "artistCategory-bts"][0].cover->{
    "alt": coalesce(alt[language == $lang][0].value, alt[language == "en"][0].value, alt[language == "nl"][0].value, ""),
    "asset": image.asset->{ _id, url, metadata{ lqip, dimensions{ width, height } } },
    "hotspot": image.hotspot,
    "crop": image.crop
  },
  "corporate": *[_type == "photo" && _id == "corp-i-47"][0]{
    "alt": coalesce(alt[language == $lang][0].value, alt[language == "en"][0].value, alt[language == "nl"][0].value, ""),
    "asset": image.asset->{ _id, url, metadata{ lqip, dimensions{ width, height } } },
    "hotspot": image.hotspot,
    "crop": image.crop
  }
}`);

/* Corporate website (/[lang]/corporate). English is the source language:
   $lang → en → "". Empty fields and missing documents fall back to the
   design's own content (components/corporate/content.ts). */
export const CORPORATE_QUERY = defineQuery(`{
  "page": *[_type == "corporatePage" && _id == "corporatePage"][0]{
    "hero": hero{
      "line1": coalesce(line1[language == $lang][0].value, line1[language == "en"][0].value, ""),
      "line2": coalesce(line2[language == $lang][0].value, line2[language == "en"][0].value, ""),
      "line3": coalesce(line3[language == $lang][0].value, line3[language == "en"][0].value, ""),
      "lead": coalesce(lead[language == $lang][0].value, lead[language == "en"][0].value, ""),
      "caption1": coalesce(caption1[language == $lang][0].value, caption1[language == "en"][0].value, ""),
      "caption2": coalesce(caption2[language == $lang][0].value, caption2[language == "en"][0].value, ""),
      "photo": photo->{ _id, "url": image.asset->url, "w": image.asset->metadata.dimensions.width, "h": image.asset->metadata.dimensions.height, "alt": coalesce(alt[language == $lang][0].value, alt[language == "en"][0].value, "") },
      "project": project->{
        "client": coalesce(client, ""),
        "title": coalesce(title[language == $lang][0].value, title[language == "en"][0].value, ""),
        "city": coalesce(city, ""),
        "cover": cover->{ _id, "url": image.asset->url, "w": image.asset->metadata.dimensions.width, "h": image.asset->metadata.dimensions.height, "alt": coalesce(alt[language == $lang][0].value, alt[language == "en"][0].value, "") }
      }
    },
    "services": services[]{
      "t": coalesce(title[language == $lang][0].value, title[language == "en"][0].value, ""),
      "d": coalesce(text[language == $lang][0].value, text[language == "en"][0].value, ""),
      "tags": coalesce(tags[]{ "v": coalesce(value[language == $lang][0].value, value[language == "en"][0].value, "") }.v, []),
      "photo": photo->{ _id, "url": image.asset->url, "w": image.asset->metadata.dimensions.width, "h": image.asset->metadata.dimensions.height }
    },
    "clients": clients[]{
      "n": coalesce(name, ""),
      "c": coalesce(shape, ""),
      "s": logo->image.asset->url
    },
    "reviews": reviews[]{
      "q": coalesce(quote[language == $lang][0].value, quote[language == "en"][0].value, ""),
      "short": coalesce(short[language == $lang][0].value, short[language == "en"][0].value, ""),
      "tag": coalesce(tag[language == $lang][0].value, tag[language == "en"][0].value, ""),
      "name": coalesce(name, ""),
      "role": coalesce(role[language == $lang][0].value, role[language == "en"][0].value, ""),
      "project": project->{ "disc": coalesce(discipline, "Event"), "city": coalesce(city, "") }
    },
    "faq": faq[]{
      "c": coalesce(category[language == $lang][0].value, category[language == "en"][0].value, ""),
      "q": coalesce(items[]{
        "q": coalesce(q[language == $lang][0].value, q[language == "en"][0].value, ""),
        "a": coalesce(a[language == $lang][0].value, a[language == "en"][0].value, "")
      }, [])
    },
    "about": {
      "p1": coalesce(about.p1[language == $lang][0].value, about.p1[language == "en"][0].value, ""),
      "p2": coalesce(about.p2[language == $lang][0].value, about.p2[language == "en"][0].value, ""),
      "based": coalesce(about.based[language == $lang][0].value, about.based[language == "en"][0].value, ""),
      "across": coalesce(about.across[language == $lang][0].value, about.across[language == "en"][0].value, ""),
      "languages": coalesce(about.languages[language == $lang][0].value, about.languages[language == "en"][0].value, ""),
      "photo": about.photo->{ _id, "url": image.asset->url, "w": image.asset->metadata.dimensions.width, "h": image.asset->metadata.dimensions.height, "alt": coalesce(alt[language == $lang][0].value, alt[language == "en"][0].value, "") }
    },
    "contactLead": coalesce(contact.lead[language == $lang][0].value, contact.lead[language == "en"][0].value, ""),
    "headings": {
      "services": coalesce(servicesHeading[language == $lang][0].value, servicesHeading[language == "en"][0].value, headings.services[language == $lang][0].value, headings.services[language == "en"][0].value, ""),
      "clients": coalesce(clientsHeading[language == $lang][0].value, clientsHeading[language == "en"][0].value, headings.clients[language == $lang][0].value, headings.clients[language == "en"][0].value, ""),
      "work": coalesce(workHeading[language == $lang][0].value, workHeading[language == "en"][0].value, headings.work[language == $lang][0].value, headings.work[language == "en"][0].value, ""),
      "quote": coalesce(quoteHeading[language == $lang][0].value, quoteHeading[language == "en"][0].value, headings.quote[language == $lang][0].value, headings.quote[language == "en"][0].value, ""),
      "voices": coalesce(voicesHeading[language == $lang][0].value, voicesHeading[language == "en"][0].value, headings.voices[language == $lang][0].value, headings.voices[language == "en"][0].value, ""),
      "about": coalesce(aboutHeading[language == $lang][0].value, aboutHeading[language == "en"][0].value, headings.about[language == $lang][0].value, headings.about[language == "en"][0].value, ""),
      "faq": coalesce(faqHeading[language == $lang][0].value, faqHeading[language == "en"][0].value, headings.faq[language == $lang][0].value, headings.faq[language == "en"][0].value, ""),
      "contact": coalesce(contactHeading[language == $lang][0].value, contactHeading[language == "en"][0].value, headings.contact[language == $lang][0].value, headings.contact[language == "en"][0].value, "")
    },
    "work": {
      "label": coalesce(work.label[language == $lang][0].value, work.label[language == "en"][0].value, ""),
      "filters": { "all": coalesce(work.filters.all[language == $lang][0].value, work.filters.all[language == "en"][0].value, ""), "ev": coalesce(work.filters.ev[language == $lang][0].value, work.filters.ev[language == "en"][0].value, ""), "br": coalesce(work.filters.br[language == $lang][0].value, work.filters.br[language == "en"][0].value, ""), "po": coalesce(work.filters.po[language == $lang][0].value, work.filters.po[language == "en"][0].value, "") }
    },
    "approach": approach{
      "heading": coalesce(heading[language == $lang][0].value, heading[language == "en"][0].value, ""),
      "lead": coalesce(lead[language == $lang][0].value, lead[language == "en"][0].value, ""),
      "ctaKicker": coalesce(ctaKicker[language == $lang][0].value, ctaKicker[language == "en"][0].value, ""),
      "ctaText": coalesce(ctaText[language == $lang][0].value, ctaText[language == "en"][0].value, ""),
      "steps": coalesce(steps[]{
        "title": coalesce(title[language == $lang][0].value, title[language == "en"][0].value, ""),
        "kicker": coalesce(kicker[language == $lang][0].value, kicker[language == "en"][0].value, ""),
        "text": coalesce(text[language == $lang][0].value, text[language == "en"][0].value, ""),
        "facts": coalesce(facts[]{ "label": coalesce(label[language == $lang][0].value, label[language == "en"][0].value, ""), "value": coalesce(value[language == $lang][0].value, value[language == "en"][0].value, "") }, [])
      }, [])
    },
    "menu": {
      "services": menu.services{ "blurb": coalesce(blurb[language == $lang][0].value, blurb[language == "en"][0].value, ""), "photo": photo->{ _id, "url": image.asset->url, "w": image.asset->metadata.dimensions.width, "h": image.asset->metadata.dimensions.height } },
      "clients": menu.clients{ "blurb": coalesce(blurb[language == $lang][0].value, blurb[language == "en"][0].value, ""), "photo": photo->{ _id, "url": image.asset->url, "w": image.asset->metadata.dimensions.width, "h": image.asset->metadata.dimensions.height } },
      "work": menu.work{ "blurb": coalesce(blurb[language == $lang][0].value, blurb[language == "en"][0].value, ""), "photo": photo->{ _id, "url": image.asset->url, "w": image.asset->metadata.dimensions.width, "h": image.asset->metadata.dimensions.height } },
      "approach": menu.approach{ "blurb": coalesce(blurb[language == $lang][0].value, blurb[language == "en"][0].value, ""), "photo": photo->{ _id, "url": image.asset->url, "w": image.asset->metadata.dimensions.width, "h": image.asset->metadata.dimensions.height } },
      "quote": menu.quote{ "blurb": coalesce(blurb[language == $lang][0].value, blurb[language == "en"][0].value, ""), "photo": photo->{ _id, "url": image.asset->url, "w": image.asset->metadata.dimensions.width, "h": image.asset->metadata.dimensions.height } },
      "voices": menu.voices{ "blurb": coalesce(blurb[language == $lang][0].value, blurb[language == "en"][0].value, ""), "photo": photo->{ _id, "url": image.asset->url, "w": image.asset->metadata.dimensions.width, "h": image.asset->metadata.dimensions.height } },
      "about": menu.about{ "blurb": coalesce(blurb[language == $lang][0].value, blurb[language == "en"][0].value, ""), "photo": photo->{ _id, "url": image.asset->url, "w": image.asset->metadata.dimensions.width, "h": image.asset->metadata.dimensions.height } },
      "faq": menu.faq{ "blurb": coalesce(blurb[language == $lang][0].value, blurb[language == "en"][0].value, ""), "photo": photo->{ _id, "url": image.asset->url, "w": image.asset->metadata.dimensions.width, "h": image.asset->metadata.dimensions.height } },
      "contact": menu.contact{ "blurb": coalesce(blurb[language == $lang][0].value, blurb[language == "en"][0].value, ""), "photo": photo->{ _id, "url": image.asset->url, "w": image.asset->metadata.dimensions.width, "h": image.asset->metadata.dimensions.height } }
    },
    "seo": {
      "title": coalesce(seo.metaTitle[language == $lang][0].value, seo.metaTitle[language == "en"][0].value, ""),
      "description": coalesce(seo.metaDescription[language == $lang][0].value, seo.metaDescription[language == "en"][0].value, ""),
      "ogImage": seo.ogImage->image.asset->url,
      "noIndex": seo.noIndex == true
    }
  },
  "cases": *[_type == "corporateCase"] | order(order asc){
    "slug": coalesce(slug.current, ""),
    "order": coalesce(order, 0),
    "client": coalesce(client, ""),
    "title": coalesce(title[language == $lang][0].value, title[language == "en"][0].value, ""),
    "city": coalesce(city, ""),
    "year": coalesce(year, ""),
    "disc": coalesce(discipline, "Event"),
    "cat": coalesce(categories, []),
    "desc": coalesce(description[language == $lang][0].value, description[language == "en"][0].value, ""),
    "cover": cover->{ _id, "url": image.asset->url, "w": image.asset->metadata.dimensions.width, "h": image.asset->metadata.dimensions.height },
    "photos": coalesce(photos[]->{ _id, "url": image.asset->url, "w": image.asset->metadata.dimensions.width, "h": image.asset->metadata.dimensions.height }, [])
  },
  "business": *[_type == "siteSettings"][0].business{ siteName, phone, phoneDisplay, email, streetAddress, postalCode, city, countryCode, vatNumber, instagramUrl },
  // Offerte-instellingen: localized in components/corporate/content/quote-from-sanity.ts
  "quote": *[_type == "corporateQuote" && _id == "corporateQuote"][0]{
    prices, licences, budgets, events, teaser, alwaysIncluded, knowledge, infoPhotos,
    "options": { medium, extras, info, rush, speed, lic, licInfo, credit, creditInfo, waiverInfo, doneSteps }
  },
  // Design photos used by id (menu defaults, approach, hero highlight) + the photos the Offerte-instellingen pick.
  "library": *[_type == "photo" && (_id match "corp-i-*" || count(*[_type == "corporateQuote" && references(^._id)]) > 0)]{ _id, "url": image.asset->url, "w": image.asset->metadata.dimensions.width, "h": image.asset->metadata.dimensions.height, "alt": coalesce(alt[language == $lang][0].value, alt[language == "en"][0].value, "") }
}`);

/* Case pages (/[lang]/corporate/work/[slug]): every slug. */
export const CORPORATE_CASE_SLUGS_QUERY = defineQuery(`*[_type == "corporateCase" && defined(slug.current)].slug.current`);

/* ---------- Artist chapter (/[lang]/artist) ----------
   Projected into the SHAPE OF THE OLD miloweiler.com props, so the copied
   components stay 1:1: locale objects {en, fr, nl} (each with fallback),
   images as {alt{en,fr,nl}, image{hotspot, crop, asset{url, metadata}}},
   credits back as separate arrays (by, directed, …), subTitle, cat. */

export const ARTIST_HOME_QUERY = defineQuery(`{
  "categories": *[_type == "artistCategory" && !(_id in path("drafts.**"))]|order(order asc){
    "key": string::split(_id, "-")[1],
    "slug": slug.current,
    "name": {"en": coalesce(name[language == "en"][0].value, name[language == "nl"][0].value), "fr": coalesce(name[language == "fr"][0].value, name[language == "en"][0].value, name[language == "nl"][0].value), "nl": coalesce(name[language == "nl"][0].value, name[language == "en"][0].value)},
    "shortName": {"en": coalesce(shortName[language == "en"][0].value, shortName[language == "nl"][0].value), "fr": coalesce(shortName[language == "fr"][0].value, shortName[language == "en"][0].value, shortName[language == "nl"][0].value), "nl": coalesce(shortName[language == "nl"][0].value, shortName[language == "en"][0].value)},
    "description": {"en": coalesce(description[language == "en"][0].value, description[language == "nl"][0].value), "fr": coalesce(description[language == "fr"][0].value, description[language == "en"][0].value, description[language == "nl"][0].value), "nl": coalesce(description[language == "nl"][0].value, description[language == "en"][0].value)},
    bgColor,
    "cover": cover->{ "alt": {"en": coalesce(alt[language == "en"][0].value, alt[language == "nl"][0].value), "fr": coalesce(alt[language == "fr"][0].value, alt[language == "en"][0].value, alt[language == "nl"][0].value), "nl": coalesce(alt[language == "nl"][0].value, alt[language == "en"][0].value)}, "image": image{hotspot, crop, "asset": asset->{_id, "_ref": _id, url, metadata{lqip, dimensions, palette}}} },
    "count": count(*[_type == "artistProject" && string::split(^._id, "-")[1] in categories]),
    "latestDate": *[_type == "artistProject" && string::split(^._id, "-")[1] in categories]|order(date desc)[0].date
  },
  "seo": *[_id == "artistPage"][0].seo{ "title": {"en": coalesce(metaTitle[language == "en"][0].value, metaTitle[language == "nl"][0].value), "fr": coalesce(metaTitle[language == "fr"][0].value, metaTitle[language == "en"][0].value, metaTitle[language == "nl"][0].value), "nl": coalesce(metaTitle[language == "nl"][0].value, metaTitle[language == "en"][0].value)}, "description": {"en": coalesce(metaDescription[language == "en"][0].value, metaDescription[language == "nl"][0].value), "fr": coalesce(metaDescription[language == "fr"][0].value, metaDescription[language == "en"][0].value, metaDescription[language == "nl"][0].value), "nl": coalesce(metaDescription[language == "nl"][0].value, metaDescription[language == "en"][0].value)}, "image": ogImage->image.asset->url, noIndex }
}`);

export const ARTIST_CATEGORY_QUERY = defineQuery(`{
  "category": *[_type == "artistCategory" && slug.current == $category][0]{
    "key": string::split(_id, "-")[1],
    "slug": slug.current,
    "name": {"en": coalesce(name[language == "en"][0].value, name[language == "nl"][0].value), "fr": coalesce(name[language == "fr"][0].value, name[language == "en"][0].value, name[language == "nl"][0].value), "nl": coalesce(name[language == "nl"][0].value, name[language == "en"][0].value)},
    "shortName": {"en": coalesce(shortName[language == "en"][0].value, shortName[language == "nl"][0].value), "fr": coalesce(shortName[language == "fr"][0].value, shortName[language == "en"][0].value, shortName[language == "nl"][0].value), "nl": coalesce(shortName[language == "nl"][0].value, shortName[language == "en"][0].value)},
    "description": {"en": coalesce(description[language == "en"][0].value, description[language == "nl"][0].value), "fr": coalesce(description[language == "fr"][0].value, description[language == "en"][0].value, description[language == "nl"][0].value), "nl": coalesce(description[language == "nl"][0].value, description[language == "en"][0].value)},
    "seo": seo{ "title": {"en": coalesce(metaTitle[language == "en"][0].value, metaTitle[language == "nl"][0].value), "fr": coalesce(metaTitle[language == "fr"][0].value, metaTitle[language == "en"][0].value, metaTitle[language == "nl"][0].value), "nl": coalesce(metaTitle[language == "nl"][0].value, metaTitle[language == "en"][0].value)}, "description": {"en": coalesce(metaDescription[language == "en"][0].value, metaDescription[language == "nl"][0].value), "fr": coalesce(metaDescription[language == "fr"][0].value, metaDescription[language == "en"][0].value, metaDescription[language == "nl"][0].value), "nl": coalesce(metaDescription[language == "nl"][0].value, metaDescription[language == "en"][0].value)}, "image": ogImage->image.asset->url, noIndex }
  },
  "projects": *[_type == "artistProject" && $key in categories]|order(date desc){
    title,
    "subTitle": discipline,
    partnerLink,
    "by": credits[role == "by"][0].names,
    "cat": categories[0],
    date,
    "description": {"en": coalesce(description[language == "en"][0].value, description[language == "nl"][0].value), "fr": coalesce(description[language == "fr"][0].value, description[language == "en"][0].value, description[language == "nl"][0].value), "nl": coalesce(description[language == "nl"][0].value, description[language == "en"][0].value)},
    "mainImage": cover->{ "alt": {"en": coalesce(alt[language == "en"][0].value, alt[language == "nl"][0].value), "fr": coalesce(alt[language == "fr"][0].value, alt[language == "en"][0].value, alt[language == "nl"][0].value), "nl": coalesce(alt[language == "nl"][0].value, alt[language == "en"][0].value)}, "image": image{hotspot, crop, "asset": asset->{_id, "_ref": _id, url, metadata{lqip, dimensions, palette}}} },
    slug
  }
}`);

export const ARTIST_PROJECT_QUERY = defineQuery(`{
  "project": *[_type == "artistProject" && slug.current == $slug && $key in categories][0]{
    _id,
    title,
    "subTitle": discipline,
    slug,
    "cat": categories[0],
    date,
    "location": {"en": coalesce(location[language == "en"][0].value, location[language == "nl"][0].value), "fr": coalesce(location[language == "fr"][0].value, location[language == "en"][0].value, location[language == "nl"][0].value), "nl": coalesce(location[language == "nl"][0].value, location[language == "en"][0].value)},
    "description": {"en": coalesce(description[language == "en"][0].value, description[language == "nl"][0].value), "fr": coalesce(description[language == "fr"][0].value, description[language == "en"][0].value, description[language == "nl"][0].value), "nl": coalesce(description[language == "nl"][0].value, description[language == "en"][0].value)},
    partnerLink,
    "by": credits[role == "by"][0].names,
    "artist": credits[role == "artist"][0].names,
    "album": credits[role == "album"][0].names[0],
    "directed": credits[role == "directed"][0].names,
    "produced": credits[role == "produced"][0].names,
    "designed": credits[role == "designed"][0].names,
    "created": credits[role == "created"][0].names,
    "developed": credits[role == "developed"][0].names,
    "commissioned": credits[role == "commissioned"][0].names,
    "grid": true,
    gridCols,
    "mainImage": cover->{ "alt": {"en": coalesce(alt[language == "en"][0].value, alt[language == "nl"][0].value), "fr": coalesce(alt[language == "fr"][0].value, alt[language == "en"][0].value, alt[language == "nl"][0].value), "nl": coalesce(alt[language == "nl"][0].value, alt[language == "en"][0].value)}, "image": image{hotspot, crop, "asset": asset->{_id, "_ref": _id, url, metadata{lqip, dimensions, palette}}} },
    "otherImages": gallery[defined(photo)]{ _key, "_type": "otherImage", border, position, "alt": {"en": coalesce(photo->alt[language == "en"][0].value, photo->alt[language == "nl"][0].value), "fr": coalesce(photo->alt[language == "fr"][0].value, photo->alt[language == "en"][0].value, photo->alt[language == "nl"][0].value), "nl": coalesce(photo->alt[language == "nl"][0].value, photo->alt[language == "en"][0].value)}, "image": photo->image{hotspot, crop, "asset": asset->{_id, "_ref": _id, url, metadata{lqip, dimensions, palette}}} },
    "seo": seo{ "title": {"en": coalesce(metaTitle[language == "en"][0].value, metaTitle[language == "nl"][0].value), "fr": coalesce(metaTitle[language == "fr"][0].value, metaTitle[language == "en"][0].value, metaTitle[language == "nl"][0].value), "nl": coalesce(metaTitle[language == "nl"][0].value, metaTitle[language == "en"][0].value)}, "description": {"en": coalesce(metaDescription[language == "en"][0].value, metaDescription[language == "nl"][0].value), "fr": coalesce(metaDescription[language == "fr"][0].value, metaDescription[language == "en"][0].value, metaDescription[language == "nl"][0].value), "nl": coalesce(metaDescription[language == "nl"][0].value, metaDescription[language == "en"][0].value)}, "image": ogImage->image.asset->url, noIndex }
  },
  "slugs": *[_type == "artistProject" && $key in categories]|order(date desc).slug.current
}`);

export const ARTIST_PROJECT_PATHS_QUERY = defineQuery(`*[_type == "artistProject" && defined(slug.current)]{ "slug": slug.current, "cat": categories[0] }`);

export const ARTIST_SITEMAP_QUERY = defineQuery(`{
  "categories": *[_type == "artistCategory" && !(_id in path("drafts.**"))]|order(order asc){ "key": string::split(_id, "-")[1], "slug": slug.current, _updatedAt, "noIndex": seo.noIndex },
  "projects": *[_type == "artistProject" && defined(slug.current) && seo.noIndex != true]{ "slug": slug.current, "cat": categories[0], _updatedAt,
    "images": [cover->image.asset->url] + gallery[].photo->image.asset->url }
}`);

export const ARTIST_SHELL_QUERY = defineQuery(`{
  "categories": *[_type == "artistCategory" && !(_id in path("drafts.**"))]|order(order asc){
    "key": string::split(_id, "-")[1],
    "slug": slug.current,
    "name": {"en": coalesce(name[language == "en"][0].value, name[language == "nl"][0].value), "fr": coalesce(name[language == "fr"][0].value, name[language == "en"][0].value, name[language == "nl"][0].value), "nl": coalesce(name[language == "nl"][0].value, name[language == "en"][0].value)},
    "shortName": {"en": coalesce(shortName[language == "en"][0].value, shortName[language == "nl"][0].value), "fr": coalesce(shortName[language == "fr"][0].value, shortName[language == "en"][0].value, shortName[language == "nl"][0].value), "nl": coalesce(shortName[language == "nl"][0].value, shortName[language == "en"][0].value)},
    "description": {"en": coalesce(description[language == "en"][0].value, description[language == "nl"][0].value), "fr": coalesce(description[language == "fr"][0].value, description[language == "en"][0].value, description[language == "nl"][0].value), "nl": coalesce(description[language == "nl"][0].value, description[language == "en"][0].value)}
  },
  "business": *[_type == "siteSettings"][0].business{
    email, phone, phoneDisplay, "vat": vatNumber,
    "address": coalesce(streetAddress + ", " + postalCode + " " + city, city),
    "socialInstagram": instagramUrl
  }
}`);

/* SEO texts of a corporate case (filled from the old site's events/corp projects); empty → page falls back. */
export const CORPORATE_CASE_SEO_QUERY = defineQuery(`*[_type == "corporateCase" && slug.current == $slug][0].seo{
  "title": coalesce(metaTitle[language == $lang][0].value, metaTitle[language == "en"][0].value),
  "description": coalesce(metaDescription[language == $lang][0].value, metaDescription[language == "en"][0].value),
  "image": ogImage->image.asset->url,
  noIndex
}`);
