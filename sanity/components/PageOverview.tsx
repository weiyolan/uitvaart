"use client";

import { useState, type ComponentType } from "react";
import { Box, Button, Card, Flex, Stack, Text } from "@sanity/ui";
import { ChevronDownIcon, ChevronRightIcon, LaunchIcon } from "@sanity/icons";
import type { ObjectInputProps, Path } from "sanity";
import { IntentLink } from "sanity/router";
import { DEFAULT_LOCALE, LOCALE_IDS } from "../../lib/i18n";

/* "Waar staat wat?" — on top of a page document (Homepagina, a Dienst,
   Op elke pagina): the page on the website from top to bottom, one block
   per section, with every text/photo in it as a chip.
   - A chip of this document jumps to the field (Sanity switches to the right
     tab, also nested tabs, and opens collapsed boxes).
   - A chip that lives in another document (menu labels, contact, footer, …)
     opens that document next to this one.
   - Dot: green = filled, grey = still empty. "zonder EN/FR" counts texts that
     only exist in Dutch (the site then shows the Dutch text).
   See SANITY.md → "Studio UX". Ported from the yoga Studio's PageOverview. */

export type DocRef = { id: string; type: string; title: string };
type Kind = "text" | "photo" | "list";
type Here = { label: string; path: string; kind: Kind };
type There = { label: string; doc: DocRef; path?: string };
export type Spot = Here | There;
export type Section = {
  title: string;
  /** Where on the website, in plain words. */
  where: string;
  icon?: ComponentType;
  spots: Spot[];
  /** Optional parts (SEO, overrides): don't count for the progress. */
  optional?: boolean;
};

export const text = (label: string, path: string): Here => ({ label, path, kind: "text" });
export const photo = (label: string, path: string): Here => ({ label, path, kind: "photo" });
export const list = (label: string, path: string): Here => ({ label, path, kind: "list" });
export const there = (label: string, doc: DocRef, path?: string): There => ({ label, doc, path });

export const SETTINGS: DocRef = { id: "siteSettings", type: "siteSettings", title: "Op elke pagina" };
export const HOME: DocRef = { id: "homePage", type: "homePage", title: "Homepagina" };
export const SERVICES: DocRef[] = [
  { id: "service-uitvaart", type: "service", title: "Uitvaart" },
  { id: "service-portret", type: "service", title: "Portret" },
  { id: "service-huwelijk", type: "service", title: "Huwelijk" },
];

const isHere = (s: Spot): s is Here => "kind" in s;
const toPath = (p: string): Path => p.split(".");
const at = (doc: Record<string, unknown>, path: string) =>
  path.split(".").reduce<unknown>((v, k) => (v as Record<string, unknown> | undefined)?.[k], doc);

type LangValue = { language?: string; value?: unknown };
const hasText = (v: unknown) =>
  typeof v === "string" ? v.trim() !== "" : typeof v === "number" ? true : Array.isArray(v) ? v.length > 0 : v != null;
const isI18n = (v: unknown): v is LangValue[] =>
  Array.isArray(v) && v.length > 0 && v.every((i) => i && typeof i === "object" && "language" in i);
const inLang = (v: LangValue[], l: string) => v.some((i) => i.language === l && hasText(i.value));

function filled(s: Here, doc: Record<string, unknown>, base: string = DEFAULT_LOCALE) {
  const v = at(doc, s.path);
  if (s.kind === "photo") return !!(v as { _ref?: string } | undefined)?._ref;
  if (s.kind === "list") return Array.isArray(v) && v.length > 0;
  return isI18n(v) ? inLang(v, base) : hasText(v);
}
/** Source-language text present, but one of the other languages missing. */
function untranslated(s: Here, doc: Record<string, unknown>, base: string = DEFAULT_LOCALE) {
  const v = at(doc, s.path);
  return isI18n(v) && inLang(v, base) && LOCALE_IDS.some((l) => !inLang(v, l));
}

// in progress = blue, done = green; never red (empty is not an error)
const BLUE = "#2276fc";
const GREEN = "#3ab667";
const MUTED = "var(--card-muted-fg-color)";

const chip = {
  display: "inline-flex",
  alignItems: "center",
  gap: 5,
  padding: "3px 8px",
  borderRadius: 999,
  border: "1px solid var(--card-border-color)",
  background: "var(--card-bg-color)",
  color: "var(--card-fg-color)",
  font: "inherit",
  fontSize: 12,
  lineHeight: 1.3,
  cursor: "pointer",
  textDecoration: "none",
} as const;

function Dot({ on }: { on: boolean }) {
  return <span aria-hidden style={{ width: 7, height: 7, borderRadius: "50%", flex: "none", background: on ? GREEN : MUTED, opacity: on ? 1 : 0.5 }} />;
}

function SpotChip({ s, doc, focus, base }: { s: Spot; doc: Record<string, unknown>; focus: (p: string) => void; base: string }) {
  if (isHere(s)) {
    const on = filled(s, doc, base);
    return (
      <button type="button" style={chip} title={on ? "Ingevuld — klik om te bewerken" : "Nog leeg — klik om in te vullen"} onClick={() => focus(s.path)}>
        <Dot on={on} />
        {s.label}
      </button>
    );
  }
  return (
    <IntentLink
      intent="edit"
      params={{ id: s.doc.id, type: s.doc.type, ...(s.path ? { path: s.path } : {}) }}
      style={{ ...chip, borderStyle: "dashed" }}
      title={`Staat in “${s.doc.title}” — klik om te openen`}
    >
      {s.label}
      <span style={{ opacity: 0.6, display: "inline-flex", alignItems: "center", gap: 2 }}>
        · {s.doc.title}
        <LaunchIcon style={{ fontSize: 13 }} />
      </span>
    </IntentLink>
  );
}

