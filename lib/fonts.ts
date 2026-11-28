import { EB_Garamond, Geist_Mono, IBM_Plex_Mono, IBM_Plex_Sans, Instrument_Sans } from "next/font/google";

/* Private site */
export const ebGaramond = EB_Garamond({
  variable: "--font-eb",
  subsets: ["latin"],
  weight: ["400", "500"],
  style: ["normal", "italic"],
  display: "swap",
});

/* Corporate site (variables consumed by components/corporate/corporate.css) */
const inst = Instrument_Sans({ variable: "--cf-inst", subsets: ["latin"], weight: "variable", axes: ["wdth"], display: "swap" });
const plex = IBM_Plex_Sans({ variable: "--cf-plex", subsets: ["latin"], weight: ["400", "500"], display: "swap" });
const plexm = IBM_Plex_Mono({ variable: "--cf-plexm", subsets: ["latin"], weight: ["400", "500", "600"], display: "swap" });
const geist = Geist_Mono({ variable: "--cf-geist", subsets: ["latin"], weight: ["400", "500"], display: "swap" });

export const corporateFonts = `${inst.variable} ${plex.variable} ${plexm.variable} ${geist.variable}`;
