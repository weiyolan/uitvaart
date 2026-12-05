/* Port of the old src/components/Layout.jsx */
import type { ComponentPropsWithoutRef } from "react";
import { twMerge } from "tailwind-merge";

type LayoutProps = ComponentPropsWithoutRef<"div"> & { cardSection?: boolean };

export default function Layout({ children, className, cardSection, ...props }: LayoutProps) {
  if (cardSection) {
    return (
      <div className={twMerge(` mx-auto w-full px-2 lg:px-10 visible overflow-visible`, className)} {...props}>
        {children}
      </div>
    );
  }

  return (
    <div className={twMerge(` mx-auto w-full px-4 mobm:px-6 sm:px-12 lg:px-0 visible`, className)} {...props}>
      {children}
    </div>
  );
}
