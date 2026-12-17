import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  async rewrites() {
    return [
      {
        source: "/@:handle",
        destination: "/kreator/:handle",
      },
    ];
  },
  async headers() {
    return [
      {
        source: "/api/storage/:path*",
        headers: [
          {
            key: "X-Robots-Tag",
            value: "noai, noimageai",
          },
        ],
      },
      {
        source: "/kreator/:path*",
        headers: [
          {
            key: "X-Robots-Tag",
            value: "noai, noimageai",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
