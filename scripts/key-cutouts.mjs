/**
 * Chroma-key cutout processor for animal studio images.
 *
 * Usage:
 *   node scripts/key-cutouts.mjs [--slug=<slug>] [--key=magenta|green] [--contact-sheet]
 */
import { existsSync } from "node:fs";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const SCRATCH = "C:\\Users\\smbha\\.gemini\\antigravity\\brain\\9c866122-2ca0-4ff0-8951-5e909ea35124\\scratch";
const RAW_DIR = path.join(SCRATCH, "raw");
const PUBLIC_ANIMALS = path.resolve("public/animals");
const CONTENT_ANIMALS = path.resolve("content/animals");

const args = process.argv.slice(2);
const slugArg = args.find((a) => a.startsWith("--slug="))?.slice(7);
const keyArg = args.find((a) => a.startsWith("--key="))?.slice(6);
const onlyContactSheet = args.includes("--contact-sheet");
const alsoContactSheet = args.includes("--with-sheet");
const despillAll = args.includes("--despill-all");

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const smooth = (t) => {
  const c = clamp(t, 0, 1);
  return c * c * (3 - 2 * c);
};

function median(arr) {
  if (!arr.length) return 0;
  const s = Float32Array.from(arr).sort();
  const mid = s.length >> 1;
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) * 0.5;
}

function keyExcess(r, g, b, key) {
  return key === "green" ? g - Math.max(r, b) : Math.min(r, b) - g;
}

function pickKey(Kr, Kg, Kb) {
  if (keyArg === "magenta" || keyArg === "green") return keyArg;
  const gEx = Kg - Math.max(Kr, Kb);
  const mEx = Math.min(Kr, Kb) - Kg;
  return gEx > mEx ? "green" : "magenta";
}

