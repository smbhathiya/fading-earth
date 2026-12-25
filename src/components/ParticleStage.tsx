"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { goLite, isLite } from "@/lib/device";
import { photo } from "@/lib/site";
import type { AnimalCard } from "@/lib/types";
import { ParticleRenderer, type Figure, type Placement } from "./particle-renderer";

type Subject = Pick<AnimalCard, "slug" | "aspect" | "sea" | "accent">;

const figure = (s: Subject): Figure => ({ large: photo(s.slug, "-cut"), small: photo(s.slug, "-cut-sm") });
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number];
const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2);
const clamp = (v: number) => Math.min(Math.max(v, 0), 1);

/** On tall screens: the free space between the title and the first panel, in pixels. */
type Room = { top: number; end: number };

/** Sizes the animal to the space between the title and the panels. */
function place(s: Subject, W: number, H: number, room: Room): Placement {
  const tall = W / H < 0.8;
  const top = tall ? room.top : H * 0.19;
  const end = tall ? room.end : H * 0.86;
  // On short screens the side panels reach higher, so stay between them.
  const wide = W * (tall ? 0.95 : H < 560 ? 0.44 : 0.62);
  // The last limit keeps every animal to about the same area, so none of them towers over the rest.
  const width = Math.min((end - top) * s.aspect, wide, Math.sqrt((tall ? 0.24 : 0.25) * W * H * s.aspect));
  const height = width / s.aspect;
  // Animals with feet all stand on the same line. Swimmers float in the middle.
  return { width, x: W / 2, y: s.sea ? (top + end) / 2 : end - height / 2 };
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
  const free = useRef<Room>({ top: 0, end: 0 });
  const [view, setView] = useState<"wait" | "live" | "flat">("wait");

  // Panels differ in height from phone to phone and from animal to animal, so measure the space they leave.
  useLayoutEffect(() => {
    const el = root.current!;
    const title = el.querySelector("h1");
    const panels = el.querySelector<HTMLElement>(".hero-ui");
    if (!title || !panels) return;
    const measure = () => {
      const H = el.querySelector("canvas")!.clientHeight;
      const end = panels.offsetTop - 18;
      const top = Math.min(title.offsetTop + title.offsetHeight + 14, end - H * 0.18);
      free.current = { top, end };
      el.style.setProperty("--room-top", `${top}px`);
      el.style.setProperty("--room", `${end - top}px`);
    };
    const watch = new ResizeObserver(measure);
    [el, title, panels].forEach((x) => watch.observe(x));
    measure();
    return () => watch.disconnect();
  }, []);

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

    const room: Room = { ...free.current };
    let raf = 0;
    let visible = true;
    let clock = 0;
    let shown = -1; // forming, or already whole
    let leaving = -1;
    let inT = 0;
    let outT = 1;
    let lite = isLite();
    let quality = lite ? 0.75 : 1; // drops on devices that cannot keep up
    let times: number[] = [];
    let spent = 0;
    let skipped = 0;
    const goal: [number, number] = [0, 0];
    const ptr: [number, number] = [0, 0];

    const tick = (ms: number) => {
      raf = visible ? requestAnimationFrame(tick) : 0;
      if (!gl) return;
      const passed = clock ? ms - clock : 0;
      // Follows real time, so the animal forms just as fast on a slow device.
      const step = Math.min(passed / 1000, 0.25);
      if (shown >= 0 && passed) {
        times.push(passed);
        spent += passed;
        if (times.length >= 24 || (spent > 1000 && times.length > 5)) {
          // Judge by the typical frame, so one hiccup does not count against a fast device.
          // Some phones hold every page to 30 frames a second to save power. That is not being slow either.
          const typical = times.sort((a, b) => a - b)[times.length >> 1];
          if (typical > 36) {
            if (quality > 0.6) quality *= 0.75;
            else if (!lite) {
              lite = true;
              goLite();
            }
          }
          times = [];
          spent = 0;
        }
      }
      clock = ms;
      const W = cv.clientWidth;
      const H = cv.clientHeight;
      if (!W || !H) return;
      const box = el.getBoundingClientRect();
      if (box.bottom < 0) return;
      // Sharp on every screen, without drawing more detail than the photos have.
      const dpr = Math.min(devicePixelRatio, W < 800 ? 2 : 1.75, 2560 / W) * quality;
      const sharpFor = (x: Subject) => !lite && place(x, W, H, room).width * dpr > 1000;

      let ready = false;
      try {
        ready = gl.isReady();
      } catch (e) {
        console.warn(e);
        gl = null;
        return setView("flat");
      }
      const next = wanted.current;
      if (next !== shown) {
        const f = figure(subjects[next]);
        if (ready && gl.has(f)) {
          leaving = shown;
          outT = leaving < 0 ? 1 : 1 - inT > 0.5 ? 1 : 0;
          shown = next;
          inT = calm.matches ? 1 : 0;
          if (calm.matches) outT = 1;
          setView("live");
          const after = subjects[(next + 1) % subjects.length];
          void gl.load(figure(after), sharpFor(after)).catch(() => {});
        } else {
          gl.load(f, sharpFor(subjects[next])).catch(() => {
            gl = null;
            setView("flat");
          });
        }
      }
      if (shown < 0) return void Object.assign(room, free.current);

      inT = Math.min(inT + step / 1.5, 1);
      outT = Math.min(outT + step / 1.1, 1);
      const k = 1 - Math.exp(-step * 4);
      room.top += (free.current.top - room.top) * k;
      room.end += (free.current.end - room.end) * k;
      ptr[0] += (goal[0] - ptr[0]) * k;
      ptr[1] += (goal[1] - ptr[1]) * k;

      const away = scatter && !calm.matches ? clamp((-box.top / Math.max(box.height - innerHeight, innerHeight * 0.45)) * 0.95 - 0.04) : 0;
      const drift = calm.matches ? 0 : 1;
      // Once the animal is whole and nothing is moving it, half the frames are plenty.
      const settled = inT === 1 && outT === 1 && away === 0 && Math.abs(goal[0] - ptr[0]) + Math.abs(goal[1] - ptr[1]) < 0.01;
      if (settled && passed < 24 && (skipped = 1 - skipped)) return;
      const frame = { time: ms / 1000, dpr, pointer: calm.matches ? ([0, 0] as [number, number]) : ptr, drift, points: lite ? 0.55 : 1 };

      gl.resize(W, H, dpr);
      gl.clear();
      if (leaving >= 0 && outT < 1) {
        const s = subjects[leaving];
        gl.draw(figure(s), place(s, W, H, room), { ...frame, burst: Math.max(ease(outT), away), tint: rgb(s.accent), floats: Boolean(s.sea) });
      }
      const s = subjects[shown];
      gl.draw(figure(s), place(s, W, H, room), { ...frame, burst: Math.max(1 - ease(inT), away), tint: rgb(s.accent), floats: Boolean(s.sea) });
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
    // Phones take the graphics card away from pages in the background. Pick up again when it returns.
    const back = () => {
      try {
        gl = new ParticleRenderer(cv);
        shown = leaving = -1;
        clock = 0;
      } catch {
        // The plain photo stays.
      }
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
    cv.addEventListener("webglcontextrestored", back);
    return () => {
      visible = false;
      cancelAnimationFrame(raf);
      seen.disconnect();
      removeEventListener("pointermove", move);
      cv.removeEventListener("webglcontextlost", lost);
      cv.removeEventListener("webglcontextrestored", back);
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
        <img className="stage-still" src={photo(s.slug, "-cut-sm")} alt={alt} fetchPriority="high" />
        <canvas ref={canvas} className="stage-canvas" aria-hidden="true" />
        {children}
      </div>
    </section>
  );
}
