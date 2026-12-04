import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // The dev badge sits bottom-left and covers the exam's mobile "previous" button.
  devIndicators: false,
  // The question bank moved into the dashboard; keep old links working.
  async redirects() {
    return [{ source: "/admin/soal", destination: "/dashboard/bank-soal", permanent: true }];
  },
};

export default nextConfig;
