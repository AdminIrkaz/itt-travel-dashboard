import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: { serverActions: { bodySizeLimit: "4mb" } },
  serverExternalPackages: ["@prisma/client", "prisma"],
};

export default nextConfig;
