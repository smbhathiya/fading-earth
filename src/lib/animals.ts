import "server-only";
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { GROUPS, REGIONS, STATUSES, THREATS, TRENDS, type Animal, type AnimalCard } from "./types";

/**
 * Every file in content/animals becomes an animal on the site.
 * To add one, see "Adding an animal" in the README. No code changes are needed.
 */
const folder = join(process.cwd(), "content", "animals");

function check(slug: string, a: Omit<Animal, "slug">) {
  const wrong: string[] = [];
  const need = (ok: unknown, what: string) => ok || wrong.push(what);
  for (const k of ["name", "latin", "figure", "figureNote", "place", "size", "sizeLabel", "line", "life", "threat", "hope", "wiki"] as const)
    need(typeof a[k] === "string" && a[k].length, `"${k}" is missing`);
  need(GROUPS.includes(a.group), `"group" must be one of ${GROUPS.join(", ")}`);
  need(STATUSES.includes(a.status), `"status" must be one of ${STATUSES.join(", ")}`);
  need(a.trend in TRENDS, `"trend" must be one of ${Object.keys(TRENDS).join(", ")}`);
  need(a.count === null || typeof a.count === "number", `"count" must be a number or null`);
  need(a.regions?.length && a.regions.every((r) => REGIONS.includes(r)), `"regions" must come from ${REGIONS.join(", ")}`);
  need(a.threats?.length && a.threats.every((t) => t in THREATS), `"threats" must come from ${Object.keys(THREATS).join(", ")}`);
  need(a.range?.length && a.range.every((r) => r.length === 3), `"range" needs at least one [latitude, longitude, km]`);
  need(/^#[0-9a-f]{6}$/i.test(a.accent ?? ""), `"accent" must be a colour such as #e0a13e`);
  need(a.photos?.hero?.alt && a.photos?.second?.alt, `both photos need "alt" text`);
  need(a.photos?.hero?.cut, `run "pnpm run photos" for this animal first`);
  for (const size of ["", "-2", "-cut", "-cut-sm", "-dot"])
    need(existsSync(join(process.cwd(), "public", "animals", `${slug}${size}.webp`)), `photo ${slug}${size}.webp is missing`);
  if (wrong.length) throw new Error(`content/animals/${slug}.json:\n  - ${wrong.join("\n  - ")}`);
}

/** Read once, when the server starts. After changing a content file or a photo, restart `pnpm dev`. */
function read(): Animal[] {
  const all = readdirSync(folder)
    .filter((f) => f.endsWith(".json"))
    .map((file) => {
      const slug = file.slice(0, -5);
      const raw = JSON.parse(readFileSync(join(folder, file), "utf8"));
      check(slug, raw);
      const { hero } = raw.photos;
      return { ...raw, slug, short: raw.short ?? raw.name, focal: hero.focal, aspect: hero.cut[0] / hero.cut[1], grounded: hero.grounded } as Animal;
    });
  // Fewest left first. Animals without a reliable count come last.
  return all.sort((a, b) => (a.count ?? Infinity) - (b.count ?? Infinity) || a.name.localeCompare(b.name));
}

export const animals = read();
export const bySlug = (slug: string) => animals.find((a) => a.slug === slug);
export const featured = animals.filter((a) => a.featured).sort((a, b) => a.featured! - b.featured!);

export const toCard = ({ featured: _f, life: _l, threat: _t, hope: _h, wiki: _w, photos: _p, ...card }: Animal): AnimalCard => card;
export const cards = animals.map(toCard);

const count = (test: (a: Animal) => boolean) => animals.filter(test).length;
export const totals = {
  animals: animals.length,
  critical: count((a) => a.status === "Critically Endangered"),
  endangered: count((a) => a.status === "Endangered"),
  up: count((a) => a.trend === "up"),
  down: count((a) => a.trend === "down"),
  under1000: count((a) => a.count !== null && a.count < 1000),
  uncounted: count((a) => a.count === null),
};
