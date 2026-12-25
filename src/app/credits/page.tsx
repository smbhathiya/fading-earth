import type { Metadata } from "next";
import Image from "next/image";
import { PageTop } from "@/components/Cutout";
import { animals, bySlug, toCard } from "@/lib/animals";
import { photo } from "@/lib/site";

export const metadata: Metadata = {
  title: "Photo credits",
  description: "Wikimedia Commons licences, photographers and sources for every photograph on the site.",
  alternates: { canonical: "/credits" },
  openGraph: {
    title: "Photo credits",
    description: "Wikimedia Commons licences, photographers and sources for every photograph on the site.",
    url: "/credits",
  },
  twitter: {
    title: "Photo credits",
    description: "Wikimedia Commons licences, photographers and sources for every photograph on the site.",
  },
};

export default function Credits() {
  return (
    <>
      <PageTop title="Photo credits" a={toCard(bySlug("kakapo")!)}>
      <p className="lead">The photographs listed here come from Wikimedia Commons under the licence shown. They were resized and cropped for this site. Changed versions of ShareAlike photos stay under the same licence. The animals shown on plain colour are separate pictures and are not part of this list.</p>
      <p className="soft">The land outline on the globe comes from Natural Earth, which is in the public domain.</p>
      </PageTop>
      <section className="wrap credits">
      <ul>
        {[...animals].sort((a, b) => a.name.localeCompare(b.name)).flatMap((a) =>
          ([["", a.photos.hero], ["-2", a.photos.second]] as const).map(([size, p]) => (
            <li key={a.slug + size}>
              <Image src={photo(a.slug, size)} alt="" width={p.width} height={p.height} sizes="(max-width: 700px) 45vw, 20rem" />
              <p><b>{a.name}</b><a href={p.page}>{p.title}</a><span>{p.author}</span>{p.licenseUrl ? <a href={p.licenseUrl}>{p.license}</a> : <span>{p.license}</span>}</p>
            </li>
          )),
        )}
      </ul>
      </section>
    </>
  );
}
