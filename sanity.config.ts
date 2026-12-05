"use client";

import { defineConfig } from "sanity";
import { structureTool } from "sanity/structure";
import { presentationTool } from "sanity/presentation";
import { visionTool } from "@sanity/vision";
import { internationalizedArray } from "sanity-plugin-internationalized-array";

import { apiVersion, dataset, projectId } from "./sanity/env";
import { schemaTypes } from "./sanity/schemaTypes";
import { structure } from "./sanity/structure";
import { resolve } from "./sanity/presentation/resolve";
import { StudioField, StudioItem } from "./sanity/components/StudioFields";
import { LOCALES } from "./lib/i18n";
import { DashboardIcon, CaseIcon, HomeIcon, ImagesIcon } from "@sanity/icons";
import { Dashboard } from "./sanity/components/Dashboard";
import { BulkAltAction } from "./sanity/components/BulkAltAction";

/* Live preview, one tool per website (opens on that site's homepage). */
const preview = (name: string, title: string, initial: string, icon: typeof HomeIcon) =>
  presentationTool({
    name,
    title,
    icon,
    resolve,
    previewUrl: {
      initial,
      previewMode: {
        enable: "/api/draft-mode/enable",
        disable: "/api/draft-mode/disable",
      },
    },
  });

/* Types that are created/ordered by the seed + structure, not via the
   "new document" menu. */
const LOCKED_TYPES = ["siteSettings", "homePage", "service", "mailSettings", "contactMessage", "artistCategory", "artistPage"];
/* Singletons should not be deleted or duplicated from the Studio. */
const SINGLETON_TYPES = ["siteSettings", "homePage", "mailSettings", "corporatePage", "corporateQuote", "entryPage", "artistPage"];

export default defineConfig({
  basePath: "/studio",
  title: "Milo Weiler",
  projectId,
  dataset,
  // First tool = the start screen: deploy button, to-do counts, new messages.
  tools: (prev) => [{ name: "overzicht", title: "Overzicht", icon: DashboardIcon, component: Dashboard }, ...prev],
  plugins: [
    structureTool({ structure, title: "Inhoud" }),
    preview("prive", "Privé", "/prive", HomeIcon),
    preview("artist", "Artist", "/artist", ImagesIcon),
    preview("corporate", "Corporate", "/corporate", CaseIcon),
    visionTool({ defaultApiVersion: apiVersion }),
    internationalizedArray({
      languages: [...LOCALES],
      // Locale pre-filled on new documents; the others are added on demand.
      defaultLanguages: ["nl"],
      fieldTypes: ["string", "text"],
      // No plugin add buttons: the NL | EN | FR tabs (StudioFields.tsx) add the
      // active language themselves; the plugin's row of disabled/enabled
      // "+ NL / + EN / + FR" + "Add missing languages" duplicated the tabs.
      buttonLocations: [],
      // NB: no `languageFilter` here on purpose. The plugin's built-in
      // @sanity/language-filter is a per-user, per-browser funnel that does not
      // reliably hide EN/FR by default. We collapse them deterministically for
      // every editor via the custom input registered in `form.components` below.
    }),
  ],
  schema: {
    types: schemaTypes,
  },
  form: {
    components: {
      // Help behind ⓘ, one-row short fields, NL | EN | FR tabs.
      // See sanity/components/StudioFields.tsx and SANITY.md.
      field: StudioField,
      item: StudioItem,
    },
  },
  // One flow: edit the draft, then Publiceren. No releases / scheduled drafts.
  releases: { enabled: false },
  scheduledDrafts: { enabled: false },
  document: {
    newDocumentOptions: (prev) =>
      prev.filter((item) => !LOCKED_TYPES.includes(item.templateId)),
    actions: (prev, context) =>
      ["corporateCase", "artistProject"].includes(context.schemaType)
        ? [...prev, BulkAltAction]
        : SINGLETON_TYPES.includes(context.schemaType)
        ? prev.filter((action) => !["delete", "duplicate", "unpublish"].includes(action.action ?? ""))
        : // Messages come from the website form only: no copies (a copy would get a public id).
          context.schemaType === "contactMessage"
          ? prev.filter((action) => action.action !== "duplicate")
          : prev,
  },
});
