"use client";
import { useRef } from "react";
import { gsap, useGSAP } from "./lib/gsap";
import { useAppContext } from "./context/ArtistApp";

export default function PictureIndicator({
  handleVisibility,
  visibleItem,
  mainPictureWidth,
}: {
  handleVisibility: (i: number) => void;
  visibleItem: boolean[];
  mainPictureWidth?: number | null;
}) {
  const indicatorRef = useRef<HTMLDivElement>(null);
  const { width } = useAppContext();

  useGSAP(() => {
    gsap.to(indicatorRef.current, { autoAlpha: 1 });
  });

  return (
    <div
      ref={indicatorRef}
      style={{ width: (width ?? 0) < 1024 ? "fit" : mainPictureWidth + "px" }}
      className="picture-indicator relative min-w-fit  inline-flex opacity-0 invisible   mx-auto justify-center items-center gap-2 my-4 mobl:my-8 lg:my-6 mt-2">
      {visibleItem.map((item, i) => (
        <Bol handleClick={() => handleVisibility(i)} visible={item} key={i} />
      ))}
    </div>
  );
}

function Bol({ visible, handleClick }: { visible: boolean; handleClick: () => void }) {
  const bol = useRef<SVGSVGElement>(null);
  useGSAP(
    () => {
      gsap.to(bol.current, visible ? { width: 8, height: 8, duration: 0.2 } : { width: 6, height: 6, duration: 0.2 });
    },
    { dependencies: [visible] },
  );

  return (
    <svg
      style={{ width: 6, height: 6 }}
      ref={bol}
      onClick={handleClick}
      className={`${visible ? "opacity-100" : "opacity-30 hover:opacity-40 cursor-pointer"} transition-all`}
      viewBox="0 0 5 5"
      fill="none"
      xmlns="http://www.w3.org/2000/svg">
      <circle cx="2.5" cy="2.5" r="2.5" fill="#D9D9D9" />
    </svg>
  );
}
