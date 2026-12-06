import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  images: {
    formats: ["image/webp", "image/avif"],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**.wordmashup.online",
      },
    ],
  },
  experimental: {
    agentUpgrade: "security",
  },
};

export default nextConfig;