import type { Metadata } from "next";
import { Suspense } from "react";
import { PageTop } from "@/components/Cutout";
import { Explorer } from "@/components/Explorer";
import { bySlug, cards, toCard, totals } from "@/lib/animals";

export const metadata: Metadata = { title: "All animals", description: `Search and filter ${totals.animals} endangered animals.` };

export default function Animals() {
  return (
    <>
      <PageTop title="The animals" a={toCard(bySlug("grevys-zebra")!)}>
        <p className="lead">{totals.animals} species and subspecies, from the last few in the wild to the ones slipping away in plain sight.</p>
      </PageTop>
      <Suspense fallback={<div className="wrap explorer" />}><Explorer animals={cards} /></Suspense>
    </>
  );
}
