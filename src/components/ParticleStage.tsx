"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { photo } from "@/lib/site";
import type { AnimalCard } from "@/lib/types";
import { ParticleRenderer, type Figure, type Placement } from "./particle-renderer";

type Subject = Pick<AnimalCard, "slug" | "box" | "aspect" | "accent">;

const figure = (s: Subject): Figure => ({ src: photo(s.slug), srcSmall: photo(s.slug, "-sm"), mask: photo(s.slug, "-mask") });
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number];
const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2);
const clamp = (v: number) => Math.min(Math.max(v, 0), 1);

/** How far to fade each edge the photo cuts through: left, right, top, bottom. */
const fades = ([x0, y0, x1, y1]: Subject["box"]): [number, number, number, number] =>
  [x0 < 0.02 ? 0.16 : 0, x1 > 0.98 ? 0.16 : 0, y0 < 0.01 ? 0.03 : 0, y1 > 0.96 ? 0.22 : 0];

/** Sizes the photo so the animal itself, not the frame around it, fills the space. */
function place(s: Subject, W: number, H: number): Placement {
  const [x0, y0, x1, y1] = s.box;
  const tall = W / H < 0.8;
  const top = H * (tall ? 0.245 : 0.13);
  const floor = tall ? H * 0.66 : H * 0.9;
  const cropped = y1 > 0.96;
  const end = cropped ? (tall ? H * 0.74 : H * 1.02) : floor;
  const wide = W * (tall ? 1.12 : 0.6);
  const byHeight = ((end - top) / (y1 - y0)) * s.aspect;
  const width = Math.min(byHeight, wide / (x1 - x0));
  const height = width / s.aspect;
  // A cropped animal stands on the bottom edge. A whole one floats in the middle.
  const mid = cropped ? end - height * (y1 - (y0 + y1) / 2) : top + (end - top) / 2;
  return { width, x: W / 2 + width * (0.5 - (x0 + x1) / 2), y: mid + height * (0.5 - (y0 + y1) / 2) };
}

/**
 * Shows one animal floating in space. Changing `index` scatters it into points
 * that become the next one. With `scatter`, scrolling away scatters it too.
 */
export function ParticleStage({ subjects, index = 0, alt, scatter = false, className = "", children }: {
  subjects: Subject[];
  index?: number;
  alt: string;
  scatter?: boolean;
  className?: string;
  children?: ReactNode;
}) {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const wanted = useRef(index);
  const [view, setView] = useState<"wait" | "live" | "flat">("wait");

  useEffect(() => {
    wanted.current = index;
  }, [index]);

  useEffect(() => {
    const el = root.current!;
    const cv = canvas.current!;
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    let gl: ParticleRenderer | null = null;
    try {
      gl = new ParticleRenderer(cv);
    } catch (e) {
      console.warn("Showing plain photos instead of the particle view.", e);
      setView("flat");
      return;
    }

    let raf = 0;
    let visible = true;
    let clock = 0;
    let shown = -1; // forming, or already whole
    let leaving = -1;
    let inT = 0;
    let outT = 1;
    let quality = 1; // drops on devices that cannot keep up
    let pace = 16;
    let frames = 0;
    const goal: [number, number] = [0, 0];
    const ptr: [number, number] = [0, 0];

    const tick = (ms: number) => {
      raf = visible ? requestAnimationFrame(tick) : 0;
      if (!gl) return;
      const passed = clock ? ms - clock : 0;
      // Follows real time, so the animal forms just as fast on a slow device.
      const step = Math.min(passed / 1000, 0.25);
      if (shown >= 0 && passed) {
        pace += (Math.min(passed, 200) - pace) * 0.1;
        if (++frames > 12 && pace > 30 && quality > 0.5) {
          quality *= 0.75;
          frames = 0;
        }
      }
      clock = ms;
      const W = cv.clientWidth;
      const H = cv.clientHeight;
      if (!W || !H) return;
      // Sharp on every screen, without asking a 4K display for more than 4K.
      const dpr = Math.min(devicePixelRatio, W < 800 ? 2 : 1.75, 3840 / W) * quality;

      const next = wanted.current;
      if (next !== shown) {
        const f = figure(subjects[next]);
        if (gl.has(f)) {
          leaving = shown;
          outT = leaving < 0 ? 1 : 1 - inT > 0.5 ? 1 : 0;
          shown = next;
          inT = calm.matches ? 1 : 0;
          if (calm.matches) outT = 1;
          setView("live");
          const after = subjects[(next + 1) % subjects.length];
          void gl.load(figure(after), W * dpr).catch(() => {});
        } else {
          gl.load(f, W * dpr).catch(() => {
            gl = null;
            setView("flat");
          });
        }
      }
      if (shown < 0) return;

      inT = Math.min(inT + step / 1.5, 1);
      outT = Math.min(outT + step / 1.1, 1);
      const k = 1 - Math.exp(-step * 4);
      ptr[0] += (goal[0] - ptr[0]) * k;
      ptr[1] += (goal[1] - ptr[1]) * k;

      const box = el.getBoundingClientRect();
      const away = scatter && !calm.matches ? clamp((-box.top / Math.max(box.height - innerHeight, innerHeight * 0.45)) * 0.95 - 0.04) : 0;
      const drift = calm.matches ? 0 : 1;
      const frame = { time: ms / 1000, dpr, pointer: calm.matches ? ([0, 0] as [number, number]) : ptr, drift };

      gl.resize(W, H, dpr);
      gl.clear();
      if (leaving >= 0 && outT < 1) {
        const s = subjects[leaving];
        gl.draw(figure(s), place(s, W, H), { ...frame, burst: Math.max(ease(outT), away), tint: rgb(s.accent), fade: fades(s.box) });
      }
      const s = subjects[shown];
      gl.draw(figure(s), place(s, W, H), { ...frame, burst: Math.max(1 - ease(inT), away), tint: rgb(s.accent), fade: fades(s.box) });
    };

    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      goal[0] = (e.clientX / innerWidth) * 2 - 1;
      goal[1] = (e.clientY / innerHeight) * 2 - 1;
    };
    const lost = (e: Event) => {
      e.preventDefault();
      gl = null;
      setView("flat");
    };
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      clock = 0;
      if (visible && !raf) raf = requestAnimationFrame(tick);
    });
    seen.observe(el);
    raf = requestAnimationFrame(tick);
    addEventListener("pointermove", move, { passive: true });
    cv.addEventListener("webglcontextlost", lost);
    return () => {
      visible = false;
      cancelAnimationFrame(raf);
      seen.disconnect();
      removeEventListener("pointermove", move);
      cv.removeEventListener("webglcontextlost", lost);
      gl?.dispose();
    };
  }, [subjects, scatter]);

  const s = subjects[index];
  return (
    <section ref={root} className={`stage is-${view} ${scatter ? "stage-long" : ""} ${className}`} style={{ "--accent": s.accent } as React.CSSProperties}>
      <div className="stage-pin">
        <div className="aura" aria-hidden="true" />
        {/* Stands in until the canvas is ready, and stays if WebGL is unavailable. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="stage-still" src={photo(s.slug, "-cut")} alt={alt} fetchPriority="high" />
        <canvas ref={canvas} className="stage-canvas" aria-hidden="true" />
        {children}
      </div>
    </section>
  );
}
