import type { Metadata } from "next";
import Link from "next/link";
import { ChangeBars } from "@/components/ChangeBars";
import { CountTable } from "@/components/CountTable";
import { PageTop } from "@/components/Cutout";
import { Crowd } from "@/components/Crowd";
import { animals, bySlug, cards, toCard, totals } from "@/lib/animals";
import { GROUPS, REGIONS, THREATS, type Threat } from "@/lib/types";

export const metadata: Metadata = {
  title: "The numbers",
  description: `How many are left of ${totals.animals} endangered animals, in one list.`,
  alternates: { canonical: "/numbers" },
  openGraph: {
    title: "The numbers",
    description: `How many are left of ${totals.animals} endangered animals, in one list.`,
    url: "/numbers",
  },
  twitter: {
    title: "The numbers",
    description: `How many are left of ${totals.animals} endangered animals, in one list.`,
  },
};

type Bar = { label: string; n: number; href: string };
const Bars = ({ title, bars }: { title: string; bars: Bar[] }) => {
  const most = Math.max(...bars.map((b) => b.n));
  return (
    <div className="glass bars">
      <h3>{title}</h3>
      <ul>
        {bars.filter((b) => b.n).sort((a, b) => b.n - a.n).map((b) => (
          <li key={b.label}><Link href={b.href}><span>{b.label}</span><i><u style={{ width: `${(b.n / most) * 100}%` }} /></i><b>{b.n}</b></Link></li>
        ))}
      </ul>
    </div>
  );
};

export default function Numbers() {
  const n = (test: (a: (typeof animals)[number]) => boolean) => animals.filter(test).length;
  const changed = (dir: "up" | "down") => cards.filter((c) => c.change?.dir === dir);
  return (
    <>
      <PageTop title="The numbers" a={toCard(bySlug("asian-elephant")!)}>
        <p className="lead">Everything we count, in one place. Figures come from the surveys named on each animal&apos;s page, and most are estimates.</p>
      </PageTop>

      <section className="wrap stats" aria-label="Overview">
        <Link href="/animals" className="glass stat stat-main"><b>{totals.animals}</b><span>animals on this site</span></Link>
        <Link href="/animals?status=Critically+Endangered" className="glass stat"><b>{totals.critical}</b><span>critically endangered</span></Link>
        <Link href="/animals?status=Endangered" className="glass stat"><b>{totals.endangered}</b><span>endangered</span></Link>
        <Link href="/animals?trend=down" className="glass stat"><b>{totals.down}</b><span>falling</span></Link>
        <Link href="/animals?trend=up" className="glass stat"><b>{totals.up}</b><span>going up</span></Link>
        <div className="glass stat"><b>{totals.under1000}</b><span>with fewer than 1,000 left</span></div>
        <div className="glass stat"><b>{totals.uncounted}</b><span>with no reliable count</span></div>
      </section>

      <Crowd animals={cards} />

      <section className="wrap">
        <div className="head"><h2>The full list</h2><p className="lead">Choose a heading to sort by it.</p></div>
        <CountTable animals={cards} />
      </section>

      <section className="wrap breakdown">
        <h2>How they break down</h2>
        <div>
          <Bars title="By type" bars={GROUPS.map((g) => ({ label: g === "Fish" ? g : `${g}s`, n: n((a) => a.group === g), href: `/animals?group=${g}` }))} />
          <Bars title="By region" bars={REGIONS.map((r) => ({ label: r, n: n((a) => a.regions.includes(r)), href: `/animals?region=${encodeURIComponent(r)}` }))} />
          <Bars title="By threat" bars={(Object.keys(THREATS) as Threat[]).map((t) => ({ label: THREATS[t].title, n: n((a) => a.threats.includes(t)), href: `/threats#${t}` }))} />
        </div>
        <p className="soft">Many animals face more than one threat, so those bars add up to more than {totals.animals}.</p>
      </section>

      <section className="wrap"><div className="head"><h2>Rising</h2></div><ChangeBars animals={changed("up")} /></section>
      <section className="wrap"><div className="head"><h2>Falling</h2></div><ChangeBars animals={changed("down")} /></section>
    </>
  );
}
