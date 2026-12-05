"use client";

import { useEffect, useRef, useState } from "react";
import {
  Box,
  Button,
  Card,
  Flex,
  Spinner,
  Stack,
  Text,
  useToast,
} from "@sanity/ui";
import {
  AddIcon,
  ArrowDownIcon,
  ArrowUpIcon,
  DragHandleIcon,
} from "@sanity/icons";
import { getDraftId, useClient, useDocumentStore } from "sanity";
import { useRouter } from "sanity/router";
import { usePaneRouter } from "sanity/structure";
import type { SanityImageSource } from "@sanity/image-url";
import { urlFor } from "../lib/image";
import { apiVersion } from "../env";
import { enValue } from "../schemaTypes/utils";

type Row = {
  _id: string;
  order?: number;
  client?: string;
  title?: unknown;
  image?: SanityImageSource;
};

const QUERY = `*[_type == "corporateCase"] | order(order asc, _createdAt asc){ _id, order, client, title, "image": coalesce(cover->image, photos[0]->image) }`;

/* Corporate website → Projecten: the cases in site order. Drag a row (or use
   ↑ ↓) to move it; the new order is written to `order` (1, 2, 3 …) on the
   published case and its open draft, so it goes live with the next deploy
   without publishing every case again. A row opens the standard form. */
export function CaseOrderPane() {
  const client = useClient({ apiVersion });
  const documentStore = useDocumentStore();
  const toast = useToast();
  const { ChildLink } = usePaneRouter();
  const router = useRouter();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [drag, setDrag] = useState<number | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);

  // While a move is being saved, ignore list updates (they may still hold the old order).
  const savingRef = useRef(false);
  useEffect(() => {
    const sub = documentStore.listenQuery(QUERY, {}, { perspective: "drafts" }).subscribe((r: Row[] | null) => {
      if (!savingRef.current) setRows(r ?? []);
    });
    return () => sub.unsubscribe();
  }, [documentStore]);

  const move = async (from: number, to: number) => {
    if (!rows || from === to || to < 0 || to >= rows.length) return;
    const next = [...rows];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    setRows(next.map((r, i) => ({ ...r, order: i + 1 })));
    const changed = next
      .map((r, i) => ({ id: r._id, order: i + 1, was: r.order }))
      .filter((r) => r.order !== r.was);
    if (!changed.length) return;
    setSaving(true);
    savingRef.current = true;
    try {
      const ids = changed.flatMap((c) => [c.id, getDraftId(c.id)]);
      const existing = new Set(
        await client.fetch<string[]>(
          `*[_id in $ids]._id`,
          { ids },
          { perspective: "raw" },
        ),
      );
      const tx = client.transaction();
      for (const c of changed)
        for (const id of [c.id, getDraftId(c.id)])
          if (existing.has(id)) tx.patch(id, { set: { order: c.order } });
      await tx.commit({ visibility: "sync" });
    } catch (e) {
      toast.push({
        status: "error",
        title: "Volgorde niet bewaard",
        description: (e as Error).message,
      });
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  return (
    <Flex
      direction="column"
      height="fill"
      style={{ minHeight: 0 }}
      data-case-pane=""
    >
      {/* ChildLink renders a plain <a>: no link colour/underline on the rows. */}
      <style>{`[data-case-pane] a { color: inherit; text-decoration: none; display: block; }`}</style>
      <Card padding={3} borderBottom>
        <Flex align="center" gap={2}>
          <Button
            icon={AddIcon}
            text="Nieuw project"
            tone="primary"
            onClick={() =>
              router.navigateIntent("create", { type: "corporateCase" })
            }
          />
          {saving && <Spinner muted />}
          <Box flex={1} />
          <Text size={1} muted>
            Sleep om de volgorde op de site te wijzigen
          </Text>
        </Flex>
      </Card>
      <Box flex={1} padding={2} style={{ overflowY: "auto" }}>
        {rows === null ? (
          <Flex justify="center" padding={5}>
            <Spinner muted />
          </Flex>
        ) : (
          <Stack space={1}>
            {rows.map((r, i) => {
              const thumb = r.image
                ? urlFor(r.image)
                    .width(96)
                    .height(96)
                    .fit("crop")
                    .auto("format")
                    .url()
                : null;
              return (
                <Card
                  key={r._id}
                  radius={2}
                  tone={
                    over === i && drag !== null && drag !== i
                      ? "primary"
                      : "default"
                  }
                  shadow={drag === i ? 2 : 0}
                  draggable
                  data-testid="case-row"
                  onDragStart={(e) => {
                    setDrag(i);
                    e.dataTransfer.effectAllowed = "move";
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setOver(i);
                  }}
                  onDragEnd={() => {
                    setDrag(null);
                    setOver(null);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (drag !== null) move(drag, i);
                    setDrag(null);
                    setOver(null);
                  }}
                  style={{ opacity: drag === i ? 0.5 : 1 }}
                >
                  <Flex align="center" gap={2} padding={1}>
                    <Box
                      style={{
                        cursor: "grab",
                        color: "var(--card-muted-fg-color)",
                      }}
                      paddingX={1}
                    >
                      <DragHandleIcon />
                    </Box>
                    <Box flex={1} style={{ minWidth: 0 }}>
                      <ChildLink
                        childId={r._id}
                        childPayload={{ type: "corporateCase" }}
                      >
                        <Flex align="center" gap={2}>
                          <Box
                            style={{
                              width: 40,
                              height: 40,
                              flex: "none",
                              borderRadius: 3,
                              overflow: "hidden",
                              background: "var(--card-border-color)",
                            }}
                          >
                            {thumb && (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={thumb}
                                alt=""
                                width={40}
                                height={40}
                                style={{ display: "block", objectFit: "cover" }}
                              />
                            )}
                          </Box>
                          <Stack space={2} style={{ minWidth: 0 }}>
                            <Text
                              size={1}
                              weight="medium"
                              textOverflow="ellipsis"
                            >{`${i + 1}. ${r.client ?? "Naamloos"}`}</Text>
                            <Text size={1} muted textOverflow="ellipsis">
                              {enValue(r.title) ?? ""}
                            </Text>
                          </Stack>
                        </Flex>
                      </ChildLink>
                    </Box>
                    <Button
                      icon={ArrowUpIcon}
                      mode="bleed"
                      padding={2}
                      disabled={i === 0 || saving}
                      onClick={() => move(i, i - 1)}
                      aria-label="Omhoog"
                    />
                    <Button
                      icon={ArrowDownIcon}
                      mode="bleed"
                      padding={2}
                      disabled={i === rows.length - 1 || saving}
                      onClick={() => move(i, i + 1)}
                      aria-label="Omlaag"
                    />
                  </Flex>
                </Card>
              );
            })}
          </Stack>
        )}
      </Box>
    </Flex>
  );
}

export default CaseOrderPane;
