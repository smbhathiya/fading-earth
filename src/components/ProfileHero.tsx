"use client";

import Link from "next/link";
import { useMemo } from "react";
import type { AnimalCard } from "@/lib/types";
import { SaveButton, ShareButton, StatusMark, TrendMark } from "./Bits";
import { Icon } from "./Icon";
import { ParticleStage } from "./ParticleStage";

export function ProfileHero({ a, alt }: { a: AnimalCard; alt: string }) {
  const subjects = useMemo(() => [a], [a]);
  // Long names break into lines, so size the title by its longest word on phones and its whole length on wide screens.
  const size = { "--chars": a.short.length, "--word": Math.max(...a.short.split(/[\s-]/).map((w) => w.length)) } as React.CSSProperties;
  return (
    <ParticleStage subjects={subjects} alt={alt} scatter className="hero profile">
      <h1 style={size}>{a.short}</h1>
      <div className="hero-ui">
        <div className="glass hero-card">
          <h2>{a.name}</h2>
          <p className="big">{a.figure}</p>
          <p className="soft">{a.figureNote}</p>
          <p className="marks"><StatusMark status={a.status} /><TrendMark trend={a.trend} /></p>
        </div>
        <div className="hero-tools">
          <SaveButton slug={a.slug} name={a.name} wide />
          <Link className="glass pill" href={`/compare?with=${a.slug},${a.slug === "sumatran-tiger" ? "mountain-gorilla" : "sumatran-tiger"}`}><Icon name="compare" />Compare</Link>
          <ShareButton title={a.name} />
        </div>
        <dl className="glass hero-facts">
          <div><dt>Scientific name</dt><dd lang="la"><em>{a.latin}</em></dd></div>
          <div><dt>{a.sizeLabel}</dt><dd>{a.size}</dd></div>
          <div><dt>Home</dt><dd>{a.place}</dd></div>
        </dl>
      </div>
    </ParticleStage>
  );
}
