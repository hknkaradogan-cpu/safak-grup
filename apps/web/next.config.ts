import type { NextConfig } from "next";

const config: NextConfig = {
  transpilePackages: ["@safak/pricing"],
  poweredByHeader: false,
  devIndicators: false,
  images: { formats: ["image/avif", "image/webp"] },
  async headers() {
    // Geliştirmede Expo web önizlemesi farklı porttan API'yi çağırabilsin (mobil uygulamalar CORS'a tabi değildir)
    const devCors = process.env.NODE_ENV === "development"
      ? [{ source: "/api/:path*", headers: [
          { key: "Access-Control-Allow-Origin", value: "*" },
          { key: "Access-Control-Allow-Methods", value: "GET,POST,PUT,DELETE,OPTIONS" },
          { key: "Access-Control-Allow-Headers", value: "content-type, authorization" },
        ] }]
      : [];
    return [
      ...devCors,
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default config;
