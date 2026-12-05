import type { ReactNode } from "react";
import { twMerge } from "tailwind-merge";

export default function GalleryTitle({ children, className, h1 }: { children?: ReactNode; className?: string; h1?: boolean }) {
  if (h1) {
    return <h1 className={twMerge(" sr-only text-center md:text-left  text-3xl mb-2 pt-12 ", className)}>{children}</h1>;
  }

  return <h2 className={twMerge("  font-mono text-left text-inherit text-sm  mb-12 pt-20 ", className)}>{children}</h2>;
}
