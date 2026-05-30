import type { NextConfig } from "next";

/**
 * Production deployment config.
 *
 *   STANDALONE=1 npm run build
 *     → emits a self-contained .next/standalone folder with only the
 *       node_modules actually needed to run the app. Drop this folder
 *       onto a VPS, set env vars, and `node server.js` — done.
 *
 * Vercel ignores `output: "standalone"` (their build system handles
 * everything), so omitting the env var on Vercel is fine.
 */
const nextConfig: NextConfig = {
  output: process.env.STANDALONE === "1" ? "standalone" : undefined,

  // Next 16 removed the inline `eslint` config — lint no longer runs
  // during `next build` at all. Run `npm run lint` separately in CI.

  // `sharp` is a native module Next packages it automatically when used
  // for image optimisation, but we ALSO call it directly in the upload
  // pipeline (src/server/upload/service.ts). Listing it here keeps the
  // package external to the server bundle so it loads correctly.
  serverExternalPackages: ["@prisma/client", "sharp", "bcryptjs"],

  images: {
    // Permit serving uploaded /uploads/* via next/image. Add remote hosts
    // here when you migrate uploads to S3 / Cloudflare R2 / etc.
    remotePatterns: [
      // { protocol: "https", hostname: "your-bucket.r2.cloudflarestorage.com" },
    ],
  },

  // Be explicit about the bodySizeLimit for Server Actions. Default is 1 MB;
  // photo uploads are capped at 5 MB and document uploads at 20 MB by the
  // upload service, so the action-side limit must be at least as large.
  experimental: {
    serverActions: {
      bodySizeLimit: "25mb",
    },
  },
};

export default nextConfig;
