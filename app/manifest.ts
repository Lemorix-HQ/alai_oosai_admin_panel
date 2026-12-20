import type { MetadataRoute } from "next";

/**
 * Web app manifest, served by Next at /manifest.webmanifest and linked from
 * every page automatically. It is what makes the panel installable.
 *
 * The icons are generated from app/app_icon.png into public/icons/. The
 * maskable pair is the same artwork shrunk onto its own background, so an
 * Android circle or squircle mask does not clip the tile's corners.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Alai Oosai Admin",
    short_name: "Alai Oosai",
    description: "Parish Admin Portal - Alai Oosai",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#ffffff",
    // Manifest cannot read CSS variables: literals mirror --primary / --surface-container-lowest.
    theme_color: "#0077b6",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
