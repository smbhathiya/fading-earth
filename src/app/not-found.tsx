import Link from "next/link";
import { PageTop } from "@/components/Cutout";
import { bySlug, toCard } from "@/lib/animals";

export default function NotFound() {
  return (
    <PageTop title="This page has gone" a={toCard(bySlug("ring-tailed-lemur")!)}>
      <p className="lead">This page has faded away, but the animals are still here.</p>
      <Link className="solid" href="/animals">See them all</Link>
    </PageTop>
  );
}
