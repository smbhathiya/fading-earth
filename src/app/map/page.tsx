import type { Metadata } from "next";
import { MapView } from "@/components/MapView";
import { cards } from "@/lib/animals";

export const metadata: Metadata = {
  title: "Map",
  description: "A 3D globe showing roughly where each endangered animal still lives.",
  alternates: { canonical: "/map" },
  openGraph: {
    title: "Map",
    description: "A 3D globe showing roughly where each endangered animal still lives.",
    url: "/map",
  },
  twitter: {
    title: "Map",
    description: "A 3D globe showing roughly where each endangered animal still lives.",
  },
};
export default function Map() {
  return <MapView animals={cards} />;
}
