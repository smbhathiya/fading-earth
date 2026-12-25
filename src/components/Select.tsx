"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Icon } from "./Icon";

export type Choice = { value: string; text: string; disabled?: boolean };

/** A glass dropdown. Works with a mouse, touch, and the keys a normal dropdown answers to. */
export function Select({ label, value, options, onChange, className = "" }: { label: string; value: string; options: Choice[]; onChange: (value: string) => void; className?: string }) {
  const id = useId();
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState(0);
  const typed = useRef({ text: "", time: 0 });
  const chosen = Math.max(options.findIndex((o) => o.value === value), 0);

  const show = () => {
    const b = button.current!.getBoundingClientRect();
    const el = list.current!;
    const width = Math.min(Math.max(b.width, 240), innerWidth - 16);
    const below = innerHeight - b.bottom - 16;
    const up = below < 240 && b.top > below;
    Object.assign(el.style, {
      width: `${width}px`,
      left: `${Math.min(Math.max(b.left, 8), innerWidth - width - 8)}px`,
      top: up ? "auto" : `${b.bottom + 8}px`,
      bottom: up ? `${innerHeight - b.top + 8}px` : "auto",
      maxHeight: `${Math.min(up ? b.top - 16 : below, 400)}px`,
    });
    setAt(chosen);
    el.showPopover();
  };
  const hide = () => list.current?.hidePopover();
  const pick = (i: number) => {
    if (options[i].disabled) return;
    hide();
    if (options[i].value !== value) onChange(options[i].value);
  };
  /** The nearest choice that can be picked, looking from `from` in one direction. */
  const next = (from: number, by: number) => {
    for (let i = from; i >= 0 && i < options.length; i += by) if (!options[i].disabled) return i;
    return at;
  };

  useEffect(() => {
    if (open) list.current?.children[at]?.scrollIntoView({ block: "nearest" });
  }, [open, at]);
  // The list is placed once, so it closes when the page moves under it.
  useEffect(() => {
    if (!open) return;
    const away = (e: Event) => { if (!list.current?.contains(e.target as Node)) hide(); };
    addEventListener("scroll", away, { capture: true, passive: true });
    addEventListener("resize", hide);
    return () => { removeEventListener("scroll", away, { capture: true }); removeEventListener("resize", hide); };
  }, [open]);

  const keys = (e: React.KeyboardEvent) => {
    const letter = e.key.length === 1 && e.key !== " " && !e.ctrlKey && !e.metaKey && !e.altKey;
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key) || letter) { e.preventDefault(); show(); }
      if (!letter) return;
    }
    if (letter) {
      const t = typed.current;
      t.text = e.timeStamp - t.time < 700 ? t.text + e.key.toLowerCase() : e.key.toLowerCase();
      t.time = e.timeStamp;
      const hit = options.findIndex((o) => !o.disabled && o.text.toLowerCase().startsWith(t.text));
      if (hit >= 0) setAt(hit);
      return;
    }
    if (e.key === "Tab") return hide();
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); return hide(); }
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); return pick(at); }
    const to = { ArrowDown: () => next(at + 1, 1), ArrowUp: () => next(at - 1, -1), Home: () => next(0, 1), End: () => next(options.length - 1, -1) }[e.key];
    if (to) { e.preventDefault(); setAt(to()); }
  };

  return (
    <>
      <button ref={button} type="button" role="combobox" className={`pick select ${className}`} aria-label={`${label}: ${options[chosen].text}`} aria-haspopup="listbox" aria-expanded={open} aria-controls={id} aria-activedescendant={open ? `${id}-${at}` : undefined}
        onPointerDown={(e) => { if (open) e.preventDefault(); }} onClick={() => (open ? hide() : show())} onKeyDown={keys}>
        <span>{options[chosen].text}</span><Icon name="chevron" />
      </button>
      <ul ref={list} id={id} role="listbox" aria-label={label} popover="auto" className="glass options" onToggle={(e) => setOpen(e.newState === "open")}>
        {options.map((o, i) => (
          <li key={o.value} id={`${id}-${i}`} role="option" aria-selected={i === chosen} aria-disabled={o.disabled} className={i === at ? "is-at" : undefined} onPointerMove={() => i !== at && !o.disabled && setAt(i)} onClick={() => pick(i)}>
            {o.text}{i === chosen && <Icon name="check" />}
          </li>
        ))}
      </ul>
    </>
  );
}
