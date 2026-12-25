"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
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
  const [q, setQ] = useState("");
  const here = (href: string) => (path === href || path.startsWith(`${href}/`) ? "page" : undefined);
  const openSearch = () => {
    if (!search.current?.open) search.current?.showModal();
    requestAnimationFrame(() => inputRef.current?.focus());
  };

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
      <Link href="/" className="brand">{SITE}</Link>
      <nav className="glass top-nav" aria-label="Main">
        {PAGES.map((p) => <Link key={p.href} href={p.href} aria-current={here(p.href)}>{p.label}</Link>)}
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

export function Footer() {
  return (
    <footer className="foot">
      <div className="wrap foot-top">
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
