import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Private Cursor apps sit behind an auth gate. The default Image
    // Optimization API does not forward auth headers when fetching `src`,
    // and some hosts omit or mishandle `public/` for `/_next/image`. Serve
    // images as-is so the browser loads bundled `/_next/static/media/*`
    // (or same-origin public paths) with the user session.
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
