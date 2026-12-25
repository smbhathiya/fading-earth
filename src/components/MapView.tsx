"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { photo } from "@/lib/site";
import { REGIONS, type AnimalCard } from "@/lib/types";
import { StatusMark, TrendMark } from "./Bits";
import { Globe } from "./Globe";
import { Icon } from "./Icon";

export function MapView({ animals }: { animals: AnimalCard[] }) {
  const [region, setRegion] = useState<string>("");
  const [on, setOn] = useState<string | null>(null);
  const list = useRef<HTMLUListElement>(null);
  const shown = useMemo(() => animals.filter((a) => !region || a.regions.some((r) => r === region)), [animals, region]);
  const a = shown.find((x) => x.slug === on);
  const choose = (slug: string) => {
    setOn(slug);
    const li = list.current?.querySelector<HTMLElement>(`[data-slug="${slug}"]`);
    const ul = list.current;
    if (li && ul) ul.scrollTo({ left: li.offsetLeft - ul.clientWidth / 2 + li.offsetWidth / 2, top: li.offsetTop - ul.clientHeight / 2, behavior: "smooth" });
  };
  return (
    <section className="map" style={{ "--accent": a?.accent ?? "#9fc0ea" } as React.CSSProperties}>
      <div className="aura" aria-hidden="true" />
      <Globe animals={shown} selected={on} onSelect={choose} label="Globe showing where each animal lives." />
      <div className="map-side">
        <h1>Where they live</h1>
        <label className="pick glass"><span className="sr">Region</span>
          <select value={region} onChange={(e) => { setRegion(e.target.value); setOn(null); }}>
            <option value="">Everywhere ({animals.length})</option>
            {REGIONS.map((r) => [r, animals.filter((x) => x.regions.includes(r)).length] as const).filter(([, n]) => n).map(([r, n]) => <option key={r} value={r}>{r} ({n})</option>)}
          </select>
        </label>
        <div className="glass map-list-shell">
          <ul ref={list} className="map-list">
            {shown.map((x) => (
              <li key={x.slug} data-slug={x.slug}>
                <button aria-pressed={x.slug === on} onClick={() => choose(x.slug)}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={photo(x.slug, "-dot")} alt="" width={44} height={44} loading="lazy" />
                  <span>{x.short}<small>{x.place}</small></span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="map-card-slot" aria-live="polite">
        {a && (
          <article key={a.slug} className="glass map-card">
            <button className="round" aria-label="Close" onClick={() => setOn(null)}><Icon name="close" /></button>
            <h2>{a.name}</h2>
            <p className="big">{a.figure}</p>
            <p className="soft">{a.figureNote}</p>
            <p className="marks"><StatusMark status={a.status} /><TrendMark trend={a.trend} /></p>
            <Link className="solid" href={`/animals/${a.slug}`}>See its story</Link>
          </article>
        )}
      </div>
      <p className="map-note">Areas are approximate and drawn larger than life where the real range is tiny.</p>
    </section>
  );
}
