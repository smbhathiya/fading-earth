import type { Metadata } from "next";
import { Suspense } from "react";
import { Compare } from "@/components/Compare";
import { cards } from "@/lib/animals";

export const metadata: Metadata = { title: "Compare", description: "Put two or three endangered animals side by side." };
export default function ComparePage() {
  return (
    <>
      <header className="wrap page-top"><h1>Side by side</h1><p className="lead">Pick any two or three animals and see how they stand.</p></header>
      <Suspense fallback={<div className="wrap compare" />}><Compare animals={cards} /></Suspense>
    </>
  );
}
