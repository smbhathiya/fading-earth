import Link from "next/link";
import { SITE } from "@/data/animals";

export function Header() {
  return (
    <header className="top">
      <Link href="/" className="brand">{SITE}</Link>
      <nav aria-label="Main">
        <Link href="/#all">Animals</Link>
        <Link href="/#numbers">Numbers</Link>
        <Link href="/#help">Help</Link>
      </nav>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="foot wrap">
      <p className="foot-name">{SITE}</p>
      <p>
        Population figures are estimates and change as new surveys come in. Each animal page links to its source.
      </p>
      <Link href="/credits">Photo credits and licences</Link>
    </footer>
  );
}
