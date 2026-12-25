export const SITE = "Fading Earth";
export const SITE_WORDS: readonly [string, string] = ["Fading", "Earth"];
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/+$/, "");

export const PAGES = [
  { href: "/animals", label: "Animals", about: "Search and filter every animal" },
  { href: "/map", label: "Map", about: "See where they live on a 3D globe" },
  { href: "/numbers", label: "Numbers", about: "How many are left, all in one place" },
  { href: "/threats", label: "Threats", about: "What is pushing them out" },
  { href: "/compare", label: "Compare", about: "Put animals side by side" },
  { href: "/help", label: "Help", about: "What works, and what you can do" },
];

/** A stronger version of an animal's colour, for points and marks drawn on a light page. */
export const deep = (hex: string) => {
  const ink = [14, 31, 28];
  return `#${[1, 3, 5].map((at, i) => Math.round(parseInt(hex.slice(at, at + 2), 16) * 0.62 + ink[i] * 0.38).toString(16).padStart(2, "0")).join("")}`;
};

/** The main photo, the second photo, the animal cut out of the main photo (large and small), and its face. */
export type Size = "" | "-2" | "-cut" | "-cut-sm" | "-dot";
export const photo = (slug: string, size: Size = "") => `/animals/${slug}${size}.webp`;
