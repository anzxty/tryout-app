import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "TryoutApp | Latihan SKD CPNS 2026",
    short_name: "TryoutApp",
    description: "Latihan tryout SKD CPNS (TWK, TIU, TKP) dengan sistem seperti CAT BKN.",
    start_url: "/",
    display: "standalone",
    background_color: "#FFFFFF",
    theme_color: "#16A34A",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
