import Link from "next/link";

export default function NotFound() {
  return (
    <section className="credits wrap">
      <h1>This page has gone</h1>
      <p>The ten animals are still here. <Link href="/">See them all</Link>.</p>
    </section>
  );
}
