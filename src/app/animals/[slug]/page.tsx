import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PhotoCard } from "@/components/Bits";
import { ChangeBars } from "@/components/ChangeBars";
import { Cutout } from "@/components/Cutout";
import { Globe } from "@/components/Globe";
import { ProfileHero } from "@/components/ProfileHero";
import { animals, bySlug, toCard } from "@/lib/animals";
import { photo, SITE, SITE_URL } from "@/lib/site";
import { THREATS } from "@/lib/types";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => animals.map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const a = bySlug((await params).slug);
  if (!a) return {};
  const description = `${a.line} ${a.figure} ${a.figureNote}. ${a.status} in ${a.place}.`;
  const url = `/animals/${a.slug}`;
  const image = photo(a.slug);
  return {
    title: a.name,
    description,
    keywords: [a.name, a.latin, a.status, a.group, ...a.regions, "endangered species", SITE],
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      url,
      title: `${a.name} (${a.latin})`,
      description,
      images: [
        {
          url: image,
          width: a.photos.hero.width,
          height: a.photos.hero.height,
          alt: a.photos.hero.alt,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${a.name} (${a.latin})`,
      description,
      images: [image],
    },
  };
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

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Article",
        headline: `${a.name} (${a.latin})`,
        description: `${a.line} ${a.figure} ${a.figureNote}.`,
        image: `${SITE_URL}${photo(a.slug)}`,
        mainEntityOfPage: `${SITE_URL}/animals/${a.slug}`,
        about: {
          "@type": "Thing",
          name: a.name,
          alternateName: a.latin,
          sameAs: a.wiki,
        },
        publisher: {
          "@type": "Organization",
          name: SITE,
          url: SITE_URL,
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
          { "@type": "ListItem", position: 2, name: "Animals", item: `${SITE_URL}/animals` },
          { "@type": "ListItem", position: 3, name: a.name, item: `${SITE_URL}/animals/${a.slug}` },
        ],
      },
    ],
  };

  return (
    <div style={{ "--accent": a.accent } as React.CSSProperties}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <ProfileHero a={card} alt={a.photos.hero.alt} />

      <section className="wrap story">
        <p className="story-line">{a.line}</p>
        <div className="glass"><h2>How it lives</h2><p>{a.life}</p></div>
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
        <div className="glass">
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
        <a href={`https://www.iucnredlist.org/search?query=${encodeURIComponent(a.latin)}`}>IUCN Red List</a>. Photographers are named in the <Link href="/credits">photo credits</Link>.
      </p>

      <nav className="wrap near" aria-label="More animals">
        {near.map((b, i) => (
          <Link key={b.slug} href={`/animals/${b.slug}`} rel={i ? "next" : "prev"} style={{ "--accent": b.accent } as React.CSSProperties}>
            <Cutout a={toCard(b)} />
            <span><small>{i ? "Next" : "Previous"}</small>{b.name}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
}
