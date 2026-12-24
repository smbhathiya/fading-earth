import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AnimalStage } from "@/components/AnimalStage";
import { animals, bySlug, photoOf } from "@/data/animals";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => animals.map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const a = bySlug((await params).slug);
  return a ? { title: a.name, description: `${a.line} ${a.figure} ${a.figureNote}.` } : {};
}

export default async function AnimalPage({ params }: Props) {
  const a = bySlug((await params).slug);
  if (!a) notFound();
  const { second } = photoOf(a.slug);
  const next = animals[(animals.indexOf(a) + 1) % animals.length];

  return (
    <div style={{ "--accent": a.accent } as React.CSSProperties}>
      <AnimalStage slug={a.slug} />

      <section className="story wrap">
        <p className="story-line">{a.line}</p>
        <div>
          <h2>How it lives</h2>
          <p>{a.life}</p>
        </div>
      </section>

      <figure className="wide">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={second.src} width={second.width} height={second.height} alt={a.alt2} loading="lazy" />
        <figcaption className="wrap">
          Photo: <a href={second.page}>{second.author}</a>, {second.license}
        </figcaption>
      </figure>

      <section className="two wrap">
        <div>
          <h2>What is pushing it out</h2>
          <p>{a.threat}</p>
        </div>
        <div>
          <h2>What gives it a chance</h2>
          <p>{a.hope}</p>
        </div>
      </section>

      <p className="source wrap">
        Figures: <a href={a.wiki}>Wikipedia</a>, citing the sources listed there. Check the latest assessment on the{" "}
        <a href={`https://www.iucnredlist.org/search?query=${encodeURIComponent(a.latin)}`}>IUCN Red List</a>.
      </p>

      <Link href={`/animals/${next.slug}`} className="next">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/animals/${next.slug}-sm.webp`} alt="" loading="lazy" style={{ objectPosition: `${next.focal[0] * 100}% ${next.focal[1] * 100}%` }} />
        <span className="wrap">
          <small>Next animal</small>
          {next.name}
        </span>
      </Link>
    </div>
  );
}
