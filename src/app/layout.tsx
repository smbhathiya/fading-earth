import type { Metadata, Viewport } from "next";
import { Mona_Sans } from "next/font/google";
import { Footer, Header } from "@/components/Chrome";
import { animals, totals } from "@/lib/animals";
import { SITE } from "@/lib/site";
import "./globals.css";

const mona = Mona_Sans({ subsets: ["latin", "latin-ext"], axes: ["wdth"], variable: "--mona" });

export const metadata: Metadata = {
  title: { default: `${SITE}: ${totals.animals} endangered animals`, template: `%s | ${SITE}` },
  description: `${totals.animals} endangered animals, how many are left, what threatens them and what is keeping them alive.`,
};
export const viewport: Viewport = { themeColor: "#07090e", colorScheme: "dark", viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const entries = animals
    .map(({ slug, name, latin, group, place, figure }) => ({ slug, name, latin, group, place, figure }))
    .sort((a, b) => a.name.localeCompare(b.name));
  return (
    <html lang="en" className={mona.variable} data-scroll-behavior="smooth">
      <body>
        <a className="skip" href="#main">Skip to content</a>
        <Header entries={entries} />
        <main id="main">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
