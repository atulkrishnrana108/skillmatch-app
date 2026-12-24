import type { NextConfig } from "next";
const nextConfig: NextConfig = {
  serverExternalPackages: ["@electric-sql/pglite", "pg", "pdf-parse", "mammoth"],
  agentRules: false,
};
export default nextConfig;