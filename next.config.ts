import type { NextConfig } from "next";

/**
 * Express API URL for rewrites (default: `http://127.0.0.1:3001`).
 * Run `npm run dev` in the repo root so Next stays on **3000**; run the backend on **3001**.
 * If Next falls back to 3001 when 3000 is busy, rewrites would target the wrong process.
 */
const backendUrl = process.env.BACKEND_URL ?? "http://127.0.0.1:3001";

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      { source: "/sources", destination: `${backendUrl}/sources` },
      { source: "/sources/:id", destination: `${backendUrl}/sources/:id` },
      { source: "/api/sources", destination: `${backendUrl}/api/sources` },
      { source: "/api/sources/:id", destination: `${backendUrl}/api/sources/:id` },
      { source: "/query", destination: `${backendUrl}/query` },
      { source: "/ingestion", destination: `${backendUrl}/ingestion` },
      { source: "/ingestion-jobs", destination: `${backendUrl}/ingestion-jobs` },
    ];
  },
  experimental: {
    /**
     * Next 15.5 defaults this to true; it injects dev-only segment-explorer nodes that can
     * break dev with: "Could not find ... SegmentViewNode in the React Client Manifest"
     * and follow-on "__webpack_modules__[moduleId] is not a function" on `/`.
     */
    devtoolSegmentExplorer: false,
    /**
     * Allow large client-side bodies (e.g. base64-ish / JSON and large uploads proxied
     * via rewrites) to reach the Express backend without Next truncation.
     */
    middlewareClientMaxBodySize: "100mb",
  },
};

export default nextConfig;
