"use client";

import { useEffect, useRef, useState } from "react";
import { isLite } from "@/lib/device";
import { photo } from "@/lib/site";
import type { AnimalCard } from "@/lib/types";
import { GlobeRenderer, spin, toPoint, turn } from "./globe-renderer";

const rad = Math.PI / 180;

/** A globe you can drag. Choosing an animal turns it to face where that animal lives. */
export function Globe({ animals, selected = null, onSelect, label }: {
  animals: AnimalCard[];
  selected?: string | null;
  onSelect?: (slug: string) => void;
  label: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const pins = useRef<HTMLDivElement>(null);
  const live = useRef({ animals, selected, changed: true, fresh: true });
  const [near, setNear] = useState(false);
  const [round, setRound] = useState(0);
  const [failed, setFailed] = useState(false);
  const [grabbed, setGrabbed] = useState(false);

  useEffect(() => {
    live.current = { animals, selected, changed: true, fresh: true };
  }, [animals, selected]);

  // Nothing is built until the globe is about to be seen.
  useEffect(() => {
    const seen = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      setNear(true);
      seen.disconnect();
    }, { rootMargin: "400px" });
    seen.observe(box.current!);
    return () => seen.disconnect();
  }, []);

  useEffect(() => {
    if (!near) return;
    const el = box.current!;
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    let gl: GlobeRenderer;
    try {
      gl = new GlobeRenderer(canvas.current!);
    } catch (e) {
      console.warn("The globe needs WebGL.", e);
      setFailed(true);
      return;
    }
    let raf = 0;
    let visible = true;
    let clock = 0;
    let yaw = -0.6;
    let pitch = 0.25;
    let speed = 0;
    let goal: [number, number] | null = null;
    let held: { id: number; x: number; y: number } | null = null;
    let rest = 0;
    let drawn = 0;
    let last = [9, 9];
    const depth = new WeakMap<HTMLElement, number>();

    const tick = (ms: number) => {
      raf = visible ? requestAnimationFrame(tick) : 0;
      const step = clock ? Math.min((ms - clock) / 1000, 0.05) : 0;
      clock = ms;
      const now = live.current;
      if (now.changed) {
        now.changed = false;
        now.fresh = true;
        gl.show(now.animals, now.selected);
        const a = now.animals.find((x) => x.slug === now.selected);
        if (a) {
          const [lat, lon] = a.range[0];
          const near = -lon * rad;
          goal = [near + Math.round((yaw - near) / (2 * Math.PI)) * 2 * Math.PI, Math.min(Math.max(lat * rad, -0.9), 0.9)];
          if (calm.matches) [yaw, pitch] = goal;
        }
      }
      if (!held) {
        if (goal) {
          const k = 1 - Math.exp(-step * 4);
          yaw += (goal[0] - yaw) * k;
          pitch += (goal[1] - pitch) * k;
        } else {
          yaw += speed * step;
          speed *= Math.exp(-step * 2.2);
          rest += step;
          if (!calm.matches && rest > 1.5 && !el.matches(":hover, :focus-within")) yaw += step * 0.09;
        }
      }
      // At rest only the soft pulse moves, so draw a few frames a second.
      const still = !held && !now.fresh && Math.abs(yaw - last[0]) + Math.abs(pitch - last[1]) < 0.0004;
      if (still && ms - drawn < 90) return;
      // The slow turn on its own looks the same at half the frames.
      const idle = !held && !goal && !now.fresh && Math.abs(speed) < 0.02;
      if (idle && ms - drawn < 30) return;
      now.fresh = false;
      drawn = ms;
      last = [yaw, pitch];
      const width = el.clientWidth;
      const height = el.clientHeight;
      if (!width || !height) return;
      const radius = Math.min(width, height) * 0.42;
      const dpr = Math.min(devicePixelRatio, isLite() ? 1 : 2, 2200 / Math.max(width, height));
      gl.draw({ width, height, dpr, x: width / 2, y: height / 2, radius, yaw, pitch, time: calm.matches ? 0 : ms / 1000 });

      const m = spin(yaw, pitch);
      const nodes = pins.current?.children;
      if (!nodes?.length) return;
      const at = now.animals.map((a) => {
        const p = turn(m, toPoint(a.range[0][0], a.range[0][1]));
        const per = 1 / (1 - p[2] * 0.18);
        return { x: width / 2 + p[0] * radius * per, y: height / 2 - p[1] * radius * per, z: p[2] };
      });
      // Nudge crowded faces apart so each one can be tapped.
      const gap = width < 520 ? 32 : 42;
      for (let round = 0; round < 6; round++)
        for (let i = 0; i < at.length; i++)
          for (let j = i + 1; j < at.length; j++) {
            if (at[i].z < 0.05 || at[j].z < 0.05) continue;
            const dx = at[j].x - at[i].x || 0.1;
            const dy = at[j].y - at[i].y || 0.1;
            const d = Math.hypot(dx, dy);
            if (d >= gap) continue;
            const push = (gap - d) / d / 2;
            at[i].x -= dx * push; at[i].y -= dy * push;
            at[j].x += dx * push; at[j].y += dy * push;
          }
      at.forEach((p, i) => {
        const node = nodes[i] as HTMLElement | undefined;
        if (!node) return;
        const show = Math.min(Math.max((p.z - 0.05) * 6, 0), 1);
        // Only touch what changed: restyling every pin on every frame is what makes phones stutter.
        const z = show < 0.05 ? -1 : Math.round(p.z * 12);
        const was = depth.get(node);
        if (z < 0 && was === -1) return;
        node.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) translate(-50%, -50%) scale(${(0.7 + 0.3 * show).toFixed(2)})`;
        if (show < 1 || was !== z) node.style.opacity = show.toFixed(2);
        if (was === z) return;
        depth.set(node, z);
        node.style.visibility = z < 0 ? "hidden" : "visible";
        node.style.zIndex = String(z + 1);
      });
    };

    const down = (e: PointerEvent) => {
      if (e.button) return;
      held = { id: e.pointerId, x: e.clientX, y: e.clientY };
      goal = null;
      speed = 0;
    };
    const move = (e: PointerEvent) => {
      if (!held || e.pointerId !== held.id) return;
      const k = 1 / (Math.min(el.clientWidth, el.clientHeight) * 0.42);
      const dx = (e.clientX - held.x) * k;
      yaw += dx;
      pitch = Math.min(Math.max(pitch + (e.clientY - held.y) * k, -1.2), 1.2);
      speed = dx * 30;
      held = { id: held.id, x: e.clientX, y: e.clientY };
      setGrabbed(true);
    };
    const up = () => {
      held = null;
      rest = 0;
      setGrabbed(false);
    };
    const key = (e: KeyboardEvent) => {
      const by = { ArrowLeft: [0.2, 0], ArrowRight: [-0.2, 0], ArrowUp: [0, 0.15], ArrowDown: [0, -0.15] }[e.key];
      if (!by || e.target !== el) return;
      e.preventDefault();
      goal = [(goal?.[0] ?? yaw) + by[0], Math.min(Math.max((goal?.[1] ?? pitch) + by[1], -1.2), 1.2)];
    };
    const seen = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      clock = 0;
      if (visible && !raf) raf = requestAnimationFrame(tick);
    });
    const cv = canvas.current!;
    // When the browser takes the graphics card away, wait for it and build the globe again.
    const lost = (e: Event) => e.preventDefault();
    const back = () => setRound((n) => n + 1);
    seen.observe(el);
    raf = requestAnimationFrame(tick);
    el.addEventListener("pointerdown", down);
    el.addEventListener("keydown", key);
    addEventListener("pointermove", move);
    addEventListener("pointerup", up);
    addEventListener("pointercancel", up);
    cv.addEventListener("webglcontextlost", lost);
    cv.addEventListener("webglcontextrestored", back);
    return () => {
      visible = false;
      cancelAnimationFrame(raf);
      seen.disconnect();
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("keydown", key);
      removeEventListener("pointermove", move);
      removeEventListener("pointerup", up);
      removeEventListener("pointercancel", up);
      cv.removeEventListener("webglcontextlost", lost);
      cv.removeEventListener("webglcontextrestored", back);
      gl.dispose();
    };
  }, [near, round]);

  if (failed) return <div className="globe globe-off"><p>The globe needs WebGL, which this browser has turned off.</p></div>;
  return (
    <div ref={box} className={`globe ${grabbed ? "is-held" : ""}`} tabIndex={0} role="group" aria-label={`${label} Drag, or use the arrow keys, to turn the globe.`}>
      <canvas ref={canvas} aria-hidden="true" />
      {onSelect && (
        <div ref={pins} className="pins">
          {animals.map((a) => (
            <button key={a.slug} onClick={() => onSelect(a.slug)} aria-label={a.name} aria-pressed={a.slug === selected} title={a.name} style={{ "--accent": a.accent } as React.CSSProperties}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photo(a.slug, "-dot")} alt="" width={56} height={56} draggable={false} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
