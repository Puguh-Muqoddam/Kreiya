import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  async rewrites() {
    return [
      {
        source: "/@:handle",
        destination: "/kreator/:handle",
      },
    ];
  },
  async headers() {
    const securityHeaders = [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "X-Frame-Options", value: "SAMEORIGIN" },
      {
        key: "Permissions-Policy",
        value: "camera=(), microphone=(), geolocation=()",
      },
    ];

    const noAiHeaders = [
      {
        key: "X-Robots-Tag",
        value: "noai, noimageai",
      },
    ];

    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
      {
        source: "/api/storage/:path*",
        headers: noAiHeaders,
      },
      {
        source: "/kreator/:path*",
        headers: noAiHeaders,
      },
      {
        source: "/showcase",
        headers: noAiHeaders,
      },
      {
        source: "/explore",
        headers: noAiHeaders,
      },
    ];
  },
};

export default nextConfig;
