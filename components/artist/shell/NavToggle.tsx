"use client";
/* Port of the old NavToggle (hamburger ↔ cross morph). */
import { useRef } from "react";
import { gsap, useGSAP } from "../lib/gsap";
import { useAppContext } from "../context/ArtistApp";

export default function NavToggle({ open, onClick, className }: { open: boolean; onClick: () => void; className?: string }) {
  const { t } = useAppContext();
  return (
    <button onClick={onClick} aria-expanded={open} title={t.menuToggle} aria-label={t.menuToggle} className={"flex justify-center items-center w-[50px] h-[50px] text-foreground " + (className || "")}>
      <svg className="w-[17px] sm:w-[23px]" viewBox="0 0 23 23" aria-hidden="true">
        <Path open={open} closeD="M 2 2.5 L 20 2.5" openD="M 3 16.5 L 17 2.5" closeOp={1} openOp={1} />
        <Path open={open} closeD="M 2 9.423 L 20 9.423" openD="M 2 9.423 L 20 9.423" closeOp={1} openOp={0} />
        <Path open={open} closeD="M 2 16.346 L 20 16.346" openD="M 3 2.5 L 17 16.346" closeOp={1} openOp={1} />
      </svg>
    </button>
  );
}

function Path({ open, openD, closeD, openOp, closeOp }: { open: boolean; openD: string; closeD: string; openOp: number; closeOp: number }) {
  const pathRef = useRef<SVGPathElement>(null);

  useGSAP(
    () => {
      gsap.to(pathRef.current, {
        attr: { d: open ? openD : closeD },
        duration: 0.3,
        ease: "expo.out",
      });

      if (openOp !== closeOp)
        gsap.to(pathRef.current, {
          strokeOpacity: open ? openOp : closeOp,
          duration: 0.3,
          x: open ? "-100%" : 0,
          ease: "expo.out",
        });
    },
    { dependencies: [open] },
  );

  return <path ref={pathRef} fill="transparent" strokeWidth="2.5" d={closeD} stroke="currentColor" strokeLinecap="round" />;
}
