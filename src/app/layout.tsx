import type { Metadata, Viewport } from "next";
import { Funnel_Display, Funnel_Sans } from "next/font/google";
import { Footer, Header } from "@/components/Chrome";
import { SITE } from "@/data/animals";
import "./globals.css";

const display = Funnel_Display({ subsets: ["latin"], variable: "--display" });
const sans = Funnel_Sans({ subsets: ["latin"], variable: "--sans" });

export const metadata: Metadata = {
  title: { default: `${SITE}: ten endangered animals`, template: `%s | ${SITE}` },
  description: "Ten endangered animals, how many are left, what threatens them and what is keeping them alive.",
};
export const viewport: Viewport = { themeColor: "#0a0e0c", colorScheme: "dark", viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable}`} data-scroll-behavior="smooth">
      <body>
        <a className="skip" href="#main">Skip to content</a>
        <Header />
        <main id="main">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
