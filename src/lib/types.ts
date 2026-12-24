export const GROUPS = ["Mammal", "Bird", "Reptile", "Amphibian", "Fish"] as const;
export const REGIONS = ["Africa", "Asia", "North America", "South America", "Europe", "Oceania", "Oceans"] as const;
export const STATUSES = ["Critically Endangered", "Endangered"] as const;
export const TRENDS = { up: "Going up", steady: "Holding steady", down: "Falling", unknown: "Not known" } as const;

export const THREATS = {
  habitat: { title: "Losing their home", text: "Farms, plantations, logging and towns replace wild land, or cut it into pieces too small to live in." },
  hunting: { title: "Hunting and snares", text: "Some are shot or trapped for meat or as pests. Many more are caught in snares set for something else." },
  trade: { title: "Illegal trade", text: "Horn, ivory, skin, shell and live pets still sell, even where buying them is a crime." },
  people: { title: "Roads and conflict", text: "Roads, power lines and fences cut across old routes. Where animals and people meet, both can be hurt." },
  disease: { title: "Disease", text: "Rabies, plague, fungus and flu can empty a small population in a single season." },
  fishing: { title: "Fishing", text: "Nets and hooks take animals nobody meant to catch, and empty the sea of what they eat." },
  climate: { title: "A changing climate", text: "Warmer seas, longer droughts and rising water change where food and shelter can be found." },
  invasive: { title: "Introduced species", text: "Cats, rats, stoats and farmed fish arrive with people and eat animals that never learned to hide." },
  ships: { title: "Ships", text: "Shipping lanes run through feeding grounds. Collisions kill, and engine noise drowns out calls." },
  poison: { title: "Poison", text: "Lead from bullets and other toxins pass up the food chain to the animals that eat last." },
} as const;

export type Threat = keyof typeof THREATS;
export type Trend = keyof typeof TRENDS;

export type Change = {
  dir: "up" | "down";
  from: string;
  fromYear: string;
  to: string;
  toYear: string;
  /** The smaller and larger of the two figures, for drawing. */
  low: number;
  high: number;
};

/** What the browser needs for lists, search, the map and comparisons. */
export type AnimalCard = {
  slug: string;
  name: string;
  short: string;
  latin: string;
  group: (typeof GROUPS)[number];
  status: (typeof STATUSES)[number];
  figure: string;
  figureNote: string;
  /** One number for sorting and charts. null when nobody has a reliable count. */
  count: number | null;
  trend: Trend;
  change?: Change;
  place: string;
  regions: (typeof REGIONS)[number][];
  habitats: string[];
  threats: Threat[];
  /** Rough areas on the globe: latitude, longitude, radius in km. */
  range: [number, number, number][];
  sea?: boolean;
  size: string;
  sizeLabel: string;
  line: string;
  accent: string;
  focal: [number, number];
  /** Width divided by height of the cut-out animal. */
  aspect: number;
  /** True when the photo ends partway down the body, so it should rise from the bottom of the screen. */
  grounded: boolean;
};

export type Photo = {
  alt: string;
  author: string;
  license: string;
  licenseUrl: string | null;
  page: string;
  title: string;
  width: number;
  height: number;
};

export type Animal = AnimalCard & {
  featured?: number;
  life: string;
  threat: string;
  hope: string;
  wiki: string;
  photos: { hero: Photo & { focal: [number, number]; cut: [number, number]; grounded: boolean }; second: Photo };
};
