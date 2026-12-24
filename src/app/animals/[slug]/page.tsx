import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PhotoCard } from "@/components/Bits";
import { ChangeBars } from "@/components/ChangeBars";
import { Globe } from "@/components/Globe";
import { ProfileHero } from "@/components/ProfileHero";
import { animals, bySlug, toCard } from "@/lib/animals";
import { photo } from "@/lib/site";
import { THREATS } from "@/lib/types";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => animals.map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const a = bySlug((await params).slug);
  return a ? { title: a.name, description: `${a.line} ${a.figure} ${a.figureNote}.`, openGraph: { images: [photo(a.slug)] } } : {};
}

export default async function AnimalPage({ params }: Props) {
  const a = bySlug((await params).slug);
  if (!a) notFound();
  const card = toCard(a);
  const range = [card];
  const { second } = a.photos;
  const at = animals.indexOf(a);
  const near = [animals.at(at - 1)!, animals[(at + 1) % animals.length]];

  // Animals that share the most with this one.
  const alike = animals
    .filter((b) => b !== a)
    .map((b) => ({ b, n: b.threats.filter((t) => a.threats.includes(t)).length + b.regions.filter((r) => a.regions.includes(r)).length * 2 + (b.group === a.group ? 1 : 0) }))
    .sort((x, y) => y.n - x.n)
    .slice(0, 4);

  return (
    <div style={{ "--accent": a.accent } as React.CSSProperties}>
      <ProfileHero a={card} alt={a.photos.hero.alt} />

      <section className="wrap story">
        <p className="story-line">{a.line}</p>
        <div><h2>How it lives</h2><p>{a.life}</p></div>
      </section>

      <section className="scene">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photo(a.slug, "-2")} width={second.width} height={second.height} alt={second.alt} loading="lazy" />
        <div className="wrap">
          <div className="glass"><h2>What is pushing it out</h2><p>{a.threat}</p>
            <ul className="tags">{a.threats.map((t) => <li key={t}><Link href={`/threats#${t}`}>{THREATS[t].title}</Link></li>)}</ul>
          </div>
          <div className="glass"><h2>What gives it a chance</h2><p>{a.hope}</p></div>
        </div>
        <p className="wrap credit">Photo: <a href={second.page}>{second.author}</a>, {second.license}</p>
      </section>

      <section className="wrap where">
        <Globe animals={range} selected={a.slug} label={`Globe turned to ${a.place}.`} />
        <div>
          <h2>Where it lives</h2>
          <p className="lead">{a.place}</p>
          <ul className="tags">{a.habitats.map((h) => <li key={h}><Link href={`/animals?q=${encodeURIComponent(h)}`}>{h}</Link></li>)}</ul>
          <p className="soft">The coloured points are a rough guide, not a survey map.</p>
          <Link className="glass pill" href="/map">See everyone on the map</Link>
        </div>
      </section>

      {a.change && (
        <section className="wrap one-change"><h2>{a.change.dir === "up" ? "The numbers are rising" : "The numbers are falling"}</h2><ChangeBars animals={[card]} /></section>
      )}

      <section className="wrap">
        <div className="head"><h2>In the same trouble</h2></div>
        <div className="cards four">{alike.map(({ b }) => <PhotoCard key={b.slug} a={toCard(b)} />)}</div>
      </section>

      <p className="wrap soft source">
        Figures: <a href={a.wiki}>Wikipedia</a> and the sources listed there. Check the latest assessment on the{" "}
        <a href={`https://www.iucnredlist.org/search?query=${encodeURIComponent(a.latin)}`}>IUCN Red List</a>. Main photo: <a href={a.photos.hero.page}>{a.photos.hero.author}</a>, {a.photos.hero.license}.
      </p>

      <nav className="wrap near" aria-label="More animals">
        {near.map((b, i) => (
          <Link key={b.slug} href={`/animals/${b.slug}`} rel={i ? "next" : "prev"}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo(b.slug)} alt="" loading="lazy" style={{ objectPosition: `${b.focal[0] * 100}% ${b.focal[1] * 100}%` }} />
            <span><small>{i ? "Next" : "Previous"}</small>{b.name}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
}
