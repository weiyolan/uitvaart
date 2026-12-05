import localFont from "next/font/local";
import { Space_Mono } from "next/font/google";

/* The fonts the old miloweiler.com actually used (Studio fontSettings):
   serif Fiona, sans Brandon Grotesque, mono Space Mono. Preloaded only under /artist. */
const fiona = localFont({
  src: [{ path: "./fonts/Fiona-Regular.woff2", weight: "400", style: "normal" }],
  declarations: [{ prop: "size-adjust", value: "150%" }], // as the old @font-face
  variable: "--font-serif-family",
  display: "swap",
  fallback: ["ui-serif", "Georgia", "serif"],
});
const brandon = localFont({
  src: [
    { path: "./fonts/Brandon-Grotesque-Regular.woff2", weight: "400", style: "normal" },
    { path: "./fonts/Brandon-Grotesque-Medium.woff2", weight: "500", style: "normal" },
    { path: "./fonts/Brandon-Grotesque-Bold.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-sans-family",
  display: "swap",
  fallback: ["ui-sans-serif", "system-ui", "sans-serif"],
});
const spaceMono = Space_Mono({ subsets: ["latin"], weight: ["400"], variable: "--font-mono-family", display: "swap" });

export const artistFonts = `${fiona.variable} ${brandon.variable} ${spaceMono.variable}`;
