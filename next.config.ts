import type { NextConfig } from "next";
import path from "node:path";

const isCapacitorStaticExport = process.env.CAPACITOR_STATIC_EXPORT === "true";

const nextConfig: NextConfig = {
  outputFileTracingRoot: path.resolve(__dirname),
  serverExternalPackages: ["web-push"],
  ...(isCapacitorStaticExport
    ? {
        output: "export",
        trailingSlash: true,
      }
    : {}),
  images: {
    unoptimized: true,
  },
  webpack: (config) => {
    // pdfjs-dist optional node canvas dependency is never needed in the browser
    config.resolve.alias = {
      ...config.resolve.alias,
      canvas: false,
    };
    return config;
  },
};

export default nextConfig;
