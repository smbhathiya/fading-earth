"use client";
import { useState } from "react";
import Link from "next/link";
import type { AnimalCard } from "@/lib/types";
import { Globe } from "./Globe";

export function HomeGlobe({ animals }: { animals: AnimalCard[] }) {
  const [on, setOn] = useState<string | null>(null);
  const a = animals.find((x) => x.slug === on);
  return (
    <section className="earth">
      <Globe animals={animals} selected={on} onSelect={setOn} label="Globe showing where each animal lives." />
      <div className="glass earth-text">
        <h2>Find them on Earth</h2>
        <p className="lead">Turn the globe and tap a face. The coloured points show roughly where that animal still lives.</p>
        <p className="earth-now" aria-live="polite">{a ? <><Link href={`/animals/${a.slug}`}>{a.name}</Link><span>{a.place}</span></> : <span className="earth-hint">Tap a pin on the globe to inspect its range.</span>}</p>
        <Link className="solid" href="/map">Open the full map</Link>
      </div>
    </section>
  );
}
