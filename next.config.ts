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
};

export default nextConfig;
