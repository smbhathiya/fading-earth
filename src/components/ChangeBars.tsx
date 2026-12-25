import Link from "next/link";
import type { AnimalCard } from "@/lib/types";

/** Two bars per animal: how many there were, and how many there are. */
export function ChangeBars({ animals }: { animals: AnimalCard[] }) {
  return (
    <ul className="change">
      {animals.map(({ slug, name, accent, change: c }) => {
        if (!c) return null;
        const small = `${Math.max((c.low / c.high) * 100, 1.5)}%`;
        const rows = [[c.fromYear, c.from, c.dir === "up" ? small : "100%"], [c.toYear, c.to, c.dir === "up" ? "100%" : small]];
        return (
          <li key={slug} className="glass" style={{ "--accent": accent } as React.CSSProperties}>
            <h3><Link href={`/animals/${slug}`}>{name}</Link></h3>
            {rows.map(([year, figure, width], i) => (
              <div key={year} className={i ? "now" : "then"}>
                <p><span>{year}</span><b>{figure}</b></p>
                <span className="bar-track" aria-hidden="true"><i style={{ width }} /></span>
              </div>
            ))}
          </li>
        );
      })}
    </ul>
  );
}
