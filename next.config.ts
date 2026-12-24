import type { NextConfig } from "next";

const config: NextConfig = {
  // Pin the root so a lockfile in a parent folder is never picked up.
  turbopack: { root: __dirname },
};

export default config;
