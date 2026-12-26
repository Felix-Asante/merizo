import type { NextConfig } from "next";

const SESSION_COOKIE = "better-auth.session_token";

const nextConfig: NextConfig = {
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
