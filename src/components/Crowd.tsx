"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { deep } from "@/lib/site";
import type { AnimalCard } from "@/lib/types";
import { Icon } from "./Icon";
import { Select } from "./Select";

const MOST = 5000;

/** One point per living animal, always at the same spacing, so small populations look small. */
export function Crowd({ animals }: { animals: AnimalCard[] }) {
  const list = useMemo(() => animals.filter((a) => a.count && a.count <= MOST), [animals]);
  const [i, setI] = useState(() => Math.max(list.findIndex((a) => a.slug === "sumatran-tiger"), 0));
  const a = list[i];
  const canvas = useRef<HTMLCanvasElement>(null);
  const now = useRef({ n: 0, colour: a.accent, target: a.count! });

  useEffect(() => {
    const cv = canvas.current!;
    const ctx = cv.getContext("2d")!;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    now.current.target = a.count!;
    now.current.colour = a.accent;
    let raf = 0;
    let visible = false;
    const draw = () => {
      const s = now.current;
      s.n = calm ? s.target : s.n + (s.target - s.n) * 0.09;
      if (Math.abs(s.target - s.n) < 0.6) s.n = s.target;
      const dpr = Math.min(devicePixelRatio, 2);
      const size = cv.clientWidth;
      const px = Math.round(size * dpr);
      if (cv.width !== px) cv.width = cv.height = px;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size, size);
      const step = (size * 0.485) / Math.sqrt(MOST);
      ctx.fillStyle = "#0e1f1c12";
      ctx.beginPath();
      ctx.arc(size / 2, size / 2, size * 0.492, 0, 7);
      ctx.fill();
      ctx.fillStyle = deep(s.colour);
      const r = step * 0.62;
      ctx.beginPath();
      for (let k = 0; k < s.n; k++) {
        const d = step * Math.sqrt(k + 0.5);
        const t = k * 2.3999632;
        const x = size / 2 + d * Math.cos(t);
        const y = size / 2 + d * Math.sin(t);
        ctx.moveTo(x + r, y);
        ctx.arc(x, y, r, 0, 7);
      }
      ctx.fill();
      raf = visible && s.n !== s.target ? requestAnimationFrame(draw) : 0;
    };
    const kick = () => {
      if (!raf && visible) raf = requestAnimationFrame(draw);
    };
    const seen = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      kick();
    });
    const size = new ResizeObserver(kick);
    seen.observe(cv);
    size.observe(cv);
    return () => {
      visible = false;
      cancelAnimationFrame(raf);
      seen.disconnect();
      size.disconnect();
    };
  }, [a]);

  const step = (by: number) => setI((i + by + list.length) % list.length);
  return (
    <section className="wrap crowd" style={{ "--accent": a.accent } as React.CSSProperties}>
      <div className="glass">
        <h2>Every point is one living animal</h2>
        <p className="lead">The pale circle has room for {MOST.toLocaleString("en")}. The coloured points are every {a.name} there is.</p>
        <div className="crowd-pick">
          <button className="glass round" aria-label="Previous animal" onClick={() => step(-1)}><Icon name="left" /></button>
          <Select label="Animal" value={a.slug} onChange={(v) => setI(list.findIndex((x) => x.slug === v))} options={list.map((x) => ({ value: x.slug, text: x.name }))} />
          <button className="glass round" aria-label="Next animal" onClick={() => step(1)}><Icon name="right" /></button>
        </div>
        <p className="big" aria-live="polite">{a.figure}</p>
        <p className="soft">{a.figureNote}. Where the estimate is a range, the points show the middle of it.</p>
      </div>
      <canvas ref={canvas} role="img" aria-label={`${a.count!.toLocaleString("en")} points, one for each ${a.name}, inside a circle with room for ${MOST.toLocaleString("en")}`} />
    </section>
  );
}
