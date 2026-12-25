import Link from "next/link";
import { PhotoCard, RandomButton } from "@/components/Bits";
import { ChangeBars } from "@/components/ChangeBars";
import { HomeGlobe } from "@/components/HomeGlobe";
import { HomeHero } from "@/components/HomeHero";
import { animals, bySlug, cards, featured, toCard, totals } from "@/lib/animals";
import { photo } from "@/lib/site";
import { THREATS, type Threat } from "@/lib/types";

const comebacks = ["kakapo", "california-condor", "golden-lion-tamarin", "amur-leopard"];

export default function Home() {
  const threats = (Object.keys(THREATS) as Threat[])
    .map((id) => ({ id, ...THREATS[id], hit: animals.filter((a) => a.threats.includes(id)) }))
    .sort((a, b) => b.hit.length - a.hit.length)
    .slice(0, 4);
  const faces = ["sumatran-orangutan", "black-rhino", "golden-lion-tamarin", "asian-elephant"];

  return (
    <>
      <HomeHero animals={featured.map(toCard)} alts={featured.map((a) => a.photos.hero.alt)} total={totals.animals} />

      <section className="wrap tally">
        <h2>{totals.under1000} of these {totals.animals} animals have fewer than 1,000 left.</h2>
        <dl>
          <div className="glass tally-card" style={{ "--tally-accent": "var(--cr)" } as React.CSSProperties}><dd>{totals.critical}</dd><dt>critically endangered, one step from extinct in the wild</dt></div>
          <div className="glass tally-card" style={{ "--tally-accent": "var(--cr)" } as React.CSSProperties}><dd>{totals.down}</dd><dt>still falling in number</dt></div>
          <div className="glass tally-card" style={{ "--tally-accent": "var(--up)" } as React.CSSProperties}><dd>{totals.up}</dd><dt>going up, because someone stepped in</dt></div>
        </dl>
        <Link className="glass pill" href="/numbers">See all the numbers</Link>
      </section>

      <section className="fewest">
        <div className="wrap head">
          <h2>Fewest left</h2>
          <div className="row"><RandomButton slugs={animals.map((a) => a.slug)} /><Link className="solid" href="/animals">All {totals.animals} animals</Link></div>
        </div>
        <div className="shelf" tabIndex={0} role="group" aria-label="The animals with the fewest left">
          {cards.slice(0, 9).map((a) => <PhotoCard key={a.slug} a={a} />)}
        </div>
      </section>

      <HomeGlobe animals={cards} />

      <section className="wrap why">
        <h2>What is pushing them out</h2>
        <ul>
          {threats.map((t, i) => (
            <li key={t.id}>
              <Link href={`/threats#${t.id}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photo(faces[i])} alt="" loading="lazy" decoding="async" style={{ objectPosition: `${bySlug(faces[i])!.focal[0] * 100}% 30%` }} />
                <div><h3>{t.title}</h3><p>{t.text}</p><b>Affects {t.hit.length} of {totals.animals}</b></div>
              </Link>
            </li>
          ))}
        </ul>
        <Link className="glass pill" href="/threats">All the threats</Link>
      </section>

      <section className="wrap back">
        <div className="head"><h2>Some are coming back</h2><p className="lead">Guarded land, captive breeding and patient people have turned these four around.</p></div>
        <ChangeBars animals={comebacks.flatMap((s) => cards.filter((c) => c.slug === s))} />
        <Link className="solid" href="/help">What works, and how to help</Link>
      </section>
    </>
  );
}
