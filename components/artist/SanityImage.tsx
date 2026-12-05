"use client";
/* Port of the old SanityImage (next-sanity-image) on next/image + the site-wide
   Sanity CDN loader (lib/sanity-image-loader.ts). Same props as before:
   `image` = {asset{_ref|_id, url, metadata{lqip, dimensions}}, hotspot, crop}. */
import Image from "next/image";
import type { CSSProperties, Ref } from "react";
import { twMerge } from "tailwind-merge";
import { urlFor } from "@/sanity/lib/image";
import { withVanity } from "./lib/a11y";

export type ArtistImage = {
  asset?: { _ref?: string; _id?: string; url?: string; metadata?: { lqip?: string | null; dimensions?: { width?: number | null; height?: number | null } | null } | null } | null;
  hotspot?: { x?: number | null; y?: number | null } | null;
  crop?: { top?: number | null; bottom?: number | null; left?: number | null; right?: number | null } | null;
};

type Props = {
  image: ArtistImage;
  fill?: boolean;
  absolute?: boolean;
  blur?: boolean;
  factor?: number;
  sizes?: string;
  quality?: number;
  style?: CSSProperties;
  onLoad?: React.ReactEventHandler<HTMLImageElement>;
  containerClass?: string;
  className?: string;
  name?: string;
  move?: boolean;
  intrinsic?: boolean;
  alt?: string;
  vanity?: string;
  priority?: boolean;
  loading?: "lazy" | "eager";
  draggable?: boolean;
  ref?: Ref<HTMLDivElement & HTMLImageElement>;
  [k: string]: unknown;
};

/** Source URL + intrinsic size after crop, like useNextSanityImage. */
export function imageProps(image: ArtistImage) {
  const d = image?.asset?.metadata?.dimensions;
  const W = d?.width ?? 1600;
  const H = d?.height ?? 1067;
  const c = image?.crop;
  const width = Math.round(W * (1 - (c?.left ?? 0) - (c?.right ?? 0)));
  const height = Math.round(H * (1 - (c?.top ?? 0) - (c?.bottom ?? 0)));
  const src = image?.asset ? urlFor(image as never).width(width).height(height).fit("crop").url() : "";
  return { src, width, height };
}

export default function SanityImage({
  image,
  fill,
  absolute,
  blur,
  factor,
  sizes,
  quality = 80,
  style,
  onLoad,
  containerClass,
  className,
  name,
  move,
  intrinsic,
  alt,
  vanity,
  ref,
  print: _print,
  thumb: _thumb,
  ...props
}: Props) {
  let { src } = imageProps(image);
  const { width, height } = imageProps(image);
  if (!src) return null;
  if (vanity) src = withVanity(src, vanity);
  const landscape = width / height > 1;
  const hotspot = image?.hotspot;
  const hotspotPosition = hotspot ? `${(hotspot.x ?? 0.5) * 100}% ${(hotspot.y ?? 0.5) * 100}%` : "center";
  const lqip = image?.asset?.metadata?.lqip ?? undefined;
  const blurProps = blur && lqip ? { placeholder: "blur" as const, blurDataURL: lqip } : {};

  if (fill) {
    return (
      <div
        ref={ref}
        data-imagecontainer={move ? "true" : "false"}
        className={twMerge(`select-none ${absolute ? "absolute" : "relative"} rounded-2xl h-full w-full overflow-hidden`, containerClass ?? "")}
      >
        <Image
          fill
          style={{ objectFit: "cover", objectPosition: hotspotPosition, ...style }}
          sizes={sizes || "(max-width: 700px) 100vw, 50vw"}
          className={`imageFill${name ? name : ""} ${className ? className : ""}`}
          src={src}
          onLoad={onLoad}
          quality={quality}
          alt={alt || ""}
          {...blurProps}
          {...props}
        />
      </div>
    );
  }

  if (intrinsic) {
    return (
      <Image
        ref={ref}
        style={style}
        src={src}
        width={factor ? width * factor : width}
        height={factor ? height * factor : height}
        className={className}
        alt={alt || ""}
        quality={quality}
        onLoad={onLoad}
        {...blurProps}
        {...props}
      />
    );
  }

  return (
    <Image
      ref={ref}
      style={{ width: landscape ? "100%" : "auto", height: landscape ? "auto" : "100%", ...style }}
      sizes={sizes || "100vw"}
      className={className}
      src={src}
      width={width}
      height={height}
      alt={alt || ""}
      quality={quality}
      onLoad={onLoad}
      {...blurProps}
      {...props}
    />
  );
}
