import type { MetadataRoute } from "next";
import { totals } from "@/lib/animals";
import { SITE } from "@/lib/site";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${SITE}: ${totals.animals} endangered animals`,
    short_name: SITE,
    description: `${totals.animals} endangered animals, how many are left, what threatens them and what is keeping them alive.`,
    start_url: "/",
    display: "standalone",
    background_color: "#eef4f3",
    theme_color: "#eef4f3",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
