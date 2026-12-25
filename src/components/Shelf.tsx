"use client";

import { useEffect, useRef, useState } from "react";
import type { AnimalCard } from "@/lib/types";
import { PhotoCard } from "./Bits";
import { Icon } from "./Icon";

export function Shelf({ animals }: { animals: AnimalCard[] }) {
  const scroller = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; x: number; left: number; moved: boolean } | null>(null);
  const skipClick = useRef(false);
  const [dragging, setDragging] = useState(false);
  const [state, setState] = useState({ progress: 0, ratio: 0.35, canPrev: false, canNext: true });

  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const sync = () => {
      const max = el.scrollWidth - el.clientWidth;
      if (max <= 1) {
        setState({ progress: 0, ratio: 1, canPrev: false, canNext: false });
        return;
      }
      const left = Math.min(Math.max(el.scrollLeft, 0), max);
      setState({
        progress: left / max,
        ratio: Math.min(Math.max(el.clientWidth / el.scrollWidth, 0.16), 1),
        canPrev: left > 2,
        canNext: left < max - 2,
      });
    };
    sync();
    el.addEventListener("scroll", sync, { passive: true });
    const ro = new ResizeObserver(sync);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", sync);
      ro.disconnect();
    };
  }, [animals.length]);

  const scrollBy = (dir: -1 | 1) => {
    const el = scroller.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.max(el.clientWidth * 0.78, 280), behavior: "smooth" });
  };

  const onTrackClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = scroller.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    if (max <= 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const frac = Math.min(Math.max((e.clientX - rect.left) / rect.width, 0), 1);
    el.scrollTo({ left: frac * max, behavior: "smooth" });
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    const el = scroller.current;
    if (!el) return;
    drag.current = { id: e.pointerId, x: e.clientX, left: el.scrollLeft, moved: false };
    skipClick.current = false;
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    const el = scroller.current;
    if (!d || !el || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x;
    if (!d.moved && Math.abs(dx) > 6) {
      d.moved = true;
      setDragging(true);
      el.setPointerCapture(e.pointerId);
    }
    if (d.moved) {
      e.preventDefault();
      el.scrollLeft = d.left - dx;
    }
  };

  const endDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    if (d.moved) {
      skipClick.current = true;
      scroller.current?.releasePointerCapture?.(e.pointerId);
    }
    drag.current = null;
    setDragging(false);
  };

  const onClickCapture = (e: React.MouseEvent<HTMLDivElement>) => {
    if (skipClick.current) {
      e.preventDefault();
      e.stopPropagation();
      skipClick.current = false;
    }
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      scrollBy(-1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      scrollBy(1);
    }
  };

  const thumbWidth = state.ratio * 100;
  const thumbLeft = state.progress * (100 - thumbWidth);

  return (
    <>
      <div
        ref={scroller}
        className={dragging ? "shelf is-dragging" : "shelf"}
        tabIndex={0}
        role="group"
        aria-label="The animals with the fewest left"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onClickCapture={onClickCapture}
        onKeyDown={onKeyDown}
      >
        {animals.map((a) => <PhotoCard key={a.slug} a={a} />)}
      </div>
      {(state.canPrev || state.canNext) && (
        <div className="wrap shelf-controls">
          <button
            type="button"
            className="glass round"
            onClick={() => scrollBy(-1)}
            disabled={!state.canPrev}
            aria-label="Scroll left"
          >
            <Icon name="left" />
          </button>
          <div className="shelf-track" onClick={onTrackClick} aria-hidden="true">
            <span className="shelf-thumb" style={{ width: `${thumbWidth}%`, left: `${thumbLeft}%` }} />
          </div>
          <button
            type="button"
            className="glass round"
            onClick={() => scrollBy(1)}
            disabled={!state.canNext}
            aria-label="Scroll right"
          >
            <Icon name="right" />
          </button>
        </div>
      )}
    </>
  );
}
