import type { NextConfig } from "next";

const config: NextConfig = {
  // Pin the root so a lockfile in a parent folder is never picked up.
  turbopack: { root: __dirname },
  // Let browsers keep animal photos for a day, then refresh them in the background.
  headers: async () => [
    { source: "/animals/:photo(.+\\.webp)", headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=2592000" }] },
  ],
};

export default config;
