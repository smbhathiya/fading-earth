import type { ReactNode } from "react";
import { photo } from "@/lib/site";
import type { AnimalCard } from "@/lib/types";

/**
 * The one way a cut-out animal is shown in a tile. Every animal covers about the
 * same area, whatever its shape, so a whale and a penguin look equally important.
 * Animals with feet share a ground line. Swimmers float in the middle.
 */
export function Cutout({ a, alt = "", eager = false }: { a: Pick<AnimalCard, "slug" | "aspect" | "sea">; alt?: string; eager?: boolean }) {
  const width = Math.min(Math.sqrt(0.46 * a.aspect), 0.94, 0.87 * a.aspect);
  return (
    <span className={a.sea ? "fig fig-sea" : "fig"}>
      <span style={{ "--w": `${(width * 100).toFixed(1)}%` } as React.CSSProperties}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photo(a.slug, "-cut-sm")} alt={alt} width={900} height={Math.round(900 / a.aspect)} loading={eager ? "eager" : "lazy"} decoding="async" draggable={false} />
      </span>
    </span>
  );
}

/** The top of every page: a field of colour, a large title, and one animal standing in it. */
export function PageTop({ title, a, children }: { title: string; a: AnimalCard; children: ReactNode }) {
  return (
    <header className="page-top" style={{ "--accent": a.accent } as React.CSSProperties}>
      <div className="wrap">
        <div><h1>{title}</h1>{children}</div>
        <Cutout a={a} eager />
      </div>
    </header>
  );
}
