"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { fadeCut } from "@/lib/fade";
import { photo } from "@/lib/site";
import { THREATS, type AnimalCard } from "@/lib/types";
import { StatusMark, TrendMark } from "./Bits";
import { Icon } from "./Icon";

const START = ["sumatran-tiger", "mountain-gorilla"];

export function Compare({ animals }: { animals: AnimalCard[] }) {
  const params = useSearchParams();
  const asked = (params.get("with") ?? "").split(",").filter((s, i, all) => animals.some((a) => a.slug === s) && all.indexOf(s) === i).slice(0, 3);
  const slugs = asked.length >= 2 ? asked : [...asked, ...START.filter((s) => !asked.includes(s))].slice(0, 2);
  const picks = slugs.map((s) => animals.find((a) => a.slug === s)!);
  const set = (next: string[]) => history.replaceState(null, "", `?with=${next.join(",")}`);
  const byName = [...animals].sort((a, b) => a.name.localeCompare(b.name));
  const most = Math.max(...picks.map((a) => a.count ?? 0), 1);
  const shared = picks[0].threats.filter((t) => picks.every((p) => p.threats.includes(t)));

  const counted = picks.filter((a) => a.count).sort((a, b) => a.count! - b.count!);
  const [few, many] = [counted[0], counted.at(-1)];
  const times = few && many && few !== many ? many.count! / few.count! : 0;

  return (
    <div className="wrap compare">
      <div className="versus" data-n={picks.length}>
        {picks.map((a, i) => (
          <article key={a.slug} style={{ "--accent": a.accent } as React.CSSProperties}>
            <div className="versus-photo">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photo(a.slug, "-cut")} alt={a.name} style={fadeCut(a.box)} />
            </div>
            <div className="versus-pick">
              <label className="pick glass"><span className="sr">Animal {i + 1}</span>
                <select value={a.slug} onChange={(e) => set(slugs.map((s, n) => (n === i ? e.target.value : s)))}>
                  {byName.map((x) => <option key={x.slug} value={x.slug} disabled={x.slug !== a.slug && slugs.includes(x.slug)}>{x.name}</option>)}
                </select>
              </label>
              {picks.length > 2 && <button className="glass round" aria-label={`Remove ${a.name}`} onClick={() => set(slugs.filter((s) => s !== a.slug))}><Icon name="close" /></button>}
            </div>
            <dl className="glass">
              <div className="versus-count">
                <dt>Left in the wild</dt>
                <dd><b className="big">{a.figure}</b><small>{a.figureNote}</small>
                  {a.count ? <svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="49" /><circle className="fill" cx="50" cy="50" r={Math.max(49 * Math.sqrt(a.count / most), 0.8)} /></svg> : <p className="soft">No total to draw</p>}
                </dd>
              </div>
              <div><dt>Status</dt><dd><StatusMark status={a.status} /></dd></div>
              <div><dt>Trend</dt><dd><TrendMark trend={a.trend} /></dd></div>
              <div><dt>{a.sizeLabel}</dt><dd>{a.size}</dd></div>
              <div><dt>Where</dt><dd>{a.place}</dd></div>
              <div><dt>Threats</dt><dd>{a.threats.map((t) => THREATS[t].title).join(", ")}</dd></div>
            </dl>
            <Link className="solid" href={`/animals/${a.slug}`}>See its story</Link>
          </article>
        ))}
      </div>
      {picks.length < 3 && <button className="glass pill" onClick={() => set([...slugs, byName.find((x) => !slugs.includes(x.slug))!.slug])}>Add a third animal</button>}
      <div className="glass verdict" aria-live="polite">
        {times > 1.05 && <p>{many!.name} outnumbers {few.name} by about <b>{times < 10 ? times.toFixed(1).replace(".0", "") : Math.round(times).toLocaleString("en")} to 1</b>.</p>}
        <p>{shared.length ? <>They share {shared.length === 1 ? "one threat" : `${shared.length} threats`}: {shared.map((t) => THREATS[t].title.toLowerCase()).join(", ")}.</> : "They have no main threat in common."}</p>
        <p className="soft">Circle areas are in proportion to each count. Surveys differ in year and in who they count, so treat this as a rough guide.</p>
      </div>
    </div>
  );
}
