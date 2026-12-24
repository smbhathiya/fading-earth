export const SITE = "Still Here";

export const PAGES = [
  { href: "/animals", label: "Animals", about: "Search and filter every animal" },
  { href: "/map", label: "Map", about: "See where they live on a 3D globe" },
  { href: "/numbers", label: "Numbers", about: "How many are left, all in one place" },
  { href: "/threats", label: "Threats", about: "What is pushing them out" },
  { href: "/compare", label: "Compare", about: "Put animals side by side" },
  { href: "/help", label: "Help", about: "What works, and what you can do" },
];

export type Size = "" | "-xl" | "-sm" | "-card" | "-dot" | "-2" | "-cut" | "-mask";
export const photo = (slug: string, size: Size = "") => `/animals/${slug}${size}.webp`;
