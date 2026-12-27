import type { NextConfig } from "next";

const SESSION_COOKIE = "better-auth.session_token";

// Inline scripts stay allowed: nonces would make every page render on request
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const nextConfig: NextConfig = {
  headers: async () => [
    {
      source: "/(.*)",
      headers: [
        { key: "Content-Security-Policy", value: contentSecurityPolicy },
        { key: "Strict-Transport-Security", value: "max-age=63072000" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        {
          key: "Permissions-Policy",
          value: "camera=(), microphone=(), geolocation=()",
        },
      ],
    },
  ],
  logging: {
    fetches: {
      fullUrl: true,
      hmrRefreshes: true,
    },
  },
  reactCompiler: {
    compilationMode: "annotation",
  },
  rewrites: async () => ({
    // Signed-out visitors see the public page at "/" instead of Home
    beforeFiles: [
      {
        source: "/",
        destination: "/welcome",
        missing: [
          { type: "cookie", key: SESSION_COOKIE },
          // The name it gets over https
          { type: "cookie", key: `__Secure-${SESSION_COOKIE}` },
        ],
      },
    ],
    afterFiles: [],
    fallback: [],
  }),
};

export default nextConfig;
