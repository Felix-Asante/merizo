import type { MetadataRoute } from "next";
import { AppConfig } from "@/config/app-config";

// The app's background color. The browser reads this file without our CSS
const BACKGROUND = "#10110f";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: AppConfig.name,
    short_name: AppConfig.name,
    description: AppConfig.description,
    start_url: "/home",
    display: "standalone",
    background_color: BACKGROUND,
    theme_color: BACKGROUND,
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
