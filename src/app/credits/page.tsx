import type { Metadata } from "next";
import { animals, photoOf } from "@/data/animals";

export const metadata: Metadata = { title: "Photo credits" };

export default function Credits() {
  return (
    <section className="credits wrap">
      <h1>Photo credits</h1>
      <p>Every photograph is real and comes from Wikimedia Commons under the licence shown. Photos were resized, cropped and darkened for this site.</p>
      <ul>
        {animals.flatMap((a) => {
          const p = photoOf(a.slug);
          return [p.hero, p.second].map((x) => (
            <li key={x.src}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={x === p.hero ? `/animals/${a.slug}-sm.webp` : x.src} alt="" width={x.width} height={x.height} loading="lazy" />
              <p>
                <b>{a.name}</b>
                <a href={x.page}>{x.title}</a>
                <span>{x.author}</span>
                {x.licenseUrl ? <a href={x.licenseUrl}>{x.license}</a> : <span>{x.license}</span>}
              </p>
            </li>
          ));
        })}
      </ul>
    </section>
  );
}
