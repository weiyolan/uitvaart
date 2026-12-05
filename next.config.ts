import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // All next/image sources are Sanity scans: resized by the Sanity CDN.
    loader: "custom",
    loaderFile: "./lib/sanity-image-loader.ts",
    remotePatterns: [{ protocol: "https", hostname: "cdn.sanity.io" }],
    // Next 16 only allows listed qualities; 30/80 are used by the artist chapter (thumbs / photos).
    qualities: [30, 75, 80],
  },
  /* Artist chapter went flat (no category pages): old category URLs → home, old project URLs → /artist/<slug>.
     308, checked before the filesystem. A project slug may never equal one of these (Studio validation). */
  async redirects() {
    const cat = ":cat(set-photography|personal-work|portraits|products)";
    return [
      { source: `/:lang(nl|en|fr)/artist/${cat}`, destination: "/:lang/artist", permanent: true },
      { source: `/:lang(nl|en|fr)/artist/${cat}/:slug`, destination: "/:lang/artist/:slug", permanent: true },
    ];
  },
};

export default nextConfig;
