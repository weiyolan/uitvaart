"use client";
import { useRef, useState } from "react";
import { useAppContext } from "./context/ArtistApp";
import { gsap, useGSAP } from "./lib/gsap";
import SanityImage, { imageProps, type ArtistImage } from "./SanityImage";
import { photoButtonProps, imageVanityName } from "./lib/a11y";

type Box = { x?: number; y?: number; width?: number; height?: number } | null;
export type GridImage = {
  _key?: string;
  border?: boolean | null;
  position?: { lg?: Box; sm?: Box } | null;
  alt?: { en?: string | null; fr?: string | null; nl?: string | null };
  image: ArtistImage | null;
};

function GridPhoto({ image, i, onClick, vanityBase, stack, ...props }: { image: GridImage; i: number; onClick?: () => void; vanityBase?: string; stack?: boolean; "data-thumb-index"?: number }) {
  const [loaded, setLoaded] = useState(false);
  const fotoThumb = useRef<HTMLDivElement>(null);
  const { width, locale } = useAppContext();

  // Fade each photo in as it scrolls into view (and out again when it leaves).
  useGSAP(
    () => {
      if (!loaded) return;
      gsap.to(fotoThumb.current, {
        opacity: 1,
        duration: 0.5,
        stagger: 0.5,
        ease: "expo.out",
        scrollTrigger: {
          scroller: window,
          trigger: fotoThumb.current,
          start: "+=10% bottom",
          end: "90% top",
          toggleActions: "play reverse play reverse",
          invalidateOnRefresh: true,
        },
      });
    },
    { dependencies: [loaded], revertOnUpdate: true },
  );

  const alt = image?.alt?.[locale] || `Project picture ${i + 1}`;
  const pos = image.position?.[(width ?? 1024) < 648 ? "sm" : "lg"];
  const { width: iw, height: ih } = imageProps(image.image ?? {});
  const ratio = iw && ih ? iw / ih : 1.5;
  return (
    <div
      {...photoButtonProps({ onClick, locale, index: i + 2, alt })}
      className={`relative opacity-0 cursor-pointer transition-transform duration-200  ${image?.border ? `before:absolute before:bg-background before:-top-1 sm:before:-top-2 before:-left-1 sm:before:-left-2 before:-right-1 sm:before:-right-2 before:-bottom-1 sm:before:-bottom-2` : ""}`}
      ref={fotoThumb}
      style={
        stack
          ? // phone: full width at the photo's own ratio (no crop)
            { width: "100%", aspectRatio: `${ratio}` }
          : {
              width: "auto",
              height: "auto",
              gridRow: `${pos?.y} / span ${pos?.height}`,
              gridColumn: `${pos?.x} / span ${pos?.width}`,
            }
      }>
      <SanityImage
        blur
        key={i}
        fill
        className="relative object-cover"
        onLoad={() => setLoaded(true)}
        containerClass="rounded-none"
        image={image.image ?? {}}
        sizes={stack ? "100vw" : "(max-width: 700px) 50vw, 25vw"}
        alt={alt}
        vanity={vanityBase ? imageVanityName(vanityBase, i + 2, "milo-weiler-photography") : undefined}
        priority={i === 0}
        {...props}
      />
    </div>
  );
}

export default function ProjectGrid({
  project,
  onImageClick,
  vanityBase,
}: {
  project: { otherImages: GridImage[]; gridCols?: { lg?: number; sm?: number } | null };
  onImageClick?: (i: number) => void;
  vanityBase?: string;
}) {
  const { width } = useAppContext();
  const w = width ?? 1024;
  const cols = project?.gridCols?.[w < 648 ? "sm" : "lg"];

  // Phone: one column, edge to edge, in the reading order of Milo's phone layout (top → bottom, left → right).
  if (w < 648) {
    const at = (g: GridImage) => g.position?.sm ?? g.position?.lg;
    const order = project.otherImages
      .map((image, i) => ({ image, i }))
      .sort((a, b) => (at(a.image)?.y ?? 0) - (at(b.image)?.y ?? 0) || (at(a.image)?.x ?? 0) - (at(b.image)?.x ?? 0) || a.i - b.i);
    return (
      <div data-photo-stack="" className="flex flex-col gap-[3px] w-full">
        {order.map(({ image, i }) => (
          <GridPhoto stack key={image._key || i} image={image} i={i} vanityBase={vanityBase} data-thumb-index={i + 1} onClick={onImageClick ? () => onImageClick(i) : undefined} />
        ))}
      </div>
    );
  }

  return (
    <div
      style={{
        gridTemplateColumns: `repeat(${cols},1fr)`,
        gridAutoRows: `calc(calc(calc(min(calc(100vw - ${2 * (w < 648 ? 8 : 40)}px), 12000px)) - calc(${w < 648 ? 4 : 8}px * calc(${cols} - 1))) / ${cols})`,
      }}
      className="grid gap-1 sm:gap-2 md:gap-3 w-full mb-6 ">
      {project.otherImages.map((image, i) => (
        <GridPhoto key={image._key || i} image={image} i={i} vanityBase={vanityBase} data-thumb-index={i + 1} onClick={onImageClick ? () => onImageClick(i) : undefined} />
      ))}
    </div>
  );
}
