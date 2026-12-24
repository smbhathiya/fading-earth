"use client";

import { useMemo } from "react";
import { bySlug } from "@/data/animals";
import { slideFor } from "@/data/slides";
import { Stage } from "./Stage";

export function AnimalStage({ slug }: { slug: string }) {
  const a = bySlug(slug)!;
  const slides = useMemo(() => [slideFor(a)], [a]);
  const alts = useMemo(() => [a.alt], [a]);
  return (
    <Stage slides={slides} alts={alts} className="animal-stage">
      <div className={`slide slide-title on-${a.side}`} data-slide="0">
        <h1>{a.name}</h1>
        <p className="latin" lang="la">{a.latin}</p>
        <dl className="glass facts" data-glass="1" data-radius="28">
          <div className="main"><dt>{a.figureNote}</dt><dd>{a.figure}</dd></div>
          <div><dt>Red List status</dt><dd>{a.status}</dd></div>
          <div><dt>{a.sizeLabel}</dt><dd>{a.size}</dd></div>
          <div><dt>Home</dt><dd>{a.place}</dd></div>
        </dl>
      </div>
    </Stage>
  );
}
