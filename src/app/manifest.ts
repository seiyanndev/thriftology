import type { MetadataRoute } from "next";

/** Makes Thriftology installable: "Add to Home Screen" opens it full-screen like an app. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Thriftology",
    short_name: "Thriftology",
    description: "Know what it's worth before you buy it. Scan, price and track your thrift finds.",
    id: "/",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f7f8f6",
    theme_color: "#f7f8f6",
    categories: ["business", "productivity", "shopping"],
    icons: [
      { src: "/icon/192", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon/512", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon/512", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
