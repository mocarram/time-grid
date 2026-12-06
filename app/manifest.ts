import type { MetadataRoute } from "next";

// Colours are the midnight theme's bg token, so launch has no white flash.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "TimeGrid",
    short_name: "TimeGrid",
    description:
      "Compare times across your team's cities, with daylight saving handled for you.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#0f172a",
    theme_color: "#0f172a",
    categories: ["productivity", "utilities"],
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    shortcuts: [
      {
        name: "Add timezone",
        url: "/?action=add",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }],
      },
    ],
  };
}
