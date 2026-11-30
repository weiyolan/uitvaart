/* next/image loader: let the Sanity CDN resize (fast, cached at the edge)
   instead of the Next/Netlify optimizer fetching the full-size original
   (scans are up to 11648 px wide). Keeps the URL's crop/rect/fit and scales
   an explicit height with the width so the aspect ratio stays. */
type LoaderProps = { src: string; width: number; quality?: number };

export default function sanityImageLoader({ src, width, quality }: LoaderProps): string {
  if (!src.startsWith("https://cdn.sanity.io/")) return src;
  const u = new URL(src);
  const w0 = Number(u.searchParams.get("w"));
  const h0 = Number(u.searchParams.get("h"));
  if (w0 && h0) u.searchParams.set("h", String(Math.round((width * h0) / w0)));
  u.searchParams.set("w", String(width));
  u.searchParams.set("q", String(quality ?? 75));
  if (!u.searchParams.has("auto")) u.searchParams.set("auto", "format");
  return u.toString();
}
