"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSaved } from "@/lib/saved";
import { PAGES, photo, SITE } from "@/lib/site";
import type { AnimalCard } from "@/lib/types";
import { Icon } from "./Icon";

export type Entry = Pick<AnimalCard, "slug" | "name" | "latin" | "group" | "place" | "figure">;

/** Lets a search for "kakapo" find "Kākāpō". */
export const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export function Header({ entries }: { entries: Entry[] }) {
  const path = usePathname();
  const router = useRouter();
  const saved = useSaved();
  const menu = useRef<HTMLDialogElement>(null);
  const search = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const [q, setQ] = useState("");
  const [pill, setPill] = useState({ x: 0, w: 0, show: false, animate: false });
  const here = (href: string) => (path === href || path.startsWith(`${href}/`) ? "page" : undefined);
  const movePill = useCallback((el: HTMLElement | null) => {
    if (!el) {
      setPill((p) => (p.show ? { ...p, show: false, animate: false } : p));
      return;
    }
    setPill((p) => ({ x: el.offsetLeft, w: el.offsetWidth, show: true, animate: p.show }));
  }, []);
  const syncActivePill = useCallback(() => {
    const active = navRef.current?.querySelector<HTMLElement>('[aria-current="page"]') ?? null;
    movePill(active);
  }, [movePill]);
  const openSearch = () => {
    if (!search.current?.open) search.current?.showModal();
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  useEffect(() => {
    syncActivePill();
    const nav = navRef.current;
    if (!nav) return;
    const ro = new ResizeObserver(syncActivePill);
    ro.observe(nav);
    return () => ro.disconnect();
  }, [path, syncActivePill]);

  useEffect(() => {
    menu.current?.close();
    search.current?.close();
  }, [path]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement).closest("input, select, textarea, dialog");
      if ((e.key === "/" && !typing) || (e.key.toLowerCase() === "k" && (e.ctrlKey || e.metaKey))) {
        e.preventDefault();
        openSearch();
      }
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, []);

  const found = useMemo(() => {
    const words = plain(q).split(/\s+/).filter(Boolean);
    return entries.filter((e) => {
      const text = plain(`${e.name} ${e.latin} ${e.group} ${e.place}`);
      return words.every((w) => text.includes(w));
    });
  }, [q, entries]);

  const outside = (e: React.MouseEvent<HTMLDialogElement>) => e.target === e.currentTarget && e.currentTarget.close();

  return (
    <header className="top">
      <Link href="/" className="glass brand">{SITE}</Link>
      <nav
        ref={navRef}
        className="glass top-nav"
        aria-label="Main"
        onPointerLeave={syncActivePill}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) syncActivePill();
        }}
      >
        <span
          className={pill.animate ? "nav-pill is-animated" : "nav-pill"}
          aria-hidden="true"
          style={{ width: pill.w, transform: `translate3d(${pill.x}px, 0, 0)`, opacity: pill.show ? 1 : 0 }}
        />
        {PAGES.map((p) => (
          <Link
            key={p.href}
            href={p.href}
            aria-current={here(p.href)}
            onPointerEnter={(e) => movePill(e.currentTarget)}
            onFocus={(e) => movePill(e.currentTarget)}
          >
            {p.label}
          </Link>
        ))}
      </nav>
      <div className="top-tools">
        <button className="glass round" onClick={openSearch} aria-label="Search animals"><Icon name="search" /></button>
        <Link className="glass round top-saved" href="/animals?saved=1" aria-label={`Saved animals: ${saved.length}`}>
          <Icon name="heart" />{saved.length > 0 && <b>{saved.length}</b>}
        </Link>
        <button className="glass round top-menu" onClick={() => menu.current?.showModal()} aria-label="Open menu"><Icon name="menu" /></button>
      </div>

      <dialog ref={menu} className="sheet" aria-label="Menu" onClick={outside}>
        <div className="glass">
          <button className="round" onClick={() => menu.current?.close()} aria-label="Close menu"><Icon name="close" /></button>
          <div className="sheet-scroll">
            <nav aria-label="Pages">
              <Link href="/" aria-current={path === "/" ? "page" : undefined}>Home</Link>
              {PAGES.map((p) => <Link key={p.href} href={p.href} aria-current={here(p.href)}>{p.label}</Link>)}
            </nav>
          </div>
        </div>
      </dialog>

      <dialog ref={search} className="finder" aria-label="Search animals" onClick={outside} onClose={() => setQ("")}>
        <form className="glass" onSubmit={(e) => {
          e.preventDefault();
          if (found[0]) router.push(`/animals/${found[0].slug}`);
        }}>
          <label><Icon name="search" /><span className="sr">Search animals</span>
            <input ref={inputRef} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, place or type" autoComplete="off" enterKeyHint="go" />
          </label>
          <button type="button" className="round" onClick={() => search.current?.close()} aria-label="Close search"><Icon name="close" /></button>
          <ul>
            {found.map((e) => (
              <li key={e.slug}>
                <Link href={`/animals/${e.slug}`} onClick={() => search.current?.close()}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={photo(e.slug, "-dot")} alt="" width={48} height={48} loading="lazy" />
                  <span>{e.name}<small>{e.place}</small></span>
                  <b>{e.figure}</b>
                </Link>
              </li>
            ))}
          </ul>
          <p role="status">{found.length ? "" : `No animal matches "${q}".`}</p>
        </form>
      </dialog>
    </header>
  );
}

