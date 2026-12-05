"use client";

import { useCallback, useEffect, useState } from "react";
import { getPublishedId, useClient } from "sanity";
import { apiVersion } from "../env";
import { siteOfType, type SiteKey } from "../sites";

/* Where each photo is used: the sites (badges + filter in the Beeldbibliotheek)
   and whether it is used at all. One query for all photos (~1 s for 1000);
   fetched on open and after an upload/delete (refresh()), not live — a
   reference added elsewhere shows up the next time the library is opened. */
export type Usage = { sites: SiteKey[]; used: boolean };

export function usePhotoUsage() {
  const client = useClient({ apiVersion });
  const [usage, setUsage] = useState<Map<string, Usage> | null>(null);

  const load = useCallback(async () => {
    const rows = await client.fetch<{ _id: string; t: string[] }[]>(
      `*[_type == "photo"]{ _id, "t": array::unique(*[references(^._id)]._type) }`,
      {},
      { perspective: "raw" },
    );
    const map = new Map<string, Usage>();
    for (const r of rows) {
      const id = getPublishedId(r._id);
      const prev = map.get(id);
      const sites = [...new Set([...(prev?.sites ?? []), ...r.t.map(siteOfType).filter((s): s is SiteKey => !!s)])];
      map.set(id, { sites, used: (prev?.used ?? false) || r.t.length > 0 });
    }
    return map;
  }, [client]);

  useEffect(() => {
    load().then(setUsage, () => {});
  }, [load]);

  const refresh = useCallback(() => {
    load().then(setUsage, () => {});
  }, [load]);

  return { usage, refresh };
}

const TYPE_LABEL: Record<string, string> = {
  entryPage: "Keuzescherm",
  homePage: "Privé homepagina",
  service: "Dienstpagina",
  siteSettings: "Op elke pagina",
  artistPage: "Artist overzicht",
  artistProject: "Artist project",
  corporatePage: "Corporate homepagina",
  corporateCase: "Corporate project",
  corporateQuote: "Offerte-instellingen",
  photo: "Foto",
};

/* Where these photos are used, as readable names ("Corporate project Mastercard"),
   for the delete confirmation and the "still in use" warning. */
export async function whereUsed(client: { fetch: <T>(q: string, p: Record<string, unknown>, o: { perspective: "raw" }) => Promise<T> }, ids: string[]) {
  const all = ids.flatMap((id) => [getPublishedId(id), `drafts.${getPublishedId(id)}`]);
  const rows = await client.fetch<{ _id: string; _type: string; name?: string }[]>(
    `*[references($ids)]{ _id, _type, "name": coalesce(client, select(_type == "artistProject" => title), select(_type == "service" => slug.current)) }`,
    { ids: all },
    { perspective: "raw" },
  );
  const names = rows.map((r) => [TYPE_LABEL[r._type] ?? r._type, r.name].filter(Boolean).join(" "));
  return [...new Set(names)];
}
