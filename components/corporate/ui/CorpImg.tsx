"use client";
/* eslint-disable @next/next/no-img-element */
/* Image by photo id: Sanity CDN URL, lazy unless `eager`, camera caption in
   data-m (read by the cursor). Plain <img> because the design's CSS sizes and
   animates these directly. */
import { useCorp } from "../state/CorpProvider";
import type { ImgId } from "../content/types";

type Props = Omit<React.ImgHTMLAttributes<HTMLImageElement>, "src"> & { id: ImgId | undefined; w?: number; eager?: boolean; meta?: boolean };

export function CorpImg({ id, w, eager, meta = true, alt = "", ...rest }: Props) {
  const { img } = useCorp();
  return (
    <img
      src={img.src(id, w) || undefined}
      alt={alt}
      data-m={meta ? img.meta(id) || undefined : undefined}
      decoding="async"
      loading={eager ? undefined : "lazy"}
      {...rest}
    />
  );
}
