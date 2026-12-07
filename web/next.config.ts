import type { NextConfig } from "next";

/** The backend serves uploaded files (backend/uploads) at /uploads. */
const apiBaseUrl = process.env.PMS_API_BASE_URL?.replace(/\/?$/, "/");

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
    // An employee photo is sent to a server action as base64 (up to 2 MB of image).
    serverActions: { bodySizeLimit: "4mb" },
  },
  // Same-origin photo URLs: /uploads/employees/x.png is read from the backend.
  async rewrites() {
    return apiBaseUrl ? [{ source: "/uploads/:path*", destination: `${apiBaseUrl}uploads/:path*` }] : [];
  },
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
  logging: {
    serverFunctions: false,
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