export function overviewInput({
  label,
  sections: all,
  storageKey,
  baseLocale = DEFAULT_LOCALE,
}: {
  label: string;
  /** Page order, top to bottom. A function when it depends on the document (e.g. "the other services"). */
  sections: Section[] | ((doc: Record<string, unknown>) => Section[]);
  storageKey: string;
  /** Language the page is written in first (the dot turns green when it is filled). */
  baseLocale?: string;
}) {
  return function OverviewInput(props: ObjectInputProps) {
    const doc = (props.value ?? {}) as Record<string, unknown>;
    const sections = typeof all === "function" ? all(doc) : all;
    const [open, setOpen] = useState(() => typeof localStorage === "undefined" || localStorage.getItem(storageKey) !== "0");
    const toggle = () =>
      setOpen((o) => {
        localStorage.setItem(storageKey, o ? "0" : "1");
        return !o;
      });
    // Open the tab of the top-level field (nested tabs and collapsed boxes
    // follow from the focus), then scroll the field into view.
    const focus = (p: string) => {
      const path = toPath(p);
      const field = props.schemaType.fields.find((f) => f.name === path[0]);
      const group = [(field as { group?: string | string[] } | undefined)?.group].flat()[0];
      if (group && !props.groups.find((g) => g.name === group)?.selected) props.onFieldGroupSelect(group);
      setTimeout(() => props.onPathFocus(path), 0);
      setTimeout(() => {
        const el =
          document.querySelector(`[data-testid="field-${p}"]`) ??
          document.getElementById(p) ??
          // localized fields: the input id is `<path>[_key=="nl"].value`
          document.querySelector(`[id^="${CSS.escape(p)}["], [id^="${CSS.escape(p)}."]`);
        el?.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 250);
    };

    const counted = sections.filter((s) => !s.optional).flatMap((s) => s.spots.filter(isHere));
    const done = counted.filter((s) => filled(s, doc, baseLocale)).length;
    const pct = counted.length ? Math.round((done / counted.length) * 100) : 100;
    const noLang = sections.flatMap((s) => s.spots.filter(isHere)).filter((s) => untranslated(s, doc, baseLocale)).length;
    const others = LOCALE_IDS.filter((l) => l !== baseLocale).map((l) => l.toUpperCase()).join("/");

    return (
      <Stack space={5}>
        <Card border radius={3} padding={3} tone={pct === 100 ? "positive" : "default"}>
          <Stack space={3}>
            <Flex align="center" gap={3}>
              <Box flex={1}>
                <Stack space={2}>
                  <Text size={1} weight="semibold">
                    {label} · {pct}% ingevuld
                    {noLang ? ` · ${noLang} tekst${noLang > 1 ? "en" : ""} zonder ${others}` : ""}
                  </Text>
                  <div style={{ height: 6, borderRadius: 3, background: "var(--card-border-color)", overflow: "hidden" }}>
                    <div style={{ width: `${pct}%`, height: "100%", background: pct === 100 ? GREEN : BLUE, transition: "width .3s" }} />
                  </div>
                </Stack>
              </Box>
              <Button
                mode="bleed"
                fontSize={1}
                padding={2}
                icon={open ? ChevronDownIcon : ChevronRightIcon}
                text={open ? "Verberg" : "Waar staat wat?"}
                onClick={toggle}
              />
            </Flex>
            {open ? (
              <Stack space={3}>
                <Text size={1} muted>
                  De pagina op de website van boven naar onder. Klik op een onderdeel om het te bewerken. Gestippeld = staat in een
                  ander document (klik om het te openen).
                </Text>
                {sections.map((s, i) => {
                  const own = s.spots.filter(isHere);
                  const n = own.filter((x) => filled(x, doc, baseLocale)).length;
                  const Icon = s.icon;
                  return (
                    <Card key={s.title} radius={2} padding={2} tone="transparent" style={{ borderLeft: `3px solid ${own.length && n === own.length ? GREEN : own.length && n ? BLUE : "var(--card-border-color)"}` }}>
                      <Stack space={2}>
                        <Flex align="center" gap={2}>
                          <Text size={1} muted>
                            {Icon ? <Icon /> : `${i + 1}.`}
                          </Text>
                          <Text size={1} weight="medium">
                            {s.title}
                            {own.length ? (
                              <span style={{ fontWeight: 400, opacity: 0.6, fontSize: "0.85em" }}>
                                {" "}
                                {s.optional ? (n ? "aangepast" : "standaard") : `${n}/${own.length}`}
                              </span>
                            ) : null}
                          </Text>
                        </Flex>
                        <Text size={0} muted>
                          {s.where}
                        </Text>
                        <Flex wrap="wrap" gap={1}>
                          {s.spots.map((x) => (
                            <SpotChip key={x.label + ("path" in x ? x.path : "")} s={x} doc={doc} focus={focus} base={baseLocale} />
                          ))}
                        </Flex>
                      </Stack>
                    </Card>
                  );
                })}
              </Stack>
            ) : null}
          </Stack>
        </Card>
        {props.renderDefault(props)}
      </Stack>
    );
  };
}
