import type { Metadata } from "next";
import { Suspense } from "react";
import { Explorer } from "@/components/Explorer";
import { cards, totals } from "@/lib/animals";

export const metadata: Metadata = { title: "All animals", description: `Search and filter ${totals.animals} endangered animals.` };

export default function Animals() {
  return (
    <>
      <header className="wrap page-top">
        <h1>The animals</h1>
        <p className="lead">{totals.animals} species and subspecies, from the last few in the wild to the ones slipping away in plain sight.</p>
      </header>
      <Suspense fallback={<div className="wrap explorer" />}><Explorer animals={cards} /></Suspense>
    </>
  );
}
