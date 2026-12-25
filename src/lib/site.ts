export const SITE = "Fading Earth";
export const SITE_WORDS: readonly [string, string] = ["Fading", "Earth"];

export const PAGES = [
  { href: "/animals", label: "Animals", about: "Search and filter every animal" },
  { href: "/map", label: "Map", about: "See where they live on a 3D globe" },
  { href: "/numbers", label: "Numbers", about: "How many are left, all in one place" },
  { href: "/threats", label: "Threats", about: "What is pushing them out" },
  { href: "/compare", label: "Compare", about: "Put animals side by side" },
  { href: "/help", label: "Help", about: "What works, and what you can do" },
];

/** The main photo, the second photo, the animal cut out of the main photo (large and small), and its face. */
export type Size = "" | "-2" | "-cut" | "-cut-sm" | "-dot";
export const photo = (slug: string, size: Size = "") => `/animals/${slug}${size}.webp`;
