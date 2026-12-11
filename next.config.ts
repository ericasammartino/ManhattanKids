import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@electric-sql/pglite"],
  // Dev previews often open via 127.0.0.1; without this, Next blocks HMR/assets.
  allowedDevOrigins: ["127.0.0.1"],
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
