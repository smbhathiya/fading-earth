import Link from "next/link";
import { Dots } from "@/components/Dots";
import { HomeStage } from "@/components/HomeStage";
import { Ring } from "@/components/Ring";

const threats = [
  { title: "Losing the forest", text: "Plantations, farms and roads cut habitat into pieces too small to live in.", slugs: [["sumatran-orangutan", "Sumatran orangutan"], ["red-panda", "Red panda"], ["sumatran-tiger", "Sumatran tiger"]] },
  { title: "Killed for a body part", text: "Horn, ivory, skin and shell still sell, even where the trade is illegal.", slugs: [["black-rhino", "Black rhino"], ["forest-elephant", "African forest elephant"], ["hawksbill-turtle", "Hawksbill turtle"]] },
  { title: "Disease from us", text: "Dogs carry rabies to wolves. People can pass infections to gorillas.", slugs: [["ethiopian-wolf", "Ethiopian wolf"], ["mountain-gorilla", "Mountain gorilla"]] },
  { title: "Caught in our traffic", text: "Shipping lanes run straight through the places whales come to feed.", slugs: [["blue-whale", "Blue whale"]] },
];

const recoveries = [
  { slug: "amur-leopard", name: "Amur leopard", from: "19 to 26", fromYear: "2007", to: "About 130", toYear: "2023", low: 26, high: 130 },
  { slug: "mountain-gorilla", name: "Mountain gorilla, Virunga", from: "254", fromYear: "1981", to: "480", toYear: "2010", low: 254, high: 480 },
  { slug: "black-rhino", name: "Black rhino", from: "Under 2,500", fromYear: "Early 1990s", to: "About 5,500", toYear: "2009", low: 2500, high: 5500 },
];

export default function Home() {
  return (
    <>
      <HomeStage />
      <Dots />
      <Ring />

      <section className="threats wrap">
        <h2>Four reasons they are running out</h2>
        <dl>
          {threats.map((t) => (
            <div key={t.title}>
              <dt>{t.title}</dt>
              <dd>
                <p>{t.text}</p>
                <p className="faces">
                  {t.slugs.map(([slug, name]) => (
                    <Link key={slug} href={`/animals/${slug}`}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={`/animals/${slug}-dot.webp`} alt="" width={32} height={32} loading="lazy" />
                      {name}
                    </Link>
                  ))}
                </p>
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="recovery">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/animals/mountain-gorilla-2.webp" alt="" loading="lazy" />
        <div className="wrap">
          <h2>Protection works</h2>
          <p className="lead">Where people guarded the land and stopped the killing, numbers rose.</p>
          <ul>
            {recoveries.map((r) => (
              <li key={r.slug} className="css-glass">
                <h3>{r.name}</h3>
                <p><span>{r.fromYear}</span><i style={{ width: `${(r.low / r.high) * 100}%` }} /><b>{r.from}</b></p>
                <p><span>{r.toYear}</span><i className="up" style={{ width: "100%" }} /><b>{r.to}</b></p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="help wrap" id="help">
        <h2>What you can do from here</h2>
        <ul>
          <li><h3>Fund the people on the ground</h3><p>Rangers, vets and survey teams do the daily work. Groups such as <a href="https://www.worldwildlife.org">WWF</a>, <a href="https://www.savetherhino.org">Save the Rhino</a> and the <a href="https://gorillafund.org">Dian Fossey Gorilla Fund</a> pay for it.</p></li>
          <li><h3>Leave wildlife products behind</h3><p>Never buy ivory, tortoiseshell, skins or horn, including items sold as old or antique.</p></li>
          <li><h3>Check the palm oil</h3><p>Look for certified sustainable palm oil on food and soap. It protects the same forests tigers and orangutans need.</p></li>
          <li><h3>Watch from a distance</h3><p>Choose tours that limit group size and keep well back. Skip anywhere that offers cuddles or selfies.</p></li>
        </ul>
      </section>
    </>
  );
}
