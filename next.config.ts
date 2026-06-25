import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    root: __dirname,
    ignoreIssue: [
      {
        path: /next\.config\.ts$/,
        title: /Encountered unexpected file in NFT list/
      }
    ]
  }
};

export default nextConfig;
