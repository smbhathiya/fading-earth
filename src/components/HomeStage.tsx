"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { animals } from "@/data/animals";
import { slideFor } from "@/data/slides";
import { Stage } from "./Stage";

const tiger = animals.find((a) => a.slug === "sumatran-tiger")!;

export function HomeStage() {
  const [current, setCurrent] = useState(0);
  const slides = useMemo(
    () => [
      { ...slideFor(tiger), anchor: [0.7, 0.44] as [number, number], zoom: 1.2, bleed: 0.09, shade: -1 },
      ...animals.map((a) => (a === tiger ? slideFor(a, "second") : slideFor(a))),
    ],
    [],
  );
  const alts = useMemo(() => [tiger.alt, ...animals.map((a) => (a === tiger ? a.alt2 : a.alt))], []);

  const go = (i: number) => {
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Long jumps go straight there: scrolling past every photo would be a blur.
    scrollTo({ top: i * innerHeight, behavior: calm || Math.abs(i - current) > 2 ? "instant" : "smooth" });
  };

  return (
    <Stage slides={slides} alts={alts} onSlide={setCurrent} className="home-stage">
      <div className="slide slide-intro" data-slide="0">
        <h1>
          Still here.
          <br />
          For now.
        </h1>
        <p>Ten animals close to disappearing, how many are left, and what is keeping them alive.</p>
        <button className="glass button" data-glass="1" data-radius="30" onClick={() => go(1)}>
          Meet the ten
        </button>
      </div>

      {animals.map((a, i) => (
        <article key={a.slug} className={`slide slide-animal on-${a.side}`} data-slide={i + 1} style={{ visibility: "hidden" }}>
          <h2>{a.name}</h2>
          <div className="glass card" data-glass="0" data-radius="28">
            <p className="figure">{a.figure}</p>
            <p className="note">{a.figureNote}</p>
            <p className="line">{a.line}</p>
            <p className="status">
              <i className={a.status === "Endangered" ? "en" : "cr"} />
              {a.status}
            </p>
            <Link href={`/animals/${a.slug}`} className="solid">
              Read its story<span className="sr"> ({a.name})</span>
            </Link>
          </div>
        </article>
      ))}

      <nav className="glass dock" data-glass="1" data-radius="30" aria-label="Choose an animal">
        {animals.map((a, i) => (
          <button key={a.slug} onClick={() => go(i + 1)} aria-label={a.name} aria-current={current === i + 1 || undefined} title={a.name}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/animals/${a.slug}-dot.webp`} alt="" width={44} height={44} />
          </button>
        ))}
      </nav>
    </Stage>
  );
}
