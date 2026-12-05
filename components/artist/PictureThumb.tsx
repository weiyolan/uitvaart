"use client";
import { useRef, useState, type MouseEvent } from "react";
import SanityImage, { type ArtistImage } from "./SanityImage";
import { gsap, useGSAP } from "./lib/gsap";
import Spinner from "./project/Spinner";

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

  // Active thumb lifts up. Driven by GSAP (not CSS) so it composes with the
  // hover scale below — both are transforms on the same element.
  const { contextSafe } = useGSAP(
    () => {
      gsap.to(thumbRef.current, { y: visible ? -6 : 0, duration: 0.5, ease: "power1.inOut" });
    },
    { dependencies: [visible] },
  );

  // Poppy scale on hover/press for a bigger preview.
  const pop = (scale: number, ease = "back.out(2)") =>
    contextSafe(({ currentTarget }: MouseEvent) => {
      gsap.to(currentTarget, { scale, duration: 0.35, ease, overwrite: "auto" });
    });

  return (
    <div
      ref={thumbRef}
      id={`pictureThumb${index}`}
      className="picture-thumb relative flex select-none cursor-pointer w-fit h-fit outline-hidden will-change-transform
      before:block before:w-14 mobm:before:w-20 lg:before:w-24 before:pt-[100%]"
      onClick={handleClick}
      onMouseEnter={pop(1.18)}
      onMouseLeave={pop(1, "power3.out")}
      onMouseDown={pop(0.95, "power2.out")}
      onMouseUp={pop(1.18)}>
      <div className="absolute w-full h-full top-0 left-0">
        <SanityImage onLoad={() => setLoaded(true)} print={!index} blur quality={30} sizes="(max-width: 700px) 20vw, 13vw" fill containerClass="rounded-none" image={image} alt={alt} />
      </div>
      {!loaded && <Spinner className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />}
    </div>
  );
}
