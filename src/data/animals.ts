import photos from "./photos.json";

export const SITE = "Still Here";

export type Photo = {
  src: string;
  width: number;
  height: number;
  author: string;
  license: string;
  licenseUrl: string | null;
  page: string;
  title: string;
};

export type Animal = {
  slug: string;
  name: string;
  latin: string;
  status: "Critically Endangered" | "Endangered";
  /** Headline figure, and what exactly it counts. */
  figure: string;
  figureNote: string;
  /** Number of dots to draw, for animals with a count small enough to show one by one. */
  dots?: number;
  place: string;
  size: string;
  sizeLabel: string;
  line: string;
  life: string;
  threat: string;
  hope: string;
  accent: string;
  /** Where the face sits in the photo, 0 to 1 from the top left. */
  focal: [number, number];
  /** Side of the screen the text goes on. */
  side: "left" | "right";
  zoom: number;
  /** Lets a photo with a soft edge slide further aside to clear the text. */
  bleed?: number;
  alt: string;
  alt2: string;
  wiki: string;
};

/** Ordered from the fewest animals left to the most. Species without a reliable count come last. */
export const animals: Animal[] = [
  {
    slug: "amur-leopard",
    name: "Amur leopard",
    latin: "Panthera pardus orientalis",
    status: "Critically Endangered",
    figure: "About 130",
    figureNote: "adults and sub-adults in the wild, 2023",
    dots: 130,
    place: "Russian Far East and northeast China",
    size: "32 to 48 kg",
    sizeLabel: "Adult male",
    line: "A leopard built for snow, living along a single stretch of border.",
    life: "Most leopards live in heat. This one lives through long northern winters, in the temperate forest where Russia meets China. It hunts alone, mostly deer, and carries a paler, thicker coat than its African relatives.",
    threat:
      "Poaching, both of the leopards and of the deer they eat, along with logging and forest fires. With so few animals left, inbreeding is a danger of its own.",
    hope: "In 2007 only 19 to 26 were thought to survive. Protected land on both sides of the border has helped the count rise about fivefold since then.",
    accent: "#e9b368",
    focal: [0.32, 0.45],
    side: "right",
    zoom: 1.08,
    alt: "Amur leopard in profile, face lit from the side against dark forest",
    alt2: "Amur leopard looking out from shade, half its face in sunlight",
    wiki: "https://en.wikipedia.org/wiki/Amur_leopard",
  },
  {
    slug: "ethiopian-wolf",
    name: "Ethiopian wolf",
    latin: "Canis simensis",
    status: "Endangered",
    figure: "360 to 440",
    figureNote: "adults in the wild, 2011",
    dots: 400,
    place: "Highlands of Ethiopia",
    size: "14 to 19 kg",
    sizeLabel: "Adult male",
    line: "The rarest wild dog on Earth, found only on a few mountaintops.",
    life: "It lives above 3,000 metres on cold, open moorland. Packs share a territory and raise pups together, yet each wolf goes off alone to hunt the rodents that make up most of its food.",
    threat:
      "Farms and livestock keep moving uphill, and there is nowhere higher to go. Domestic dogs bring rabies and distemper, which can wipe out most of a pack in weeks.",
    hope: "More than half of all Ethiopian wolves live in the Bale Mountains. Packs there recovered within about a decade of a severe rabies outbreak.",
    accent: "#e08a4c",
    focal: [0.59, 0.35],
    side: "left",
    zoom: 1.12,
    alt: "Ethiopian wolf resting among pale highland shrubs, ears raised",
    alt2: "Ethiopian wolf walking across the Sanetti Plateau",
    wiki: "https://en.wikipedia.org/wiki/Ethiopian_wolf",
  },
  {
    slug: "sumatran-tiger",
    name: "Sumatran tiger",
    latin: "Panthera tigris sondaica",
    status: "Critically Endangered",
    figure: "About 618",
    figureNote: "in the wild, give or take 290, 2017",
    dots: 618,
    place: "Sumatra, Indonesia",
    size: "100 to 140 kg",
    sizeLabel: "Adult male",
    line: "The last of Indonesia's island tigers.",
    life: "Among the smallest of living tigers, with stripes set close together for dense forest. It ranges from coastal lowlands to mountains above 3,000 metres.",
    threat:
      "Forest cleared for plantations splits tigers into small, separate groups. Snares and the illegal trade in skins and bones take many of the rest.",
    hope: "The tigers of Bali and Java are already extinct. On Sumatra, national parks such as Kerinci Seblat still hold breeding tigers, and they are the reason this one remains.",
    accent: "#f0913d",
    focal: [0.44, 0.42],
    side: "right",
    zoom: 1.15,
    alt: "Sumatran tiger facing the camera through green bamboo",
    alt2: "Sumatran tiger walking along a rock ledge",
    wiki: "https://en.wikipedia.org/wiki/Sumatran_tiger",
  },
  {
    slug: "mountain-gorilla",
    name: "Mountain gorilla",
    latin: "Gorilla beringei beringei",
    status: "Endangered",
    figure: "1,063",
    figureNote: "estimated in the wild, 2019",
    dots: 1063,
    place: "Uganda, Rwanda and DR Congo",
    size: "120 to 191 kg",
    sizeLabel: "Adult male",
    line: "One of the few great apes whose numbers are going up.",
    life: "Families live in misty forest on the slopes of old volcanoes, usually led by one silverback. They spend much of the day eating leaves, stems and roots.",
    threat:
      "Snares set for other animals, diseases caught from people, and the pressure of farms and conflict around a very small area of forest.",
    hope: "The Virunga population fell to 254 in 1981 and had reached 480 by 2010. Rangers, vets and carefully limited tourism made the difference.",
    accent: "#a8c46a",
    focal: [0.48, 0.42],
    side: "left",
    zoom: 1.2,
    alt: "Mountain gorilla holding leaves to its mouth, surrounded by vines",
    alt2: "Close portrait of a female mountain gorilla eating a root",
    wiki: "https://en.wikipedia.org/wiki/Mountain_gorilla",
  },
  {
    slug: "black-rhino",
    name: "Black rhino",
    latin: "Diceros bicornis",
    status: "Critically Endangered",
    figure: "3,142",
    figureNote: "mature adults in the wild, IUCN estimate",
    dots: 3142,
    place: "Eastern and southern Africa",
    size: "800 to 1,400 kg",
    sizeLabel: "Adult",
    line: "Hunted from 70,000 to under 2,500 within a human lifetime.",
    life: "A browser rather than a grazer, it uses a hooked upper lip to pull leaves and twigs from bushes. For all its weight it can run at up to 55 km/h.",
    threat:
      "Poaching for horn, which is made of keratin, the same material as fingernails. One subspecies, the western black rhino, is already gone.",
    hope: "Guarded reserves and moving rhinos to safer ground have brought numbers back up from the low point of the early 1990s.",
    accent: "#c9a58a",
    focal: [0.56, 0.36],
    side: "right",
    zoom: 1.12,
    bleed: 0.14,
    alt: "Female black rhino standing in long green grass, facing the camera",
    alt2: "Black rhino walking in profile in Etosha, Namibia",
    wiki: "https://en.wikipedia.org/wiki/Black_rhinoceros",
  },
  {
    slug: "red-panda",
    name: "Red panda",
    latin: "Ailurus fulgens",
    status: "Endangered",
    figure: "About 10,000",
    figureNote: "in the wild, and falling",
    place: "Eastern Himalayas and southwest China",
    size: "3 to 15 kg",
    sizeLabel: "Adult",
    line: "Not a bear and not a raccoon. It has a family all to itself.",
    life: "It spends most of its life in trees, in cool mountain forest with bamboo underneath. Bamboo is nearly all it eats, and the long tail helps with balance and warmth.",
    threat:
      "Forest is being cut into patches too small to live in. Snares, dogs and the illegal pet and fur trades add to the losses.",
    hope: "In Nepal, community groups monitor and protect the forests red pandas use, many of which lie outside national parks.",
    accent: "#ef7f45",
    focal: [0.66, 0.32],
    side: "left",
    zoom: 1.04,
    alt: "Red panda standing on a sloping branch",
    alt2: "Two red panda cubs climbing a mossy tree",
    wiki: "https://en.wikipedia.org/wiki/Red_panda",
  },
  {
    slug: "blue-whale",
    name: "Blue whale",
    latin: "Balaenoptera musculus",
    status: "Endangered",
    figure: "5,000 to 15,000",
    figureNote: "mature adults, 2018",
    place: "Most of the world's oceans",
    size: "Up to 30 m",
    sizeLabel: "Length",
    line: "The largest animal known to have lived, nearly lost to whaling.",
    life: "It feeds almost entirely on krill, taking in huge mouthfuls of water and straining them through baleen. Its low calls can travel great distances underwater.",
    threat:
      "Ships strike whales where shipping lanes cross feeding grounds. Ocean noise, pollution and warming seas make feeding and calling harder.",
    hope: "Hunting blue whales was banned in 1966. Slower ships and adjusted shipping lanes are now being used to cut collisions.",
    accent: "#7fb6cf",
    focal: [0.4, 0.5],
    side: "right",
    zoom: 1.04,
    alt: "Blue whale at the surface seen from the air, its spout drifting",
    alt2: "Two blue whales surfacing side by side in bright blue water",
    wiki: "https://en.wikipedia.org/wiki/Blue_whale",
  },
  {
    slug: "sumatran-orangutan",
    name: "Sumatran orangutan",
    latin: "Pongo abelii",
    status: "Critically Endangered",
    figure: "About 13,800",
    figureNote: "in the wild, 2017",
    place: "Northern Sumatra, Indonesia",
    size: "50 to 90 kg",
    sizeLabel: "Adult male",
    line: "A tree-dweller running out of trees.",
    life: "It rarely comes to the ground, travelling through the canopy and building a fresh nest of branches to sleep in. Young stay with their mothers for years, learning what to eat and where.",
    threat:
      "Rainforest cleared for palm oil, roads and logging. Mothers are killed so that infants can be sold as pets.",
    hope: "Rescued orangutans have been returned to the wild and have begun to breed there. Most of the species still depends on the forests of Aceh.",
    accent: "#d9743c",
    focal: [0.48, 0.45],
    side: "left",
    zoom: 1.04,
    alt: "Adult male Sumatran orangutan with wide cheek pads",
    alt2: "Orangutan and infant swinging through the canopy in Sumatra",
    wiki: "https://en.wikipedia.org/wiki/Sumatran_orangutan",
  },
  {
    slug: "forest-elephant",
    name: "African forest elephant",
    latin: "Loxodonta cyclotis",
    status: "Critically Endangered",
    figure: "Down 86%",
    figureNote: "in central Africa over 31 years",
    place: "Rainforests of central and west Africa",
    size: "2.4 to 3 m",
    sizeLabel: "Male, at the shoulder",
    line: "The gardener of the Congo rainforest.",
    life: "Smaller than its savanna relative, with straighter tusks and rounder ears. It eats fruit and carries the seeds for kilometres, planting the next generation of trees as it walks.",
    threat:
      "Ivory poaching above all, helped by new logging roads into forest that was once hard to reach. Females have calves slowly, so losses take decades to replace.",
    hope: "Gabon is the stronghold, home to an estimated 95,000 forest elephants in 2021.",
    accent: "#cdbb8e",
    focal: [0.5, 0.35],
    side: "right",
    zoom: 1.06,
    alt: "Forest elephant and calf wading in a shaded river",
    alt2: "Family of forest elephants drinking together at a clearing",
    wiki: "https://en.wikipedia.org/wiki/African_forest_elephant",
  },
  {
    slug: "hawksbill-turtle",
    name: "Hawksbill turtle",
    latin: "Eretmochelys imbricata",
    status: "Critically Endangered",
    figure: "Down 80%",
    figureNote: "worldwide over three generations",
    place: "Tropical reefs around the world",
    size: "About 80 kg",
    sizeLabel: "Adult",
    line: "Killed by the million for the shell on its back.",
    life: "Its narrow beak reaches into cracks in the reef for sponges, which keeps them from crowding out coral. Females return to land only to nest.",
    threat:
      "The tortoiseshell trade is illegal between countries but still goes on. Fishing nets, egg collecting and damaged reefs do the rest.",
    hope: "Where nesting beaches are guarded, numbers can turn. Cousine Island in the Seychelles is already seeing some recovery.",
    accent: "#6fc3b4",
    focal: [0.4, 0.42],
    side: "right",
    zoom: 1.04,
    alt: "Hawksbill turtle swimming beside a dark reef wall",
    alt2: "Close view of a hawksbill turtle's patterned head and beak",
    wiki: "https://en.wikipedia.org/wiki/Hawksbill_sea_turtle",
  },
];

export const photoOf = (slug: string) =>
  (photos as Record<string, { hero: Photo; second: Photo }>)[slug];

export const bySlug = (slug: string) => animals.find((a) => a.slug === slug);
