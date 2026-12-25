import type { Metadata, Viewport } from "next";
import { Mona_Sans } from "next/font/google";
import { BackToTop, Footer, Header, ScrollPill } from "@/components/Chrome";
import { LiquidGlass } from "@/components/LiquidGlass";
import { animals, totals } from "@/lib/animals";
import { SITE, SITE_URL } from "@/lib/site";
import "./globals.css";

const mona = Mona_Sans({ subsets: ["latin", "latin-ext"], axes: ["wdth"], variable: "--mona" });

const defaultTitle = `${SITE}: ${totals.animals} endangered animals`;
const defaultDescription = `${totals.animals} endangered animals, how many are left, what threatens them and what is keeping them alive.`;

export const metadata: Metadata = {
  // Set NEXT_PUBLIC_SITE_URL to the real address when the site goes online.
  metadataBase: new URL(SITE_URL),
  applicationName: SITE,
  title: { default: defaultTitle, template: `%s | ${SITE}` },
  description: defaultDescription,
  keywords: [
    "endangered animals",
    "critically endangered species",
    "wildlife conservation",
    "IUCN Red List",
    "biodiversity",
    "endangered wildlife map",
    SITE,
  ],
  alternates: { canonical: "/" },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "/",
    siteName: SITE,
    title: defaultTitle,
    description: defaultDescription,
    images: [
      {
        url: "/animals/sumatran-tiger.webp",
        width: 1600,
        height: 1067,
        alt: `Sumatran tiger — ${SITE}`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: defaultTitle,
    description: defaultDescription,
    images: ["/animals/sumatran-tiger.webp"],
  },
};
export const viewport: Viewport = { themeColor: "#eef4f3", colorScheme: "light", viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const entries = animals
    .map(({ slug, name, latin, group, place, figure }) => ({ slug, name, latin, group, place, figure }))
    .sort((a, b) => a.name.localeCompare(b.name));
  const websiteJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE,
    url: SITE_URL,
    description: defaultDescription,
    potentialAction: {
      "@type": "SearchAction",
      target: `${SITE_URL}/animals?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };
  return (
    <html lang="en" className={mona.variable} data-scroll-behavior="smooth">
      <body>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }} />
        <a className="skip" href="#main">Skip to content</a>
        <LiquidGlass />
        <ScrollPill />
        <BackToTop />
        <Header entries={entries} />
        <main id="main">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