async function processAnimal(filePath, slug) {
  const { data, info } = await sharp(filePath).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width;
  const H = info.height;
  const C = info.channels; // 4
  const N = W * H;

  // Measure actual plate RGB from outer 8px border strip.
  const border = Math.min(8, Math.floor(Math.min(W, H) / 10));
  const br = [];
  const bg = [];
  const bb = [];
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (x < border || x >= W - border || y < border || y >= H - border) {
        const i = (y * W + x) * C;
        br.push(data[i]);
        bg.push(data[i + 1]);
        bb.push(data[i + 2]);
      }
    }
  }
  const Kr = median(br);
  const Kg = median(bg);
  const Kb = median(bb);
  const key = pickKey(Kr, Kg, Kb);
  const kEx = keyExcess(Kr, Kg, Kb, key);

  if (kEx < 40) {
    console.warn(`[WARN] ${slug}: Weak ${key} key detected in border! Median=(${Kr.toFixed(0)},${Kg.toFixed(0)},${Kb.toFixed(0)}), excess=${kEx.toFixed(1)}`);
  }

  // Warn if >5% of any border edge is non-key.
  const checkEdge = (label, coords) => {
    let nonKey = 0;
    for (const [x, y] of coords) {
      const i = (y * W + x) * C;
      const t = keyExcess(data[i], data[i + 1], data[i + 2], key) / Math.max(kEx, 1);
      if (t < 0.5) nonKey++;
    }
    const pct = (nonKey / coords.length) * 100;
    if (pct > 5) {
      console.warn(`[WARN] ${slug}: ${label} edge has ${pct.toFixed(1)}% non-key pixels (subject may touch edge)`);
    }
  };
  const topCoords = [];
  const botCoords = [];
  const leftCoords = [];
  const rightCoords = [];
  for (let x = 0; x < W; x++) {
    topCoords.push([x, 0]);
    botCoords.push([x, H - 1]);
  }
  for (let y = 0; y < H; y++) {
    leftCoords.push([0, y]);
    rightCoords.push([W - 1, y]);
  }
  checkEdge("top", topCoords);
  checkEdge("bottom", botCoords);
  checkEdge("left", leftCoords);
  checkEdge("right", rightCoords);

  // Per-pixel alpha ramp + edge unmixing.
  const alpha = new Float32Array(N);
  const rf = new Float32Array(N);
  const gf = new Float32Array(N);
  const bf = new Float32Array(N);
  const invKEx = 1 / Math.max(kEx, 1);

  const lo = 0.18;
  const hi = 0.72;
  for (let p = 0; p < N; p++) {
    const i = p * C;
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const t = keyExcess(r, g, b, key) * invKEx;
    let a;
    if (t <= lo) a = 1;
    else if (t >= hi) a = 0;
    else a = 1 - smooth((t - lo) / (hi - lo));

    alpha[p] = a;
    if (a > 0 && a < 1) {
      const invA = 1 / Math.max(a, 0.05);
      rf[p] = clamp((r - (1 - a) * Kr) * invA, 0, 255);
      gf[p] = clamp((g - (1 - a) * Kg) * invA, 0, 255);
      bf[p] = clamp((b - (1 - a) * Kb) * invA, 0, 255);
    } else {
      rf[p] = r;
      gf[p] = g;
      bf[p] = b;
    }
  }

  // Remove tiny isolated specks (1px morphological clean).
  const alphaClean = Float32Array.from(alpha);
  for (let y = 1; y < H - 1; y++) {
    for (let x = 1; x < W - 1; x++) {
      const p = y * W + x;
      if (alpha[p] <= 0) continue;
      let neighbors = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          if (alpha[(y + dy) * W + (x + dx)] > 0.2) neighbors++;
        }
      }
      if (neighbors < 3) alphaClean[p] = 0;
    }
  }

  // Build near-edge mask (within 2px of a pixel with a < 0.5) for spill suppression.
  const isNearBg = new Uint8Array(N);
  for (let y = 0; y < H; y++) {
    const y0 = Math.max(0, y - 2);
    const y1 = Math.min(H - 1, y + 2);
    for (let x = 0; x < W; x++) {
      const p = y * W + x;
      if (alphaClean[p] >= 0.5) continue;
      const x0 = Math.max(0, x - 2);
      const x1 = Math.min(W - 1, x + 2);
      for (let ny = y0; ny <= y1; ny++) {
        const row = ny * W;
        for (let nx = x0; nx <= x1; nx++) {
          isNearBg[row + nx] = 1;
        }
      }
    }
  }

  // Spill suppression + zero RGB where alpha === 0.
  const outBuf = Buffer.allocUnsafe(N * 4);
  for (let p = 0; p < N; p++) {
    const a = alphaClean[p];
    const i = p * 4;
    if (a <= 0.001) {
      outBuf[i] = 0;
      outBuf[i + 1] = 0;
      outBuf[i + 2] = 0;
      outBuf[i + 3] = 0;
      continue;
    }
    let r = rf[p];
    let g = gf[p];
    let b = bf[p];

    if (despillAll || a < 0.995 || isNearBg[p]) {
      if (key === "magenta") {
        const ex = Math.min(r, b) - g;
        if (ex > 0) {
          // Luminance-preserving despill toward neutral/green channel
          const rNew = clamp(r - ex * 0.85, 0, 255);
          const bNew = clamp(b - ex * 0.85, 0, 255);
          const gBoost = clamp(g + ex * 0.15, 0, 255);
          r = rNew;
          g = gBoost;
          b = bNew;
        }
      } else {
        const maxRB = Math.max(r, b);
        if (g > maxRB) {
          g = maxRB;
        }
      }
    }

    outBuf[i] = Math.round(clamp(r, 0, 255));
    outBuf[i + 1] = Math.round(clamp(g, 0, 255));
    outBuf[i + 2] = Math.round(clamp(b, 0, 255));
    outBuf[i + 3] = Math.round(clamp(a * 255, 0, 255));
  }

  // Tight-crop to bounding box of alpha > 20, plus 4px padding.
  let x0 = W;
  let y0 = H;
  let x1 = 0;
  let y1 = 0;
  for (let y = 0; y < H; y++) {
    const row = y * W;
    for (let x = 0; x < W; x++) {
      if (outBuf[(row + x) * 4 + 3] > 20) {
        if (x < x0) x0 = x;
        if (x >= x1) x1 = x + 1;
        if (y < y0) y0 = y;
        if (y >= y1) y1 = y + 1;
      }
    }
  }
  if (x1 <= x0 || y1 <= y0) {
    throw new Error(`${slug}: Cutout is empty! Key=${key}, plate=(${Kr.toFixed(0)},${Kg.toFixed(0)},${Kb.toFixed(0)})`);
  }

  const pad = 4;
  x0 = Math.max(0, x0 - pad);
  y0 = Math.max(0, y0 - pad);
  x1 = Math.min(W, x1 + pad);
  y1 = Math.min(H, y1 + pad);
  const cw = x1 - x0;
  const ch = y1 - y0;

  const baseImg = sharp(outBuf, { raw: { width: W, height: H, channels: 4 } }).extract({ left: x0, top: y0, width: cw, height: ch });
  const buf = await baseImg.png({ compressionLevel: 1 }).toBuffer();

  const cutPath = path.join(PUBLIC_ANIMALS, `${slug}-cut.webp`);
  const cutSmPath = path.join(PUBLIC_ANIMALS, `${slug}-cut-sm.webp`);

  const cutInfo = await sharp(buf)
    .resize({ width: 1800, height: 1800, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 85, alphaQuality: 95 })
    .toFile(cutPath);

  await sharp(buf)
    .resize({ width: 900, height: 900, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 82, alphaQuality: 90 })
    .toFile(cutSmPath);

  // Update content/animals/<slug>.json
  const jsonPath = path.join(CONTENT_ANIMALS, `${slug}.json`);
  if (existsSync(jsonPath)) {
    const animal = JSON.parse(await readFile(jsonPath, "utf8"));
    animal.photos.hero.cut = [cutInfo.width, cutInfo.height];
    animal.photos.hero.grounded = false;
    await writeFile(jsonPath, JSON.stringify(animal, null, 2) + "\n");
  }

  console.log(`[OK] ${slug} (key=${key}, plate=${Math.round(Kr)},${Math.round(Kg)},${Math.round(Kb)}) -> ${cutInfo.width}x${cutInfo.height}`);
}

