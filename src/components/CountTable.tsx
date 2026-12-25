"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { photo } from "@/lib/site";
import type { AnimalCard } from "@/lib/types";
import { StatusMark, TrendMark } from "./Bits";

const COLS = {
  name: ["Animal", (a: AnimalCard) => a.name],
  count: ["Left in the wild", (a: AnimalCard) => a.count ?? Infinity],
  status: ["Status", (a: AnimalCard) => a.status],
  trend: ["Trend", (a: AnimalCard) => a.trend],
  group: ["Type", (a: AnimalCard) => a.group],
  place: ["Where", (a: AnimalCard) => a.place],
} as const;
type Col = keyof typeof COLS;

export function CountTable({ animals }: { animals: AnimalCard[] }) {
  const [col, setCol] = useState<Col>("count");
  const [down, setDown] = useState(false);
  const rows = useMemo(() => {
    const get = COLS[col][1];
    const by = (a: AnimalCard, b: AnimalCard) => {
      const [x, y] = [get(a), get(b)];
      return typeof x === "number" ? (x === y ? 0 : x < (y as number) ? -1 : 1) : x.localeCompare(y as string);
    };
    return [...animals].sort((a, b) => (down ? -1 : 1) * by(a, b) || a.name.localeCompare(b.name));
  }, [animals, col, down]);
  return (
    <div className="table glass" role="region" aria-label="Every animal and its count">
      <div className="table-scroll" tabIndex={0}>
        <table>
          <thead><tr>
            {(Object.keys(COLS) as Col[]).map((c) => (
              <th key={c} className={`c-${c}`} aria-sort={c === col ? (down ? "descending" : "ascending") : undefined}>
                <button onClick={() => { setDown(c === col ? !down : false); setCol(c); }}>{COLS[c][0]}<i aria-hidden="true">{c === col ? (down ? "↓" : "↑") : ""}</i></button>
              </th>
            ))}
          </tr></thead>
          <tbody>
            {rows.map((a) => (
              <tr key={a.slug}>
                <th scope="row"><Link href={`/animals/${a.slug}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={photo(a.slug, "-dot")} alt="" width={40} height={40} loading="lazy" />{a.name}</Link></th>
                <td><b>{a.figure}</b><small>{a.figureNote}</small></td>
                <td><StatusMark status={a.status} /></td>
                <td><TrendMark trend={a.trend} /></td>
                <td className="c-group">{a.group}</td>
                <td className="c-place">{a.place}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
