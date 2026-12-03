import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Local product images use plain <img> + static imports (see
    // src/lib/static-assets.ts). Keep unoptimized for any remaining
    // next/image usage so private-app auth is not required by /_next/image.
    unoptimized: true,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
    ],
  },
};

export default nextConfig;
