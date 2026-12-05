import { defineDocuments, type PresentationPluginOptions } from "sanity/presentation";

/* Presentation (live preview): which document belongs to the page that is
   open, so the form next to the preview is always the right one. Click-to-edit
   on any text in the preview opens its field.
   No `locations` on purpose (yoga Studio UX guide §3.3): the "Used on x pages"
   banner on top of every document only took room.
   Dutch URLs have no prefix (/prive), en/fr do (/en/prive): the lang is optional. */
export const resolve: PresentationPluginOptions["resolve"] = {
  mainDocuments: defineDocuments([
    { route: "/:lang(nl|en|fr)?", filter: `_type == "entryPage" && _id == "entryPage"` },
    { route: "/:lang(nl|en|fr)?/prive", filter: `_type == "homePage" && _id == "homePage"` },
    { route: "/:lang(nl|en|fr)?/corporate", filter: `_type == "corporatePage" && _id == "corporatePage"` },
    { route: "/:lang(nl|en|fr)?/corporate/work/:slug", filter: `_type == "corporateCase" && slug.current == $slug` },
    { route: "/:lang(nl|en|fr)?/artist", filter: `_type == "artistPage" && _id == "artistPage"` },
    { route: "/:lang(nl|en|fr)?/artist/:slug", filter: `_type == "artistProject" && slug.current == $slug` },
    { route: "/:lang(nl|en|fr)?/diensten/:slug", filter: `_type == "service" && slug.current == $slug` },
  ]),
};
