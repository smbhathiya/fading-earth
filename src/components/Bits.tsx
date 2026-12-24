"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toggleSaved, useSaved } from "@/lib/saved";
import { photo } from "@/lib/site";
import { TRENDS, type AnimalCard, type Trend } from "@/lib/types";
import { Icon } from "./Icon";

export function SaveButton({ slug, name, wide = false }: { slug: string; name: string; wide?: boolean }) {
  const on = useSaved().includes(slug);
  return (
    <button className={wide ? "glass pill save" : "glass round save"} aria-pressed={on} aria-label={`Save ${name}`} onClick={() => toggleSaved(slug)}>
      <Icon name="heart" />{wide && (on ? "Saved" : "Save")}
    </button>
  );
}

export const TrendMark = ({ trend }: { trend: Trend }) => (
  <span className={`trend trend-${trend}`}><Icon name={trend} />{TRENDS[trend]}</span>
);

export const StatusMark = ({ status }: { status: AnimalCard["status"] }) => (
  <span className={`status ${status === "Endangered" ? "en" : "cr"}`}>{status}</span>
);

export function RandomButton({ slugs }: { slugs: string[] }) {
  const router = useRouter();
  return (
    <button className="glass pill" onClick={() => router.push(`/animals/${slugs[Math.floor(Math.random() * slugs.length)]}`)}>
      <Icon name="dice" />Surprise me
    </button>
  );
}

export function ShareButton({ title }: { title: string }) {
  const [said, setSaid] = useState("");
  return (
    <button className="glass pill" onClick={async () => {
      try {
        if (navigator.share) await navigator.share({ title, url: location.href });
        else {
          await navigator.clipboard.writeText(location.href);
          setSaid("Link copied");
          setTimeout(() => setSaid(""), 2500);
        }
      } catch (e) {
        if ((e as Error).name !== "AbortError") setSaid("Could not share");
      }
    }}>
      <Icon name="share" /><span role="status">{said || "Share"}</span>
    </button>
  );
}

/** A photo card that links to the animal. */
export function PhotoCard({ a, eager = false }: { a: AnimalCard; eager?: boolean }) {
  return (
    <article className="pcard" style={{ "--accent": a.accent } as React.CSSProperties}>
      <Link href={`/animals/${a.slug}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photo(a.slug, "-cut-sm")} alt="" className={a.grounded ? "is-grounded" : ""} width={900} height={Math.round(900 / a.aspect)} loading={eager ? "eager" : "lazy"} decoding="async" />
        <div className="pcard-text">
          <h3>{a.name}</h3>
          <p><b>{a.figure}</b> {a.count === null ? "" : a.count === 0 ? "in the wild" : "left"}</p>
          <p className="pcard-more"><StatusMark status={a.status} /><TrendMark trend={a.trend} /></p>
        </div>
      </Link>
      <SaveButton slug={a.slug} name={a.name} />
    </article>
  );
}
