import type { Metadata } from "next";
import Link from "next/link";
import { PageTop } from "@/components/Cutout";
import { animals, bySlug, toCard, totals } from "@/lib/animals";
import { photo } from "@/lib/site";
import { THREATS, type Threat } from "@/lib/types";

export const metadata: Metadata = {
  title: "Threats",
  description: "What is pushing endangered animals out, and which animals each threat affects.",
  alternates: { canonical: "/threats" },
  openGraph: {
    title: "Threats",
    description: "What is pushing endangered animals out, and which animals each threat affects.",
    url: "/threats",
  },
  twitter: {
    title: "Threats",
    description: "What is pushing endangered animals out, and which animals each threat affects.",
  },
};

/** Preferred photo for each threat. Any left out falls back to an animal it affects. */
const COVERS: Partial<Record<Threat, string>> = {
  habitat: "sumatran-orangutan", hunting: "black-rhino", trade: "hawksbill-turtle", people: "asian-elephant", disease: "tasmanian-devil",
  fishing: "great-hammerhead", climate: "african-penguin", invasive: "kakapo", ships: "blue-whale", poison: "california-condor",
};

export default function Threats() {
  const used = new Set<string>();
  const list = (Object.keys(THREATS) as Threat[])
    .map((id) => ({ id, ...THREATS[id], hit: animals.filter((a) => a.threats.includes(id)) }))
    .filter((t) => t.hit.length)
    .sort((a, b) => b.hit.length - a.hit.length)
    .map((t) => {
      const face = t.hit.find((a) => a.slug === COVERS[t.id]) ?? t.hit.find((a) => a.threats[0] === t.id && !used.has(a.slug)) ?? t.hit.find((a) => !used.has(a.slug)) ?? t.hit[0];
      used.add(face.slug);
      return { ...t, face };
    });
  return (
    <>
      <PageTop title="The threats" a={toCard(bySlug("red-wolf")!)}>
        <p className="lead">Nearly all of them come back to us. That also means nearly all of them can be stopped.</p>
      </PageTop>
      <ol className="wrap threats">
        {list.map((t) => (
          <li key={t.id} id={t.id} style={{ "--accent": t.face.accent } as React.CSSProperties}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo(t.face.slug, "-2")} alt={t.face.photos.second.alt} width={t.face.photos.second.width} height={t.face.photos.second.height} loading="lazy" />
            <div className="glass">
              <h2>{t.title}</h2>
              <p>{t.text}</p>
              <p className="soft">Affects {t.hit.length} of {totals.animals} animals here</p>
              <ul className="faces">
                {t.hit.map((a) => (
                  <li key={a.slug}><Link href={`/animals/${a.slug}`} title={a.name} aria-label={a.name}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={photo(a.slug, "-dot")} alt="" width={44} height={44} loading="lazy" />
                  </Link></li>
                ))}
              </ul>
            </div>
          </li>
        ))}
      </ol>
    </>
  );
}
