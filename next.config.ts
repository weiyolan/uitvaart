import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // All next/image sources are Sanity scans: resized by the Sanity CDN.
    loader: "custom",
    loaderFile: "./lib/sanity-image-loader.ts",
    remotePatterns: [{ protocol: "https", hostname: "cdn.sanity.io" }],
  },
};

export default nextConfig;
