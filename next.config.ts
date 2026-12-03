import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // The dev badge sits bottom-left and covers the exam's mobile "previous" button.
  devIndicators: false,
};

export default nextConfig;
