"use client";

import { useMemo, useState } from "react";
import { Box, Button, Checkbox, Flex, Stack, Text, TextInput, useToast } from "@sanity/ui";
import { TranslateIcon } from "@sanity/icons";
import { getDraftId, useClient, type DocumentActionComponent, type DocumentActionProps } from "sanity";
import { apiVersion } from "../env";
import { LOCALE_IDS as LOCALES, type Locale as Lang } from "../../lib/i18n";

type Entry = { _key: string; _type?: string; language?: string; value?: string };
type Doc = {
  _type: string;
  client?: string;
  title?: string | Entry[];
  city?: string;
  discipline?: string;
  location?: Entry[];
  cover?: { _ref?: string };
  photos?: { _ref?: string }[];
  gallery?: { photo?: { _ref?: string } }[];
};

const pick = (v: string | Entry[] | undefined, l: Lang) =>
  typeof v === "string" ? v : (v?.find((e) => e.language === l)?.value ?? v?.find((e) => e.language === "en")?.value ?? v?.find((e) => e.language === "nl")?.value);

/* A sensible default per language: "Mastercard — Personalization Pioneers, Brussel". */
function suggest(d: Doc, l: Lang) {
  if (d._type === "corporateCase") return [d.client, pick(d.title, l)].filter(Boolean).join(" — ") + (d.city ? `, ${d.city}` : "");
  const loc = pick(d.location, l);
  return [d.title, d.discipline].filter(Boolean).join(" — ") + (loc ? `, ${loc}` : "");
}

const photoIds = (d: Doc) =>
  [...new Set([d.cover?._ref, ...(d.photos ?? []).map((p) => p._ref), ...(d.gallery ?? []).map((g) => g.photo?._ref)].filter((x): x is string => !!x))];

/* Project → ⋯ → "Alt-tekst voor alle foto's": one alt text per language for
   every photo of the project (cover + photos/gallery) that has none yet, on the
   photo documents themselves (published + open draft). Existing alt texts stay,
   unless "ook bestaande vervangen" is ticked. */
export const BulkAltAction: DocumentActionComponent = (props: DocumentActionProps) => {
  const client = useClient({ apiVersion });
  const toast = useToast();
  const doc = (props.draft ?? props.published) as Doc | null;
  const ids = useMemo(() => (doc ? photoIds(doc) : []), [doc]);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [replace, setReplace] = useState(false);
  const [text, setText] = useState<Record<Lang, string>>({ nl: "", en: "", fr: "" });

  const apply = async () => {
    setBusy(true);
    try {
      const docs = await client.fetch<{ _id: string; alt?: Entry[] }[]>(`*[_id in $ids]{_id, alt}`, { ids: ids.flatMap((id) => [id, getDraftId(id)]) }, { perspective: "raw" });
      const tx = client.transaction();
      let changed = 0;
      for (const p of docs) {
        const alt = p.alt ?? [];
        const set: Record<string, string> = {};
        const add: Entry[] = [];
        for (const l of LOCALES) {
          const v = text[l].trim();
          if (!v) continue;
          const e = alt.find((x) => (x.language ?? x._key) === l);
          if (!e) add.push({ _key: alt.some((x) => x._key === l) ? `${l}${Math.random().toString(36).slice(2, 8)}` : l, _type: "internationalizedArrayStringValue", language: l, value: v });
          else if (replace || !e.value?.trim()) set[`alt[_key=="${e._key}"].value`] = v;
        }
        if (!add.length && !Object.keys(set).length) continue;
        changed++;
        tx.patch(p._id, (q) => {
          let r = q.setIfMissing({ alt: [] });
          if (Object.keys(set).length) r = r.set(set);
          if (add.length) r = r.insert("after", "alt[-1]", add);
          return r;
        });
      }
      if (changed) await tx.commit({ visibility: "async" });
      toast.push({ status: "success", title: "Alt-tekst", description: changed ? `${changed} foto('s) bijgewerkt.` : "Alle foto's hadden al een alt-tekst." });
      setOpen(false);
      props.onComplete();
    } catch (e) {
      toast.push({ status: "error", title: "Alt-tekst niet bewaard", description: (e as Error).message });
    } finally {
      setBusy(false);
    }
  };

  return {
    label: "Alt-tekst voor alle foto's",
    icon: TranslateIcon,
    disabled: !ids.length,
    title: ids.length ? undefined : "Dit project heeft nog geen foto's.",
    onHandle: () => {
      if (doc) setText({ nl: suggest(doc, "nl"), en: suggest(doc, "en"), fr: suggest(doc, "fr") });
      setOpen(true);
    },
    dialog: open && {
      type: "dialog",
      header: `Alt-tekst voor ${ids.length} foto's`,
      onClose: () => setOpen(false),
      content: (
        <Stack space={4}>
          <Text size={1} muted>
            {`Beschrijf wat op de foto's staat, voor Google en schermlezers. Wordt ingevuld op elke foto van dit project die nog geen alt-tekst heeft (per taal). Daarna kan je per foto verfijnen.`}
          </Text>
          {LOCALES.map((l) => (
            <Flex key={l} align="center" gap={3}>
              <Box style={{ width: 28 }}>
                <Text size={1} weight="semibold">
                  {l.toUpperCase()}
                </Text>
              </Box>
              <Box flex={1}>
                <TextInput value={text[l]} onChange={(e) => setText((t) => ({ ...t, [l]: e.currentTarget.value }))} />
              </Box>
            </Flex>
          ))}
          <Flex as="label" align="center" gap={2}>
            <Checkbox checked={replace} onChange={() => setReplace((v) => !v)} />
            <Text size={1}>Ook bestaande alt-tekst vervangen</Text>
          </Flex>
          <Flex justify="flex-end" gap={2}>
            <Button text="Annuleren" mode="ghost" onClick={() => setOpen(false)} />
            <Button text="Invullen" tone="primary" loading={busy} disabled={!LOCALES.some((l) => text[l].trim())} onClick={apply} />
          </Flex>
        </Stack>
      ),
    },
  };
};
