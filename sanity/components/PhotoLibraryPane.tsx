"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import {
  Box,
  Button,
  Card,
  Dialog,
  Flex,
  Grid,
  Select,
  Spinner,
  Stack,
  Text,
  TextInput,
  useToast,
} from "@sanity/ui";
import { SearchIcon, TrashIcon, UploadIcon } from "@sanity/icons";
import { useClient } from "sanity";
import { apiVersion } from "../env";
import { usePhotos } from "./usePhotos";
import { PhotoCard } from "./PhotoCard";
import { uploadMany } from "./photoUpload";
import { deleteMany, deleteOne } from "./photoDelete";
import { usePhotoUsage, whereUsed } from "./usePhotoUsage";
import { SITES } from "../sites";
import { nlValue } from "../schemaTypes/utils";

/* Filter values: a site key, "none" (used nowhere) or "" (all). */
type SiteFilter = "" | "none" | (typeof SITES)[number]["key"];

/* Custom Beeldbibliotheek pane: a thumbnail gallery with multi-file upload
   (picker + drag-drop), per-tile one-click delete, and multi-select + bulk
   delete. Filters: search (title/alt), site (where the photo is used, or not
   used) and "zonder alt-tekst"; each tile shows a badge per site. Editing a single photo reuses the standard document form via the
   list item's .child() resolver (see sanity/structure.ts). */
