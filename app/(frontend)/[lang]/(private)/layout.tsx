import { ebGaramond } from "@/lib/fonts";
import { SmoothScroll } from "@/components/shared/SmoothScroll";
import { SiteArrived } from "@/components/entry/TransitionCurtain";
import "../../../globals.css";

export default function PrivateLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`${ebGaramond.variable} mw-p`}>
      <SiteArrived site="private" />
      <SmoothScroll>{children}</SmoothScroll>
    </div>
  );
}
