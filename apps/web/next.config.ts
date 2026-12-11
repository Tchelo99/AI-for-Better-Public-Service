import path from "node:path";
import type { NextConfig } from "next";

// Monorepo root (pnpm workspace): standalone output traces files from here.
const repoRoot = path.join(process.cwd(), "..", "..");

const nextConfig: NextConfig = {
  // T14: self-contained server for the Docker image (server.js + traced node_modules).
  output: "standalone",
  outputFileTracingRoot: repoRoot,
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    root: repoRoot,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
