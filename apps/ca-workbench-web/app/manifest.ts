import type { MetadataRoute } from "next";

/** Installable app for both CAs (desktop) and business owners (phone). Start at sign-in: a signed-in person is sent on to their own home. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Kosh AI",
    short_name: "Kosh",
    description: "GST for small businesses and their CAs: send a bill, see what is due, approve before anything is filed.",
    start_url: "/signin",
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#F4EEE1",
    theme_color: "#1D2421",
    lang: "en-IN",
    categories: ["business", "finance", "productivity"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Approve a bill", short_name: "Approve", url: "/owner/approve", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Client queue", short_name: "Clients", url: "/clients", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Deadlines", short_name: "Deadlines", url: "/compliance/calendar", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
