import { corporateFonts } from "@/lib/fonts";
import "@/components/corporate/corporate.css";

export default function CorporateLayout({ children }: { children: React.ReactNode }) {
  return <div className={corporateFonts}>{children}</div>;
}
