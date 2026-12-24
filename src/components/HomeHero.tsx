"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { photo } from "@/lib/site";
import type { AnimalCard } from "@/lib/types";
import { StatusMark } from "./Bits";
import { Icon } from "./Icon";
import { ParticleStage } from "./ParticleStage";

export function HomeHero({ animals, alts, total }: { animals: AnimalCard[]; alts: string[]; total: number }) {
  const [i, setI] = useState(0);
  const rail = useRef<HTMLDivElement>(null);
  const a = animals[i];
  const go = (n: number) => {
    const next = (n + animals.length) % animals.length;
    setI(next);
    const r = rail.current!;
    const b = r.children[next] as HTMLElement;
    r.scrollTo({ left: b.offsetLeft - r.clientWidth / 2 + b.offsetWidth / 2, behavior: "smooth" });
  };
  return (
    <ParticleStage subjects={animals} index={i} alt={alts[i]} scatter className="hero">
      <h1><span>Still</span> <span>here</span></h1>
      <div className="hero-ui">
        <div className="glass hero-card" aria-live="polite">
          <h2>{a.name}</h2>
          <p className="big">{a.figure}</p>
          <p className="soft">{a.figureNote}</p>
          <p><StatusMark status={a.status} /></p>
          <Link className="solid" href={`/animals/${a.slug}`}>See its story</Link>
        </div>
        <div className="hero-pick">
          <button className="glass round" onClick={() => go(i - 1)} aria-label="Previous animal"><Icon name="left" /></button>
          <div ref={rail} className="glass rail" role="group" aria-label="Choose an animal">
            {animals.map((x, n) => (
              <button key={x.slug} onClick={() => go(n)} aria-label={x.name} aria-pressed={n === i} title={x.name}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photo(x.slug, "-dot")} alt="" width={48} height={48} />
              </button>
            ))}
          </div>
          <button className="glass round" onClick={() => go(i + 1)} aria-label="Next animal"><Icon name="right" /></button>
        </div>
        <div className="hero-say">
          <p>{total} animals close to disappearing. How many are left, and what is keeping them alive.</p>
          <Link className="glass pill" href="/animals">Browse all {total}</Link>
        </div>
      </div>
    </ParticleStage>
  );
}
