"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useSaved } from "@/lib/saved";
import { photo } from "@/lib/site";
import { GROUPS, REGIONS, STATUSES, THREATS, TRENDS, type AnimalCard } from "@/lib/types";
import { PhotoCard, SaveButton, StatusMark, TrendMark } from "./Bits";
import { plain } from "./Chrome";
import { Icon } from "./Icon";

const SORTS = { few: "Fewest left", many: "Most left", az: "A to Z" };
const FILTERS = [
  { key: "group", label: "Type", all: "Every type", options: GROUPS.map((g) => [g, g === "Fish" ? "Fish" : `${g}s`]) },
  { key: "region", label: "Region", all: "Everywhere", options: REGIONS.map((r) => [r, r]) },
  { key: "status", label: "Status", all: "Any status", options: STATUSES.map((s) => [s, s]) },
  { key: "threat", label: "Threat", all: "Any threat", options: Object.entries(THREATS).map(([k, t]) => [k, t.title]) },
  { key: "trend", label: "Trend", all: "Any trend", options: Object.entries(TRENDS) },
] as const;

export function Explorer({ animals }: { animals: AnimalCard[] }) {
  const params = useSearchParams();
  const saved = useSaved();
  const [q, setQ] = useState(params.get("q") ?? "");
  useEffect(() => {
    setQ(params.get("q") ?? "");
  }, [params]);
  const get = (k: string) => params.get(k) ?? "";
  const onlySaved = get("saved") === "1";
  const sort = (get("sort") in SORTS ? get("sort") : "few") as keyof typeof SORTS;
  const list = get("view") === "list";

  // The address keeps every choice, so a filtered view can be shared or reloaded.
  const set = (k: string, v: string) => {
    const next = new URLSearchParams(window.location.search);
    if (v) next.set(k, v);
    else next.delete(k);
    history.replaceState(null, "", next.size ? `?${next}` : window.location.pathname);
  };
  const clear = () => {
    setQ("");
    history.replaceState(null, "", list ? "?view=list" : window.location.pathname);
  };

  const shown = useMemo(() => {
    const words = plain(q).split(/\s+/).filter(Boolean);
    const p = (k: string) => params.get(k);
    const hits = animals.filter((a) => {
      const text = plain([a.name, a.latin, a.group, a.place, ...a.habitats, ...a.regions].join(" "));
      return (
        words.every((w) => text.includes(w)) &&
        (!p("group") || a.group === p("group")) &&
        (!p("region") || a.regions.some((r) => r === p("region"))) &&
        (!p("status") || a.status === p("status")) &&
        (!p("threat") || a.threats.some((t) => t === p("threat"))) &&
        (!p("trend") || a.trend === p("trend")) &&
        (p("saved") !== "1" || saved.includes(a.slug))
      );
    });
    if (sort === "az") hits.sort((a, b) => a.name.localeCompare(b.name));
    if (sort === "many") hits.sort((a, b) => (b.count ?? -1) - (a.count ?? -1));
    return hits;
  }, [animals, params, q, saved, sort]);

  const active = FILTERS.filter((f) => get(f.key));
  const narrowed = active.length > 0 || q || onlySaved;

  return (
    <div className="wrap explorer">
      <div className="glass bar">
        <label className="bar-search"><Icon name="search" /><span className="sr">Search</span>
          <input type="search" value={q} placeholder="Search by name or place" onChange={(e) => { setQ(e.target.value); set("q", e.target.value); }} />
        </label>
        <div className="bar-picks">
          {FILTERS.map((f) => (
            <label key={f.key} className={get(f.key) ? "pick on" : "pick"}>
              <span className="sr">{f.label}</span>
              <select value={get(f.key)} onChange={(e) => set(f.key, e.target.value)}>
                <option value="">{f.all}</option>
                {f.options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
              </select>
            </label>
          ))}
          <button className="pick" aria-pressed={onlySaved} onClick={() => set("saved", onlySaved ? "" : "1")}><Icon name="heart" />Saved</button>
        </div>
      </div>

      <div className="found">
        <p role="status">{shown.length === animals.length ? `All ${animals.length} animals` : `${shown.length} of ${animals.length} animals`}</p>
        {narrowed && <button className="link" onClick={clear}>Clear all</button>}
        <label className="pick"><span className="sr">Sort by</span>
          <select value={sort} onChange={(e) => set("sort", e.target.value === "few" ? "" : e.target.value)}>
            {Object.entries(SORTS).map(([v, t]) => <option key={v} value={v}>{t}</option>)}
          </select>
        </label>
        <div className="views" role="group" aria-label="Layout">
          <button className="round" aria-pressed={!list} aria-label="Photos" onClick={() => set("view", "")}><Icon name="grid" /></button>
          <button className="round" aria-pressed={list} aria-label="List" onClick={() => set("view", "list")}><Icon name="list" /></button>
        </div>
      </div>

      {shown.length === 0 ? (
        <div className="none glass">
          <h2>{onlySaved && !saved.length ? "Nothing saved yet" : "No animal fits all of that"}</h2>
          <p>{onlySaved && !saved.length ? "Tap the heart on any animal to keep it here." : "Try removing a filter or two."}</p>
          <button className="solid" onClick={clear}>Show all animals</button>
        </div>
      ) : list ? (
        <ul className="rows">
          {shown.map((a) => (
            <li key={a.slug}>
              <Link href={`/animals/${a.slug}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photo(a.slug, "-dot")} alt="" width={64} height={64} loading="lazy" />
                <span className="rows-name">{a.name}<small>{a.place}</small></span>
                <b>{a.figure}</b>
                <StatusMark status={a.status} />
                <TrendMark trend={a.trend} />
              </Link>
              <SaveButton slug={a.slug} name={a.name} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="cards">{shown.map((a, i) => <PhotoCard key={a.slug} a={a} eager={i < 4} />)}</div>
      )}
    </div>
  );
}
