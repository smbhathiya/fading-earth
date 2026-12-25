"use client";

import { useEffect, useRef } from "react";
import { isLite } from "@/lib/device";

/** Panels that sit over something worth bending. The rest use plain frosted glass. */
const LENSES = ".top .glass, .hero-ui .glass, .map-side .glass, .map-card, .scene .glass, .threats .glass, .bar.glass, .finder .glass, .sheet .glass, .verdict.glass, .versus .glass, .stat-main, .shelf-controls .glass, .back-to-top";
const SVG = "http://www.w3.org/2000/svg";

/**
 * Paints how far each part of a rounded panel bends the light. Red moves it
 * sideways, green up and down, and mid-grey leaves it alone. Only the rim bends,
 * steeply at the very edge, the way a thick piece of polished glass does.
 */
function lensMap(w: number, h: number, r: number, rim: number) {
  const k = Math.min(1, 220 / Math.max(w, h)); // the map is smooth, so it can be small
  const cw = Math.max(8, Math.round(w * k));
  const ch = Math.max(8, Math.round(h * k));
  const canvas = document.createElement("canvas");
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext("2d")!;
  const img = ctx.createImageData(cw, ch);
  for (let y = 0; y < ch; y++)
    for (let x = 0; x < cw; x++) {
      const px = ((x + 0.5) / cw) * w - w / 2;
      const py = ((y + 0.5) / ch) * h - h / 2;
      const qx = Math.abs(px) - (w / 2 - r);
      const qy = Math.abs(py) - (h / 2 - r);
      const ox = Math.max(qx, 0);
      const oy = Math.max(qy, 0);
      const out = Math.hypot(ox, oy);
      const depth = r - out - Math.min(Math.max(qx, qy), 0); // distance in from the edge
      let nx = 0;
      let ny = 0;
      if (out > 0) [nx, ny] = [(ox / out) * Math.sign(px), (oy / out) * Math.sign(py)];
      else if (qx > qy) nx = Math.sign(px);
      else ny = Math.sign(py);
      const t = Math.min(Math.max(1 - depth / rim, 0), 1);
      const bend = 1 - Math.sqrt(1 - t * t);
      const i = (y * cw + x) * 4;
      img.data[i] = 128 - nx * bend * 127;
      img.data[i + 1] = 128 - ny * bend * 127;
      img.data[i + 2] = 128;
      img.data[i + 3] = 255;
    }
  ctx.putImageData(img, 0, 0);
  return canvas.toDataURL();
}

/** Turns glass panels into real lenses where the browser can, and lights them from the pointer. */
export function LiquidGlass() {
  const defs = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const svg = defs.current!;
    const made = new Map<string, SVGFilterElement>();
    const watched = new Map<Element, string>();

    // Bending the backdrop works in Chrome, Edge and other Chromium browsers only.
    const able = "chrome" in window && CSS.supports("backdrop-filter", "url(#x)") && matchMedia("(pointer: fine)").matches && !matchMedia("(prefers-reduced-transparency: reduce)").matches;

    const drop = (el: Element) => {
      watched.delete(el);
      size.unobserve(el);
    };
    const prune = () => {
      const used = new Set(watched.values());
      for (const [key, f] of made)
        if (!used.has(key)) {
          f.remove();
          made.delete(key);
        }
    };
    const shape = (el: HTMLElement) => {
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      if (!w || !h) return;
      const r = Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, w / 2, h / 2);
      const key = `lens-${w}-${h}-${Math.round(r)}`;
      if (watched.get(el) === key) return;
      if (!made.has(key)) {
        const rim = Math.min(Math.min(w, h) * 0.42, 34);
        const f = document.createElementNS(SVG, "filter");
        f.id = key;
        for (const [k, v] of Object.entries({ filterUnits: "userSpaceOnUse", primitiveUnits: "userSpaceOnUse", x: 0, y: 0, width: w, height: h, "color-interpolation-filters": "sRGB" })) f.setAttribute(k, String(v));
        f.innerHTML = `<feImage href="${lensMap(w, h, r, rim)}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none" result="map"/><feGaussianBlur in="SourceGraphic" stdDeviation="${h < 80 ? 2 : 4}" result="soft"/><feDisplacementMap in="soft" in2="map" scale="${Math.round(rim * 2.1)}" xChannelSelector="R" yChannelSelector="G"/>`;
        svg.append(f);
        made.set(key, f);
      }
      watched.set(el, key);
      el.style.setProperty("--lens", `url(#${key})`);
      el.classList.add("is-lens");
    };
    const size = new ResizeObserver((list) => {
      list.forEach((e) => shape(e.target as HTMLElement));
      prune();
    });

    let queued = 0;
    const scan = () => {
      queued = 0;
      for (const el of watched.keys()) if (!el.isConnected) drop(el);
      document.querySelectorAll<HTMLElement>(LENSES).forEach((el) => {
        if (!watched.has(el)) {
          watched.set(el, "");
          size.observe(el);
        }
      });
      prune();
    };
    const later = () => {
      if (!queued) queued = window.setTimeout(scan, 120);
    };
    const seen = new MutationObserver(later);
    const off = () => {
      seen.disconnect();
      size.disconnect();
      for (const el of watched.keys()) (el as HTMLElement).classList.remove("is-lens");
      watched.clear();
      prune();
    };
    if (able && !isLite()) {
      later();
      seen.observe(document.body, { childList: true, subtree: true });
      addEventListener("lite", off);
    }

    // One light for the whole page: each panel catches it as the pointer passes.
    let last: HTMLElement | null = null;
    let frame = 0;
    const light = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const el = (e.target as Element).closest?.<HTMLElement>(".glass") ?? null;
        if (last && last !== el) last.classList.remove("is-lit");
        last = el;
        if (!el) return;
        const b = el.getBoundingClientRect();
        el.style.setProperty("--mx", `${e.clientX - b.left}px`);
        el.style.setProperty("--my", `${e.clientY - b.top}px`);
        el.classList.add("is-lit");
      });
    };
    addEventListener("pointermove", light, { passive: true });

    return () => {
      clearTimeout(queued);
      cancelAnimationFrame(frame);
      removeEventListener("pointermove", light);
      removeEventListener("lite", off);
      off();
    };
  }, []);

  return <svg ref={defs} className="lenses" width="0" height="0" aria-hidden="true" />;
}
