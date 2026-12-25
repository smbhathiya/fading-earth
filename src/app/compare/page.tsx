import type { Metadata } from "next";
import { Suspense } from "react";
import { Compare } from "@/components/Compare";
import { PageTop } from "@/components/Cutout";
import { bySlug, cards, toCard } from "@/lib/animals";

export const metadata: Metadata = {
  title: "Compare",
  description: "Put two or three endangered animals side by side.",
  alternates: { canonical: "/compare" },
  openGraph: {
    title: "Compare",
    description: "Put two or three endangered animals side by side.",
    url: "/compare",
  },
  twitter: {
    title: "Compare",
    description: "Put two or three endangered animals side by side.",
  },
};
export default function ComparePage() {
  return (
    <>
      <PageTop title="Side by side" a={toCard(bySlug("panamanian-golden-frog")!)}>
        <p className="lead">Pick any two or three animals and see how they stand.</p>
      </PageTop>
      <Suspense fallback={<div className="wrap compare" />}><Compare animals={cards} /></Suspense>
    </>
  );
}
