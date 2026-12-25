"use client";

import { useEffect } from "react";

const SURFACES = ".glass, .pcard";

/**
 * Adds a subtle iOS-style specular light that tracks the pointer across glass
 * panels and cards, rotating the edge highlight angle toward the cursor.
 */
export function LiquidGlass() {
  useEffect(() => {
    if (!matchMedia("(pointer: fine)").matches) return;

    let last: HTMLElement | null = null;
    let frame = 0;

    const light = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const target = e.target as Element | null;
        const el = target?.closest?.<HTMLElement>(SURFACES) ?? null;
        if (last && last !== el) last.classList.remove("is-lit");
        last = el;
        if (!el) return;
        const b = el.getBoundingClientRect();
        const x = e.clientX - b.left;
        const y = e.clientY - b.top;
        const ang = Math.atan2(y - b.height / 2, x - b.width / 2) * (180 / Math.PI) + 90;
        el.style.setProperty("--mx", `${x}px`);
        el.style.setProperty("--my", `${y}px`);
        el.style.setProperty("--ang", `${ang.toFixed(1)}deg`);
        el.classList.add("is-lit");
      });
    };

    const clear = () => {
      if (last) {
        last.classList.remove("is-lit");
        last = null;
      }
    };

    addEventListener("pointermove", light, { passive: true });
    addEventListener("pointerleave", clear, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("pointermove", light);
      removeEventListener("pointerleave", clear);
    };
  }, []);

  return null;
}
