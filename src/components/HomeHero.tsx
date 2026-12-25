"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { photo, SITE_WORDS } from "@/lib/site";
import type { AnimalCard } from "@/lib/types";
import { StatusMark } from "./Bits";
import { Icon } from "./Icon";
import { ParticleStage } from "./ParticleStage";

const INTERVAL = 6000;

export function HomeHero({ animals, alts, total }: { animals: AnimalCard[]; alts: string[]; total: number }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hovering, setHovering] = useState(false);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [tabHidden, setTabHidden] = useState(false);
  const [railPill, setRailPill] = useState({ x: 0, w: 0, show: false, animate: false });
  const rail = useRef<HTMLDivElement>(null);
  const a = animals[i];

  const go = useCallback((n: number) => {
    const next = (n + animals.length) % animals.length;
    setI(next);
    const r = rail.current;
    if (!r) return;
    const btns = r.querySelectorAll<HTMLElement>("button");
    const b = btns[next];
    if (b) r.scrollTo({ left: b.offsetLeft - r.clientWidth / 2 + b.offsetWidth / 2, behavior: "smooth" });
  }, [animals.length]);

  useEffect(() => {
    const onVis = () => setTabHidden(document.hidden);
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  useEffect(() => {
    if (paused || hovering || tabHidden || animals.length < 2) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setTimeout(() => go(i + 1), INTERVAL);
    return () => window.clearTimeout(id);
  }, [i, paused, hovering, tabHidden, animals.length, go]);

  const targetIdx = hoverIdx ?? i;
  useEffect(() => {
    const r = rail.current;
    if (!r) return;
    const sync = () => {
      const btn = r.querySelectorAll<HTMLElement>("button")[targetIdx];
      if (!btn) {
        setRailPill((p) => (p.show ? { ...p, show: false, animate: false } : p));
        return;
      }
      setRailPill((p) => ({ x: btn.offsetLeft, w: btn.offsetWidth, show: true, animate: p.show }));
    };
    sync();
    const ro = new ResizeObserver(sync);
    ro.observe(r);
    return () => ro.disconnect();
  }, [targetIdx, animals.length]);

  return (
    <ParticleStage subjects={animals} index={i} alt={alts[i]} scatter className="hero">
      <h1><span>{SITE_WORDS[0]}</span> <span>{SITE_WORDS[1]}</span></h1>
      <div
        className="hero-ui"
        onPointerEnter={() => setHovering(true)}
        onPointerLeave={() => setHovering(false)}
        onFocus={() => setHovering(true)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setHovering(false);
        }}
      >
        <div className="glass hero-card" aria-live="polite">
          <h2>{a.name}</h2>
          <p className="big">{a.figure}</p>
          <p className="soft">{a.figureNote}</p>
          <p><StatusMark status={a.status} /></p>
          <Link className="solid" href={`/animals/${a.slug}`}>See its story</Link>
          <div className="hero-progress" aria-hidden="true">
            <span key={i} className={paused || hovering || tabHidden ? "is-paused" : ""} />
          </div>
        </div>
        <div className="hero-pick">
          <button type="button" className="glass round hero-step" onClick={() => go(i - 1)} aria-label="Previous animal"><Icon name="left" /></button>
          <div className="glass rail-shell">
            <div
              ref={rail}
              className="rail"
              role="group"
              aria-label="Choose an animal"
              onPointerLeave={() => setHoverIdx(null)}
              onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setHoverIdx(null);
              }}
            >
              <span
                className={railPill.animate ? "rail-pill is-animated" : "rail-pill"}
                aria-hidden="true"
                style={{ width: railPill.w, transform: `translate3d(${railPill.x}px, 0, 0)`, opacity: railPill.show ? 1 : 0 }}
              />
              {animals.map((x, n) => (
                <button
                  key={x.slug}
                  type="button"
                  onClick={() => go(n)}
                  onPointerEnter={() => setHoverIdx(n)}
                  onFocus={() => setHoverIdx(n)}
                  aria-label={x.name}
                  aria-pressed={n === i}
                  title={x.name}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={photo(x.slug, "-dot")} alt="" width={48} height={48} />
                </button>
              ))}
            </div>
          </div>
          <button type="button" className="glass round hero-step" onClick={() => go(i + 1)} aria-label="Next animal"><Icon name="right" /></button>
          <button
            type="button"
            className="glass round hero-play"
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? "Resume automatic switching" : "Pause automatic switching"}
            aria-pressed={paused}
          >
            <Icon name={paused ? "play" : "pause"} />
          </button>
        </div>
        <div className="hero-say">
          <p>{total} animals close to disappearing. How many are left, and what is keeping them alive.</p>
          <Link className="glass pill" href="/animals">Browse all {total}</Link>
        </div>
      </div>
    </ParticleStage>
  );
}
