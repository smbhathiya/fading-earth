import Link from "next/link";

export default function NotFound() {
  return (
    <section className="wrap page-top page-empty">
      <h1>This page has gone</h1>
      <p className="lead">This page has faded away, but the animals are still here.</p>
      <Link className="solid" href="/animals">See them all</Link>
    </section>
  );
}
