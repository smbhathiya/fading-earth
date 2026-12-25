/**
 * Prepares the photos for one animal.
 *
 *   pnpm run photos -- <slug> <main photo> <second photo> [cut-out.png] [--focal=0.5,0.4]
 *
 * The cut-out is the main photo with its background removed, saved as a PNG
 * with transparency at the same shape. Without one, the animal gets a soft
 * oval edge instead.
 */
import { readFile, writeFile } from "node:fs/promises";
import sharp from "sharp";

const args = process.argv.slice(2);
const [slug, main, second, cutout] = args.filter((a) => !a.startsWith("--"));
if (!slug || !main || !second) {
  console.error("Usage: pnpm run photos -- <slug> <main photo> <second photo> [cut-out.png] [--focal=0.5,0.4]");
  process.exit(1);
}
const jsonPath = `content/animals/${slug}.json`;
const animal = JSON.parse(await readFile(jsonPath, "utf8").catch(() => {
  console.error(`Create ${jsonPath} first. Copy another animal and change the details.`);
  process.exit(1);
}));

const flag = args.find((a) => a.startsWith("--focal="));
const [fx, fy] = flag ? flag.slice(8).split(",").map(Number) : (animal.photos.hero.focal ?? [0.5, 0.4]);
const out = (size) => `public/animals/${slug}${size}.webp`;
const clamp = (v, lo, hi) => Math.round(Math.min(Math.max(v, lo), hi));

const photo = await sharp(main).rotate().removeAlpha().toBuffer();
const { width: W, height: H } = await sharp(photo).metadata();
if (W < 1600) console.warn(`The main photo is only ${W} pixels wide. 2560 or more looks sharp on large screens.`);

const hero = await sharp(photo).resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true }).webp({ quality: 76 }).toFile(out(""));
const two = await sharp(second).rotate().resize({ width: 2000, height: 2000, fit: "inside", withoutEnlargement: true }).webp({ quality: 76 }).toFile(out("-2"));
const d = Math.min(Math.round(H * 0.44), W);
await sharp(photo).extract({ left: clamp(W * fx - d / 2, 0, W - d), top: clamp(H * fy - d / 2, 0, H - d), width: d, height: d }).resize(112, 112).webp({ quality: 80 }).toFile(out("-dot"));

const mask = cutout
  ? await sharp(cutout).ensureAlpha().extractChannel("alpha").resize(W, H, { fit: "fill" }).raw().toBuffer()
  : await sharp(Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><radialGradient id="g"><stop offset=".62" stop-color="#fff"/><stop offset="1" stop-color="#000"/></radialGradient><rect width="100%" height="100%"/><ellipse cx="${fx * W}" cy="${H * 0.5}" rx="${W * 0.42}" ry="${H * 0.5}" fill="url(#g)"/></svg>`,
    )).extractChannel(0).raw().toBuffer();

// Find the edges of the animal, so every page can frame it.
let [x0, y0, x1, y1] = [W, H, 0, 0];
for (let y = 0; y < H; y++)
  for (let x = 0; x < W; x++)
    if (mask[y * W + x] > 40) {
      if (x < x0) x0 = x;
      if (x >= x1) x1 = x + 1;
      if (y < y0) y0 = y;
      if (y >= y1) y1 = y + 1;
    }
if (x1 <= x0) throw new Error("The cut-out is empty. Check that its background is transparent.");

// Where the photo itself cuts through the animal, fade out instead of stopping at a hard line.
const soft = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const grounded = y1 > H * 0.96;
const [left, right, top] = [x0 < W * 0.02, x1 > W * 0.98, y0 < H * 0.01];
for (let y = y0; y < y1; y++)
  for (let x = x0; x < x1; x++) {
    let f = 1;
    if (left) f *= soft(x / W / 0.14);
    if (right) f *= soft((1 - x / W) / 0.14);
    if (top) f *= soft(y / H / 0.03);
    if (grounded) f *= soft((1 - y / H) / 0.16);
    if (f < 1) mask[y * W + x] *= f;
  }
const whole = await sharp(photo).joinChannel(mask, { raw: { width: W, height: H, channels: 1 } }).png({ compressionLevel: 1 }).toBuffer();
const cutTo = (size, name) =>
  sharp(whole).extract({ left: x0, top: y0, width: x1 - x0, height: y1 - y0 }).resize({ width: size, height: size, fit: "inside", withoutEnlargement: true }).webp({ quality: 80, alphaQuality: 85 }).toFile(out(name));
const cut = await cutTo(1800, "-cut");
await cutTo(900, "-cut-sm");

delete animal.photos.hero.box;
Object.assign(animal.photos.hero, { focal: [fx, fy], width: hero.width, height: hero.height, cut: [cut.width, cut.height], grounded });
Object.assign(animal.photos.second, { width: two.width, height: two.height });
await writeFile(jsonPath, JSON.stringify(animal, null, 2) + "\n");
console.log(`${animal.name} is ready.`);
