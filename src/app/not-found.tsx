import Link from "next/link";

export default function NotFound() {
  return (
    <section className="wrap page-top page-empty">
      <h1>This page has gone</h1>
      <p className="lead">This page has gone, but the animals are still in Wild Atlas.</p>
      <Link className="solid" href="/animals">See them all</Link>
    </section>
  );
}