export function ScrollPill() {
  const thumb = useRef<HTMLSpanElement>(null);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const pill = root.current;
    const bar = thumb.current;
    if (!pill || !bar) return;
    let timer = 0;
    let raf = 0;

    const update = (show: boolean) => {
      raf = 0;
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      if (max <= 8) {
        pill.classList.remove("is-scrolling");
        return;
      }
      const view = window.innerHeight - 24;
      const h = Math.min(Math.max((window.innerHeight / doc.scrollHeight) * view, 44), 120);
      const y = (Math.min(Math.max(window.scrollY, 0), max) / max) * Math.max(view - h, 0);
      bar.style.height = `${h}px`;
      bar.style.transform = `translate3d(0, ${y}px, 0)`;
      if (show) {
        pill.classList.add("is-scrolling");
        window.clearTimeout(timer);
        timer = window.setTimeout(() => pill.classList.remove("is-scrolling"), 850);
      }
    };

    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(() => update(true));
    };
    const onResize = () => {
      if (!raf) raf = requestAnimationFrame(() => update(false));
    };

    update(false);
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onResize, { passive: true });
    return () => {
      window.clearTimeout(timer);
      cancelAnimationFrame(raf);
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", onResize);
    };
  }, []);

  return (
    <div ref={root} className="scroll-pill" aria-hidden="true">
      <span ref={thumb} className="scroll-pill-thumb" />
    </div>
  );
}

export function BackToTop() {
  const path = usePathname();
  const [shown, setShown] = useState(false);

  useEffect(() => {
    if (path === "/map") {
      setShown(false);
      return;
    }
    // On phones it only appears while scrolling back up, so it does not sit on what is being read.
    // It never covers the footer.
    const small = matchMedia("(max-width: 1000px)");
    let last = window.scrollY;
    let up = false;
    const sync = () => {
      const y = window.scrollY;
      if (Math.abs(y - last) > 6) {
        up = y < last;
        last = y;
      }
      const foot = document.querySelector(".foot")?.getBoundingClientRect().top ?? Infinity;
      setShown(y > 420 && foot > innerHeight - 40 && (up || !small.matches));
    };
    sync();
    addEventListener("scroll", sync, { passive: true });
    return () => removeEventListener("scroll", sync);
  }, [path]);

  if (path === "/map") return null;
  return (
    <button
      type="button"
      className={shown ? "glass round back-to-top is-shown" : "glass round back-to-top"}
      aria-label="Back to top"
      tabIndex={shown ? 0 : -1}
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
    >
      <Icon name="top" />
    </button>
  );
}

export function Footer() {
  return (
    <footer className="foot">
      <div className="glass foot-top">
        <p>Population figures are estimates and change as new surveys come in. Every animal page links to its source.</p>
        <nav aria-label="Footer">
          {PAGES.map((p) => <Link key={p.href} href={p.href}>{p.label}</Link>)}
          <Link href="/credits">Photo credits</Link>
        </nav>
      </div>
      <p className="foot-name" aria-hidden="true">{SITE}</p>
    </footer>
  );
}
