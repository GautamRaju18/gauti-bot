import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // pdf-parse uses Node.js built-ins that shouldn't be bundled for the client
  serverExternalPackages: ["pdf-parse"],
};

export default nextConfig;
