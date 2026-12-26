import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  // Next 16 caches aggressively; live-commerce routes opt out with `export const instant = false`.
  cacheComponents: true,
  partialPrefetching: true,
  // Tailwind 4 in this scaffold is wired through the Turbopack loader rule (not PostCSS).
  // Kept exactly as generated: without it globals.css ships raw `@theme` and no utilities.
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  images: {
    remotePatterns: [
      // product media served by the backend itself
      { protocol: "http", hostname: "localhost", port: "9000", pathname: "/**" },
      // Dr. Scent's live catalogue imagery (imported product media)
      { protocol: "https", hostname: "dr-scent.com", pathname: "/**" },
      // the Medusa starter's public demo bucket
      {
        protocol: "https",
        hostname: "medusa-public-images.s3.eu-west-1.amazonaws.com",
        pathname: "/**",
      },
    ],
  },
}

export default nextConfig
