"use client";
import { useEffect, useRef } from "react";
import PictureThumb from "./PictureThumb";
import { gsap } from "./lib/gsap";
import { useAppContext } from "./context/ArtistApp";
import { horizontalLoop, type HorizontalLoop } from "./lib/horizontalLoopCenter";
import type { ArtistImage } from "./SanityImage";

export default function ProjectPictures({ images, handleVisibility, visibleItem }: { images: ArtistImage[]; handleVisibility: (i: number) => void; visibleItem: boolean[] }) {
  const container = useRef<HTMLDivElement>(null);
  const loopRef = useRef<HorizontalLoop | null>(null);
  const { width } = useAppContext();
  const activeIndex = visibleItem ? visibleItem.indexOf(true) : 0;
  const activeRef = useRef(activeIndex);
  useEffect(() => {
    activeRef.current = activeIndex;
  });

  // Seamless infinite loop, but only when the thumbnails actually overflow the
  // container — otherwise a static centered row reads better. Rebuilt on breakpoint
  // changes (thumb sizes change) and when the image count changes.
  useEffect(() => {
    const cont = container.current;
    if (!cont) return;
    let loop: HorizontalLoop | null = null;
    const raf = requestAnimationFrame(() => {
      const items = gsap.utils.toArray<HTMLElement>(cont.querySelectorAll(".picture-thumb"));
      if (items.length < 2) return;
      const totalW = items.reduce((s, el) => s + el.offsetWidth, 0) + (items.length - 1) * 6;
      if (totalW <= cont.offsetWidth + 4) return; // not enough to loop -> static centered
      // The loop needs normal left-aligned offsets; justify-center (used for the static
      // case) gives overflowing flex items odd offsetLeft values that break its math.
      cont.classList.remove("justify-center");
      // No horizontal Draggable: it fights the sheet's vertical drag-to-dismiss. The
      // loop is driven by click-to-center + arrow keys, wrapping seamlessly both ways.
      loop = horizontalLoop(items, { paused: true, center: cont });
      loopRef.current = loop;
      loop.toIndex(activeRef.current, { duration: 0 });
    });
    return () => {
      cancelAnimationFrame(raf);
      if (loop) {
        loop.kill();
        loop.revertLoop();
      }
      loopRef.current = null;
      cont.classList.add("justify-center");
    };
  }, [width, images.length]);

  // Center the active thumbnail whenever the selection changes. Resync the loop's
  // internal index to the real playhead first so repeated/wrap-around moves don't drift.
  useEffect(() => {
    const loop = loopRef.current;
    if (!loop) return;
    loop.closestIndex(true);
    loop.toIndex(activeIndex, { duration: 0.9, ease: "expo.out" });
  }, [activeIndex]);

  return (
    <div ref={container} data-lenis-prevent data-clickable="true" className="project-pictures relative flex justify-center items-end w-full h-fit overflow-hidden select-none pt-2 pb-3 gap-1.5">
      {images.map((image, i) => (
        <PictureThumb handleClick={() => handleVisibility(i)} visible={visibleItem[i]} image={image} index={i} key={i} alt={`Preview of picture ${i} of this project`} />
      ))}
    </div>
  );
}
