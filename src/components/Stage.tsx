"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { GlassRenderer, type Slide } from "./glass-renderer";

const smooth = (a: number, b: number, v: number) => {
  const t = Math.min(Math.max((v - a) / (b - a), 0), 1);
  return t * t * (3 - 2 * t);
};

/**
 * A run of full-screen photos. The section is one screen tall per slide and its
 * contents stay pinned while you scroll, so glass panels never drift off the
 * photo they are refracting.
 *
 * Children marked `data-slide="n"` fade in and out with slide n.
 */
export function Stage({
  slides,
  alts,
  children,
  onSlide,
  className = "",
}: {
  slides: Slide[];
  alts: string[];
  children: ReactNode;
  onSlide?: (index: number) => void;
  className?: string;
}) {
  const section = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const report = useRef(onSlide);
  const [active, setActive] = useState(0);
  // "wait" shows a soft-focus photo, "live" the 3D view, "flat" a plain photo when WebGL is unavailable.
  const [view, setView] = useState<"wait" | "live" | "flat">("wait");

  useEffect(() => {
    report.current = onSlide;
  }, [onSlide]);

  useEffect(() => {
    const root = section.current!;
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    const layers = [...root.querySelectorAll<HTMLElement>("[data-slide]")];
    const panels = [...root.querySelectorAll<HTMLElement>("[data-glass]")];
    const owner = new Map(panels.map((p) => [p, p.closest<HTMLElement>("[data-slide]")]));
    const last = slides.length - 1;

    let raf = 0;
    let visible = true;
    let dirty = true;
    let shown = -1;
    let clock = 0;
    let pos = -1;
    let drawn = false;
    const goal: [number, number] = [0, 0];
    const ptr: [number, number] = [0, 0];
    let renderer: GlassRenderer | null = null;

    try {
      renderer = new GlassRenderer(canvas.current!, slides, () => (dirty = true));
    } catch (e) {
      console.warn("Showing plain photos instead of the 3D view.", e);
      setView("flat");
    }

    const tick = (time: number) => {
      raf = visible ? requestAnimationFrame(tick) : 0;
      const target = Math.min(Math.max(-root.getBoundingClientRect().top / innerHeight, 0), last);
      const before = pos;
      // Ease by elapsed time so it feels the same at any refresh rate.
      const step = clock ? (time - clock) / 1000 : 0;
      clock = time;
      if (pos < 0) pos = target;
      else if (still.matches) pos = Math.round(target);
      else pos += (target - pos) * (1 - Math.exp(-step * 9));
      if (Math.abs(target - pos) < 0.0005) pos = still.matches ? Math.round(target) : target;

      if (!still.matches) {
        const x = goal[0] + Math.sin(time / 3100) * 0.22;
        const y = goal[1] + Math.cos(time / 3900) * 0.16;
        ptr[0] += (x - ptr[0]) * (1 - Math.exp(-step * 3));
        ptr[1] += (y - ptr[1]) * (1 - Math.exp(-step * 3));
        dirty = true;
      }

      if (pos !== before) {
        dirty = true;
        for (const el of layers) {
          const gap = pos - Number(el.dataset.slide);
          const op = 1 - smooth(0.2, 0.42, Math.abs(gap));
          el.style.opacity = String(op);
          el.style.visibility = op < 0.01 ? "hidden" : "visible";
          el.style.transform = still.matches ? "" : `translate3d(0,${(-gap * 90).toFixed(1)}px,0)`;
        }
        for (const p of panels) p.dataset.glass = owner.get(p)?.style.opacity || "1";
        const now = Math.round(pos);
        if (now !== shown) {
          shown = now;
          setActive(now);
          report.current?.(now);
        }
      }

      if (dirty && renderer) {
        const f = pos - Math.floor(pos);
        if (renderer.draw(pos, smooth(0.28, 0.72, f), ptr, panels)) {
          dirty = false;
          if (!drawn) {
            drawn = true;
            setView("live");
          }
        }
      }
    };

    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      goal[0] = (e.clientX / innerWidth) * 2 - 1;
      goal[1] = (e.clientY / innerHeight) * 2 - 1;
    };
    const lost = (e: Event) => {
      e.preventDefault();
      renderer = null;
      setView("flat");
    };
    const resize = () => (dirty = true);
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !raf) raf = requestAnimationFrame(tick);
    });

    seen.observe(root);
    raf = requestAnimationFrame(tick);
    addEventListener("pointermove", move, { passive: true });
    addEventListener("resize", resize);
    const cv = canvas.current!;
    cv.addEventListener("webglcontextlost", lost);
    return () => {
      visible = false;
      cancelAnimationFrame(raf);
      seen.disconnect();
      removeEventListener("pointermove", move);
      removeEventListener("resize", resize);
      cv.removeEventListener("webglcontextlost", lost);
      renderer?.dispose();
    };
  }, [slides]);

  return (
    <section ref={section} className={`stage is-${view} ${className}`} style={{ height: `${slides.length * 100}vh` }}>
      <div className="stage-pin">
        {/* Shown until the canvas is ready, and kept if WebGL is unavailable. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          className="stage-photo"
          src={slides[active].src}
          srcSet={`${slides[active].srcSmall} 1400w, ${slides[active].src} 2560w`}
          sizes="100vw"
          alt={alts[active]}
          fetchPriority="high"
          style={{ objectPosition: `${slides[active].focal[0] * 100}% ${slides[active].focal[1] * 100}%` }}
        />
        <canvas ref={canvas} className="stage-canvas" aria-hidden="true" />
        {children}
      </div>
    </section>
  );
}
