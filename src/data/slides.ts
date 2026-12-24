import type { Slide } from "@/components/glass-renderer";
import type { Animal } from "./animals";

export function slideFor(a: Animal, which: "hero" | "second" = "hero"): Slide {
  const right = a.side === "right";
  const base = `/animals/${a.slug}`;
  return {
    src: which === "hero" ? `${base}.webp` : `${base}-2.webp`,
    srcSmall: which === "hero" ? `${base}-sm.webp` : `${base}-2.webp`,
    focal: which === "hero" ? a.focal : [0.4, 0.42],
    anchor: [right ? 0.36 : 0.64, 0.42],
    zoom: a.zoom,
    bleed: which === "hero" ? a.bleed : 0,
    shade: right ? 1 : -1,
  };
}
