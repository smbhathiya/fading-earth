import type { Metadata } from "next";
import { ChangeBars } from "@/components/ChangeBars";
import { PageTop } from "@/components/Cutout";
import { bySlug, cards, toCard } from "@/lib/animals";

export const metadata: Metadata = {
  title: "How to help",
  description: "What has worked for endangered animals, and what you can do from home.",
  alternates: { canonical: "/help" },
  openGraph: {
    title: "How to help",
    description: "What has worked for endangered animals, and what you can do from home.",
    url: "/help",
  },
  twitter: {
    title: "How to help",
    description: "What has worked for endangered animals, and what you can do from home.",
  },
};

const acts = [
  ["Leave wildlife products behind", "Never buy ivory, tortoiseshell, skins or horn, including items sold as old or antique."],
  ["Check the palm oil", "Look for certified sustainable palm oil on food and soap. It protects the same forests tigers, orangutans and tapirs need."],
  ["Choose fish with care", "Look for a sustainable fishing label. Nets and long lines catch sharks, turtles and penguins along with dinner."],
  ["Keep your distance", "Pick tours that limit group size and stay well back. Skip anywhere that offers cuddles or selfies."],
  ["Skip the cute pet videos", "Clips of lemurs or monkeys kept at home make people want one, and that feeds the trade."],
];
const groups = [
  ["WWF", "https://www.worldwildlife.org", "Habitat and species work worldwide"],
  ["Save the Rhino", "https://www.savetherhino.org", "Rhino rangers and reserves"],
  ["Dian Fossey Gorilla Fund", "https://gorillafund.org", "Daily protection for mountain gorillas"],
  ["Kākāpō Recovery", "https://www.doc.govt.nz/kakapo-recovery", "Run by New Zealand's Department of Conservation"],
  ["Sahara Conservation", "https://saharaconservation.org", "Bringing addax back to the desert"],
  ["IUCN Red List", "https://www.iucnredlist.org", "The science behind every status on this site"],
];

export default function Help() {
  return (
    <>
      <PageTop title="It is not too late" a={toCard(bySlug("mountain-gorilla")!)}>
        <p className="lead">Every animal below was close to gone. People turned it around, usually with simple things done for a long time.</p>
      </PageTop>
      <section className="wrap"><ChangeBars animals={cards.filter((c) => c.change?.dir === "up")} /></section>
      <section className="wrap acts">
        <h2>What you can do from home</h2>
        <ul>{acts.map(([t, d]) => <li key={t} className="glass"><h3>{t}</h3><p>{d}</p></li>)}</ul>
      </section>
      <section className="wrap groups">
        <div><h2>Fund the people on the ground</h2><p className="lead">Rangers, vets and survey teams do the daily work. These groups support them.</p></div>
        <ul>{groups.map(([n, h, d]) => <li key={n}><a href={h}><b>{n}</b><span>{d}</span></a></li>)}</ul>
      </section>
    </>
  );
}
