"use client";
import { useRef, useState } from "react";
import SanityImage, { type ArtistImage } from "./SanityImage";
import { gsap, useGSAP } from "./lib/gsap";
import Spinner from "./project/Spinner";

type ImageWithMeta = ArtistImage & { asset?: { metadata?: { dimensions?: { aspectRatio?: number | null } | null } | null } | null };

// Filmstrip thumbnail: a fixed height, the photo's own format (clamped so panoramas / tall crops stay
// tidy). Inactive thumbs are dimmed; the active one is fully lit with a thin rule underneath.
const EASE = "power3.out";

export default function PictureThumb({
  image,
  alt,
  visible,
  handleClick,
  index,
}: {
  image: ArtistImage;
  alt: string;
  visible: boolean;
  handleClick: () => void;
  index: number;
}) {
  const [loaded, setLoaded] = useState(false);
  const thumbRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLSpanElement>(null);
  // The dimming sits on an inner layer: the lightbox entrance fades the .picture-thumb itself in.
  const litRef = useRef<HTMLDivElement>(null);
  const hovered = useRef(false);
  const ratio = Math.min(1.6, Math.max(0.66, (image as ImageWithMeta)?.asset?.metadata?.dimensions?.aspectRatio || 1));

  const dim = () => (visible ? 1 : hovered.current ? 0.85 : 0.42);

  useGSAP(
    () => {
      gsap.to(litRef.current, { opacity: dim(), duration: 0.6, ease: EASE, overwrite: "auto" });
      gsap.to(barRef.current, { scaleX: visible ? 1 : 0, duration: 0.6, ease: EASE });
    },
    { dependencies: [visible] },
  );

  // Plain event handlers (GSAP tweens on the thumb itself), outside the useGSAP context.
  function onHover(el: HTMLElement, on: boolean) {
    hovered.current = on;
    gsap.to(el, { scale: on ? 1.06 : 1, duration: 0.45, ease: EASE, overwrite: "auto" });
    gsap.to(litRef.current, { opacity: dim(), duration: 0.45, ease: EASE, overwrite: "auto" });
  }
  function onPress(el: HTMLElement, scale: number) {
    gsap.to(el, { scale, duration: 0.25, ease: EASE, overwrite: "auto" });
  }

  return (
    <div
      ref={thumbRef}
      id={`pictureThumb${index}`}
      className="picture-thumb relative shrink-0 select-none cursor-pointer outline-hidden will-change-transform h-11 mobm:h-12 lg:h-16"
      style={{ aspectRatio: ratio }}
      onClick={handleClick}
      onMouseEnter={(e) => onHover(e.currentTarget, true)}
      onMouseLeave={(e) => onHover(e.currentTarget, false)}
      onMouseDown={(e) => onPress(e.currentTarget, 0.96)}
      onMouseUp={(e) => onPress(e.currentTarget, 1.06)}>
      <div ref={litRef} className="absolute inset-0 overflow-hidden rounded-[2px]" style={{ opacity: visible ? 1 : 0.42 }}>
        <SanityImage onLoad={() => setLoaded(true)} print={!index} blur quality={40} sizes="(max-width: 700px) 25vw, 10vw" fill containerClass="rounded-none" image={image} alt={alt} />
      </div>
      <span ref={barRef} aria-hidden className="absolute left-0 right-0 -bottom-1.5 h-px bg-foreground origin-center" style={{ transform: `scaleX(${visible ? 1 : 0})` }} />
      {!loaded && <Spinner className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />}
    </div>
  );
}
