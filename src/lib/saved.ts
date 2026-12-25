"use client";

import { useSyncExternalStore } from "react";

const KEY = "fading-earth-saved";
const LEGACY_KEYS = ["wild-atlas-saved", "still-here-saved"];
const listeners = new Set<() => void>();
const none: string[] = [];
let cache: string[] | null = null;

function load(): string[] {
  if (cache) return cache;
  try {
    const raw = localStorage.getItem(KEY) ?? LEGACY_KEYS.map((k) => localStorage.getItem(k)).find(Boolean) ?? "[]";
    const v = JSON.parse(raw);
    cache = Array.isArray(v) ? v.filter((x) => typeof x === "string") : none;
  } catch {
    cache = none;
  }
  return cache;
}

function listen(fn: () => void) {
  const other = (e: StorageEvent) => {
    if (e.key !== KEY) return;
    cache = null;
    fn();
  };
  listeners.add(fn);
  addEventListener("storage", other);
  return () => {
    listeners.delete(fn);
    removeEventListener("storage", other);
  };
}

export function toggleSaved(slug: string) {
  const now = load();
  cache = now.includes(slug) ? now.filter((s) => s !== slug) : [...now, slug];
  try {
    localStorage.setItem(KEY, JSON.stringify(cache));
  } catch {
    // Private browsing: the list still works until the page is closed.
  }
  listeners.forEach((fn) => fn());
}

/** The visitor's saved animals, kept in this browser only. */
export const useSaved = () => useSyncExternalStore(listen, load, () => none);
