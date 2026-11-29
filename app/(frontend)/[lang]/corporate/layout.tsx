import { corporateFonts } from "@/lib/fonts";

export default function CorporateLayout({ children }: { children: React.ReactNode }) {
  return <div className={corporateFonts}>{children}</div>;
}
