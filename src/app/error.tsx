"use client";

import Link from "next/link";

export default function Problem({ retry }: { error: Error; retry: () => void }) {
  return (
    <section className="wrap page-top page-empty">
      <h1>Something broke</h1>
      <p className="lead">This page could not be shown. Trying again usually fixes it.</p>
      <div className="row"><button className="solid" onClick={retry}>Try again</button><Link className="glass pill" href="/animals">See all animals</Link></div>
    </section>
  );
}
