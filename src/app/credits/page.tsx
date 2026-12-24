import type { Metadata } from "next";
import { animals } from "@/lib/animals";
import { photo } from "@/lib/site";

export const metadata: Metadata = { title: "Photo credits" };

export default function Credits() {
  return (
    <section className="wrap page-top credits">
      <h1>Photo credits</h1>
      <p className="lead">Every photograph is real and comes from Wikimedia Commons under the licence shown. Photos were resized, cropped and, in places, cut out from their background for this site. Changed versions of ShareAlike photos stay under the same licence.</p>
      <p className="soft">The land outline on the globe comes from Natural Earth, which is in the public domain.</p>
      <ul>
        {[...animals].sort((a, b) => a.name.localeCompare(b.name)).flatMap((a) =>
          ([["-sm", a.photos.hero], ["-2", a.photos.second]] as const).map(([size, p]) => (
            <li key={a.slug + size}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photo(a.slug, size)} alt="" width={p.width} height={p.height} loading="lazy" />
              <p><b>{a.name}</b><a href={p.page}>{p.title}</a><span>{p.author}</span>{p.licenseUrl ? <a href={p.licenseUrl}>{p.license}</a> : <span>{p.license}</span>}</p>
            </li>
          )),
        )}
      </ul>
    </section>
  );
}
