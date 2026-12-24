/**
 * Prepares the photos for one animal.
 *
 *   npm run photos -- <slug> <main photo> <second photo> [cut-out.png] [--focal=0.5,0.4]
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
  console.error("Usage: npm run photos -- <slug> <main photo> <second photo> [cut-out.png] [--focal=0.5,0.4]");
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

const hero = await sharp(photo).resize({ width: 2560, withoutEnlargement: true }).webp({ quality: 78 }).toFile(out(""));
await sharp(photo).resize({ width: 1400, withoutEnlargement: true }).webp({ quality: 74 }).toFile(out("-sm"));
const two = await sharp(second).rotate().resize({ width: 2000, height: 2000, fit: "inside", withoutEnlargement: true }).webp({ quality: 76 }).toFile(out("-2"));

const cw = Math.min(Math.round(H * 0.72), W);
await sharp(photo).extract({ left: clamp(W * fx - cw / 2, 0, W - cw), top: 0, width: cw, height: H }).resize(648, 900).webp({ quality: 78 }).toFile(out("-card"));
const d = Math.min(Math.round(H * 0.44), W);
await sharp(photo).extract({ left: clamp(W * fx - d / 2, 0, W - d), top: clamp(H * fy - d / 2, 0, H - d), width: d, height: d }).resize(112, 112).webp({ quality: 80 }).toFile(out("-dot"));

const mw = 1200;
const mh = Math.round((mw * H) / W);
const mask = cutout
  ? await sharp(cutout).ensureAlpha().extractChannel("alpha").resize(mw, mh, { fit: "fill" }).raw().toBuffer()
  : await sharp(Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${mw}" height="${mh}"><radialGradient id="g"><stop offset=".62" stop-color="#fff"/><stop offset="1" stop-color="#000"/></radialGradient><rect width="100%" height="100%"/><ellipse cx="${fx * mw}" cy="${mh * 0.5}" rx="${mw * 0.42}" ry="${mh * 0.5}" fill="url(#g)"/></svg>`,
    )).extractChannel(0).raw().toBuffer();
const grey = { raw: { width: mw, height: mh, channels: 1 } };
await sharp(mask, grey).webp({ quality: 72 }).toFile(out("-mask"));

// Find the edges of the animal, so every page can frame it.
let [x0, y0, x1, y1] = [mw, mh, 0, 0];
for (let y = 0; y < mh; y++)
  for (let x = 0; x < mw; x++)
    if (mask[y * mw + x] > 110) {
      x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1);
      y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1);
    }
if (x1 <= x0) throw new Error("The cut-out is empty. Check that its background is transparent.");
const cut = await sharp(photo).resize(mw, mh, { fit: "fill" }).joinChannel(mask, grey).png().toBuffer();
await sharp(cut).extract({ left: x0, top: y0, width: x1 - x0, height: y1 - y0 }).resize({ width: 1100, height: 1100, fit: "inside", withoutEnlargement: true }).webp({ quality: 78 }).toFile(out("-cut"));

const r = (v) => Math.round(v * 1000) / 1000;
Object.assign(animal.photos.hero, { focal: [fx, fy], width: hero.width, height: hero.height, box: [r(x0 / mw), r(y0 / mh), r(x1 / mw), r(y1 / mh)] });
Object.assign(animal.photos.second, { width: two.width, height: two.height });
await writeFile(jsonPath, JSON.stringify(animal, null, 2) + "\n");
console.log(`${animal.name} is ready.`);
