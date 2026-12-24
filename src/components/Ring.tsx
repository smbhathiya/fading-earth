"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { animals } from "@/data/animals";

const STEP = 360 / animals.length;

/** All ten animals on a turning ring of photographs. Drag, use the buttons, or tab through. */
export function Ring() {
  const box = useRef<HTMLDivElement>(null);
  const goal = useRef(0);

  useEffect(() => {
    const el = box.current!;
    const cards = [...el.querySelectorAll<HTMLElement>(".ring-card")];
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    let angle = calm.matches ? 0 : 70;
    let raf = 0;
    let from: { x: number; start: number; id: number } | null = null;
    let moved = false;

    const paint = () => {
      el.style.setProperty("--turn", `${angle}deg`);
      cards.forEach((c, i) => {
        const facing = Math.cos(((i * STEP + angle) * Math.PI) / 180);
        c.style.setProperty("--dim", String(Math.max(0, 0.72 * (1 - facing))));
        c.style.pointerEvents = facing > 0.3 ? "" : "none";
      });
    };
    const tick = () => {
      const gap = goal.current - angle;
      angle = calm.matches || Math.abs(gap) < 0.02 ? goal.current : angle + gap * 0.09;
      paint();
      raf = angle === goal.current ? 0 : requestAnimationFrame(tick);
    };
    const wake = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const snap = () => (goal.current = Math.round(goal.current / STEP) * STEP);

    const down = (e: PointerEvent) => {
      if (e.button) return;
      from = { x: e.clientX, start: goal.current, id: e.pointerId };
      moved = false;
    };
    const move = (e: PointerEvent) => {
      if (!from || e.pointerId !== from.id) return;
      const dx = e.clientX - from.x;
      if (!moved && Math.abs(dx) < 6) return;
      if (!moved) el.setPointerCapture(e.pointerId);
      moved = true;
      goal.current = from.start + dx * 0.16;
      wake();
    };
    const up = () => {
      if (!from) return;
      from = null;
      if (moved) {
        snap();
        wake();
      }
    };
    const click = (e: MouseEvent) => {
      if (moved) e.preventDefault();
      moved = false;
    };
    const focus = (e: FocusEvent) => {
      const i = cards.indexOf(e.target as HTMLElement);
      if (i < 0 || !(e.target as HTMLElement).matches(":focus-visible")) return;
      // Take the short way round to the focused card.
      const want = -i * STEP;
      goal.current = want + Math.round((goal.current - want) / 360) * 360;
      el.scrollLeft = 0;
      wake();
    };

    paint();
    const seen = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      wake();
      seen.disconnect();
    }, { threshold: 0.25 });
    seen.observe(el);

    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("click", click, true);
    el.addEventListener("focusin", focus);
    el.addEventListener("ring:wake", wake);
    return () => {
      cancelAnimationFrame(raf);
      seen.disconnect();
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      el.removeEventListener("click", click, true);
      el.removeEventListener("focusin", focus);
      el.removeEventListener("ring:wake", wake);
    };
  }, []);

  const turn = (n: number) => {
    goal.current += n * STEP;
    box.current!.dispatchEvent(new Event("ring:wake"));
  };

  return (
    <section className="ring-section" id="all">
      <div className="wrap ring-head">
        <h2>All ten, face to face</h2>
        <div className="ring-buttons">
          <button className="round" onClick={() => turn(1)} aria-label="Previous animal">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 5.5 8 12l6.5 6.5" /></svg>
          </button>
          <button className="round" onClick={() => turn(-1)} aria-label="Next animal">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 5.5 16 12l-6.5 6.5" /></svg>
          </button>
        </div>
      </div>
      <div className="ring" ref={box}>
        <div className="ring-turn">
          {animals.map((a, i) => (
            <Link
              key={a.slug}
              href={`/animals/${a.slug}`}
              className="ring-card"
              draggable={false}
              style={{ "--at": `${i * STEP}deg` } as React.CSSProperties}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/animals/${a.slug}-card.webp`} alt="" width={648} height={900} loading="lazy" draggable={false} />
              <span>
                <b>{a.name}</b>
                {a.figure}
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
