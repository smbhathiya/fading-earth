"use client";

import { useEffect, useRef, useState } from "react";
import { animals } from "@/data/animals";

const counted = animals.filter((a) => a.dots);

/** One dot per animal, so the size of each population can be seen rather than read. */
export function Dots() {
  const [pick, setPick] = useState(0);
  const canvas = useRef<HTMLCanvasElement>(null);
  const a = counted[pick];

  useEffect(() => {
    const cv = canvas.current!;
    const ctx = cv.getContext("2d")!;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const n = a.dots!;
    let raf = 0;
    let start = 0;

    const draw = (time: number) => {
      start ||= time;
      const dpr = Math.min(devicePixelRatio, 2);
      const w = cv.clientWidth;
      const h = cv.clientHeight;
      if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
        cv.width = Math.round(w * dpr);
        cv.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      // Largest square grid that fits every dot.
      let cell = Math.sqrt((w * h) / n);
      while (Math.floor(w / cell) * Math.floor(h / cell) < n) cell *= 0.99;
      const cols = Math.floor(w / cell);
      const pad = (w - cols * cell) / 2;
      const r = Math.min(cell * 0.34, 9);
      const t = calm ? 9 : (time - start) / 1000;
      ctx.fillStyle = a.accent;
      for (let i = 0; i < n; i++) {
        const k = Math.min(Math.max((t - (i / n) * 0.9) / 0.35, 0), 1);
        if (!k) break;
        ctx.globalAlpha = k;
        ctx.beginPath();
        ctx.arc(pad + ((i % cols) + 0.5) * cell, (Math.floor(i / cols) + 0.5) * cell, r * k, 0, 7);
        ctx.fill();
      }
      raf = t < 1.4 ? requestAnimationFrame(draw) : 0;
    };

    const seen = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !start && !raf) raf = requestAnimationFrame(draw);
    }, { threshold: 0.2 });
    seen.observe(cv);
    const size = new ResizeObserver(() => {
      if (start && !raf) raf = requestAnimationFrame(draw);
    });
    size.observe(cv);
    return () => {
      cancelAnimationFrame(raf);
      seen.disconnect();
      size.disconnect();
    };
  }, [a]);

  return (
    <section className="dots wrap" id="numbers">
      <div className="dots-text">
        <h2>Every dot is one living animal</h2>
        <p>Not in one park or one country, but in the whole wild world. Counts for the wolf and rhino are adults only.</p>
        <div className="dots-pick" role="group" aria-label="Choose an animal">
          {counted.map((c, i) => (
            <button key={c.slug} aria-pressed={i === pick} onClick={() => setPick(i)}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/animals/${c.slug}-dot.webp`} alt="" width={40} height={40} loading="lazy" />
              <span>{c.name}</span>
              <b>{c.figure}</b>
            </button>
          ))}
        </div>
      </div>
      <figure>
        <canvas ref={canvas} role="img" aria-label={`${a.dots!.toLocaleString("en")} dots, one for each ${a.name}`} />
        <figcaption>
          {a.name}: {a.figure} {a.figureNote}.
        </figcaption>
      </figure>
    </section>
  );
}