export function PhotoLibraryPane() {
  const client = useClient({ apiVersion });
  const toast = useToast();
  const photos = usePhotos();
  const { usage, refresh } = usePhotoUsage();
  const [query, setQuery] = useState("");
  const [site, setSite] = useState<SiteFilter>("");
  const [noAlt, setNoAlt] = useState(false);
  const [usedBy, setUsedBy] = useState<string[] | null>(null);

  const visible = useMemo(() => {
    if (!photos) return null;
    const q = query.trim().toLowerCase();
    return photos.filter((p) => {
      if (noAlt && nlValue(p.alt)) return false;
      if (
        q &&
        !`${p.title ?? ""} ${nlValue(p.alt) ?? ""}`.toLowerCase().includes(q)
      )
        return false;
      if (site) {
        const u = usage?.get(p._id);
        if (!u) return false;
        if (site === "none" ? u.used : !u.sites.includes(site)) return false;
      }
      return true;
    });
  }, [photos, query, site, noAlt, usage]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const runUpload = useCallback(
    async (files: FileList | File[]) => {
      const list = Array.from(files).filter((f) => f.type.startsWith("image/"));
      if (!list.length) return;
      setUploading(true);
      try {
        await uploadMany(client, list);
        refresh();
        toast.push({
          status: "success",
          title: "Geüpload",
          description: `${list.length} foto('s) toegevoegd.`,
        });
      } catch (err) {
        toast.push({
          status: "error",
          title: "Upload mislukt",
          description: (err as Error)?.message ?? "Onbekende fout",
        });
      } finally {
        setUploading(false);
      }
    },
    [client, toast, refresh],
  );

  const toggle = useCallback((id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const handleDeleteOne = useCallback(
    async (id: string) => {
      await deleteOne(client, id, toast);
      refresh();
      setSelected((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    },
    [client, toast, refresh],
  );

  const handleDeleteSelected = useCallback(async () => {
    setConfirmOpen(false);
    const ids = [...selected];
    setSelected(new Set());
    await deleteMany(client, ids, toast);
    refresh();
  }, [client, toast, selected, refresh]);

  const openConfirm = useCallback(() => {
    setUsedBy(null);
    setConfirmOpen(true);
    whereUsed(client, [...selected]).then(setUsedBy, () => setUsedBy([]));
  }, [client, selected]);

  return (
    <Flex direction="column" height="fill" style={{ minHeight: 0 }}>
      {/* toolbar */}
      <Card padding={3} borderBottom>
        <Flex align="center" gap={2}>
          <Button
            icon={UploadIcon}
            text="Afbeeldingen importeren"
            tone="primary"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
          />
          {uploading && <Spinner muted />}
          <Box flex={1} />
          {selected.size > 0 && (
            <Button
              icon={TrashIcon}
              text={`Verwijder ${selected.size}`}
              tone="critical"
              mode="ghost"
              onClick={openConfirm}
            />
          )}
        </Flex>
        <Flex gap={2} marginTop={3} align="center" wrap="wrap">
          <Box flex={1} style={{ minWidth: 160 }}>
            <TextInput
              icon={SearchIcon}
              placeholder="Zoek op titel of alt-tekst"
              value={query}
              onChange={(e) => setQuery(e.currentTarget.value)}
              fontSize={1}
            />
          </Box>
          <Box style={{ width: 180 }}>
            <Select
              value={site}
              onChange={(e) => setSite(e.currentTarget.value as SiteFilter)}
              fontSize={1}
              aria-label="Website"
            >
              <option value="">Alle websites</option>
              {SITES.map((s) => (
                <option key={s.key} value={s.key}>
                  {s.title}
                </option>
              ))}
              <option value="none">Nergens gebruikt</option>
            </Select>
          </Box>
          <Button
            text="Zonder alt-tekst"
            mode={noAlt ? "default" : "ghost"}
            tone={noAlt ? "caution" : "default"}
            fontSize={1}
            onClick={() => setNoAlt((v) => !v)}
            selected={noAlt}
          />
          <Text size={1} muted>
            {visible ? `${visible.length} foto's` : ""}
            {site && !usage ? " (laden…)" : ""}
          </Text>
        </Flex>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={(e) => {
            if (e.target.files) runUpload(e.target.files);
            e.target.value = "";
          }}
        />
      </Card>

      {/* gallery / drop zone */}
      <Box
        flex={1}
        padding={3}
        style={{
          overflowY: "auto",
          ...(dragging
            ? { outline: "2px dashed #8899ff", outlineOffset: -8 }
            : {}),
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (e.dataTransfer.files) runUpload(e.dataTransfer.files);
        }}
      >
        {photos === null ? (
          <Flex align="center" justify="center" padding={5}>
            <Spinner muted />
          </Flex>
        ) : photos.length > 0 && visible?.length === 0 ? (
          <Flex align="center" justify="center" padding={5}>
            <Text muted size={1}>
              {`Geen foto's voor deze filter.`}
            </Text>
          </Flex>
        ) : photos.length === 0 ? (
          <Flex align="center" justify="center" padding={5}>
            <Text muted size={1}>
              {`Nog geen foto's. Sleep afbeeldingen hierheen of klik op "Afbeeldingen importeren".`}
            </Text>
          </Flex>
        ) : (
          <Grid columns={[2, 2, 3, 4]} gap={3}>
            {(visible ?? []).map((photo) => (
              <PhotoCard
                key={photo._id}
                photo={photo}
                usage={usage?.get(photo._id)}
                isSelected={selected.has(photo._id)}
                onToggle={() => toggle(photo._id)}
                onDelete={() => handleDeleteOne(photo._id)}
              />
            ))}
          </Grid>
        )}
      </Box>

      {/* bulk-delete confirmation */}
      {confirmOpen && (
        <Dialog
          id="confirm-bulk-delete"
          header="Foto's verwijderen"
          width={1}
          onClose={() => setConfirmOpen(false)}
          footer={
            <Flex justify="flex-end" gap={2} padding={2}>
              <Button
                text="Annuleren"
                mode="ghost"
                onClick={() => setConfirmOpen(false)}
              />
              <Button
                text={`Verwijder ${selected.size}`}
                tone="critical"
                onClick={handleDeleteSelected}
              />
            </Flex>
          }
        >
          <Box padding={4}>
            <Stack space={3}>
              <Text>{`Weet je zeker dat je ${selected.size} foto('s) wilt verwijderen?`}</Text>
              {usedBy === null ? (
                <Spinner muted />
              ) : usedBy.length ? (
                <Stack space={2}>
                  <Text muted size={1}>
                    {`Sommige foto's worden nog gebruikt en blijven behouden. Gebruikt in:`}
                  </Text>
                  <Text size={1}>{usedBy.join(", ")}</Text>
                </Stack>
              ) : (
                <Text muted size={1}>
                  {`Geen van deze foto's wordt nog gebruikt.`}
                </Text>
              )}
            </Stack>
          </Box>
        </Dialog>
      )}
    </Flex>
  );
}

export default PhotoLibraryPane;
