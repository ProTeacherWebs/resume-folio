import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  serverExternalPackages: [
    "pdf-lib",
    "@pdf-lib/fontkit",
    "docx",
    "unpdf",
    "mammoth",
    "jszip",
  ],
};

export default nextConfig;