async function makeContactSheets() {
  const jsonFiles = (await readdir(CONTENT_ANIMALS)).filter((f) => f.endsWith(".json")).sort();
  const slugs = jsonFiles.map((f) => f.slice(0, -5));

  const cols = 6;
  const rows = 3;
  const tileW = 360;
  const tileH = 320;
  const labelH = 36;
  const pad = 16;
  const perSheet = cols * rows; // 18 per sheet -> 2 sheets for 34 animals

  await mkdir(SCRATCH, { recursive: true });

  for (let sheet = 0; sheet < Math.ceil(slugs.length / perSheet); sheet++) {
    const slice = slugs.slice(sheet * perSheet, (sheet + 1) * perSheet);
    const sheetW = cols * tileW + (cols + 1) * pad;
    const sheetH = rows * (tileH + labelH) + (rows + 1) * pad;

    const composites = [];
    for (let idx = 0; idx < slice.length; idx++) {
      const slug = slice[idx];
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const tx = pad + col * (tileW + pad);
      const ty = pad + row * (tileH + labelH + pad);

      // Subtle border tile
      const tileBg = Buffer.from(
        `<svg xmlns="http://www.w3.org/2000/svg" width="${tileW}" height="${tileH + labelH}">
          <rect width="${tileW}" height="${tileH + labelH}" rx="12" fill="#0b0f17" stroke="#253046" stroke-width="2"/>
          <line x1="0" y1="${tileH}" x2="${tileW}" y2="${tileH}" stroke="#1c2536" stroke-width="1"/>
          <text x="${tileW / 2}" y="${tileH + 24}" text-anchor="middle" font-family="Arial, sans-serif" font-size="16" font-weight="600" fill="#e5eaf3">${slug}</text>
        </svg>`,
      );
      composites.push({ input: tileBg, left: tx, top: ty });

      const cutPath = path.join(PUBLIC_ANIMALS, `${slug}-cut-sm.webp`);
      if (existsSync(cutPath)) {
        const resized = await sharp(cutPath)
          .resize({ width: tileW - 24, height: tileH - 24, fit: "inside", withoutEnlargement: true })
          .png()
          .toBuffer({ resolveWithObject: true });
        const ox = tx + Math.round((tileW - resized.info.width) / 2);
        const oy = ty + Math.round((tileH - resized.info.height) / 2);
        composites.push({ input: resized.data, left: ox, top: oy });
      }
    }

    const outPath = path.join(SCRATCH, `contact-sheet-${sheet + 1}.png`);
    await sharp({
      create: { width: sheetW, height: sheetH, channels: 4, background: { r: 7, g: 10, b: 16, alpha: 1 } },
    })
      .composite(composites)
      .png()
      .toFile(outPath);

    console.log(`[SHEET] Wrote ${outPath} (${slice.length} animals)`);
  }
}

async function main() {
  await mkdir(RAW_DIR, { recursive: true });
  if (onlyContactSheet) {
    await makeContactSheets();
    return;
  }

  const exts = [".png", ".jpg", ".jpeg", ".webp"];
  if (slugArg) {
    const found = exts.map((e) => path.join(RAW_DIR, slugArg + e)).find((p) => existsSync(p));
    if (!found) {
      console.error(`Raw file not found for slug "${slugArg}" in ${RAW_DIR}`);
      process.exit(1);
    }
    await processAnimal(found, slugArg);
  } else {
    const files = (await readdir(RAW_DIR)).sort();
    let count = 0;
    for (const f of files) {
      const ext = path.extname(f).toLowerCase();
      if (!exts.includes(ext)) continue;
      const slug = path.basename(f, ext);
      await processAnimal(path.join(RAW_DIR, f), slug);
      count++;
    }
    console.log(`Processed ${count} animal(s).`);
  }

  if (alsoContactSheet) {
    await makeContactSheets();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
