import type { AnimalCard } from "./types";

/** Softens the sides of a cut-out where the original photo ended. */
export function fadeCut([x0, , x1, y1]: AnimalCard["box"]): React.CSSProperties {
  const sides = `linear-gradient(to right, ${x0 < 0.02 ? "transparent, #000 22%" : "#000"}, ${x1 > 0.98 ? "#000 72%, transparent" : "#000"})`;
  const down = `linear-gradient(#000, #000 ${y1 > 0.96 ? "68%, transparent" : "100%"})`;
  return { maskImage: `${sides}, ${down}`, maskComposite: "intersect" };
}
