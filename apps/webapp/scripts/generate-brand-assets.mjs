/**
 * Renders every raster brand asset from the two SVGs in `public/static/brand/`.
 *
 * To rebrand: replace `symbol.svg` and `logo-full.svg`, update
 * `app/config/brand.ts`, then run from `apps/webapp`:
 *
 *   node scripts/generate-brand-assets.mjs
 */
import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const staticDir = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../public/static"
);
const brandDir = path.join(staticDir, "brand");

const symbol = await readFile(path.join(brandDir, "symbol.svg"), "utf8");
const fullLogo = await readFile(path.join(brandDir, "logo-full.svg"), "utf8");
/** The mark's background colour, reused for full-bleed icons and splashes */
const background = symbol.match(/fill="(#[0-9A-Fa-f]{6})"/)[1];
/** Same mark with square corners, for icons the OS masks itself */
const squareSymbol = symbol.replace(/ rx="\d+"/, "");

/** Rasterizes an SVG string at the given pixel height */
function render(svg, height) {
  const viewHeight = Number(svg.match(/viewBox="0 0 [\d.]+ ([\d.]+)"/)[1]);
  return sharp(Buffer.from(svg), { density: (72 * height) / viewHeight })
    .resize({ height })
    .png()
    .toBuffer();
}

/** Packs PNG images into one `.ico` container */
function toIco(images) {
  const header = Buffer.alloc(6 + 16 * images.length);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  let offset = header.length;
  images.forEach(({ size, data }, i) => {
    const entry = 6 + 16 * i;
    header.writeUInt8(size % 256, entry);
    header.writeUInt8(size % 256, entry + 1);
    header.writeUInt16LE(1, entry + 4);
    header.writeUInt16LE(32, entry + 6);
    header.writeUInt32LE(data.length, entry + 8);
    header.writeUInt32LE(offset, entry + 12);
    offset += data.length;
  });
  return Buffer.concat([header, ...images.map((image) => image.data)]);
}

const pngs = [
  ["logo-full.png", fullLogo, 128],
  ["symbol.png", symbol, 256],
  ["icon-192.png", symbol, 192],
  ["icon-512.png", symbol, 512],
  ["apple-touch-icon.png", squareSymbol, 180],
];
for (const [file, svg, height] of pngs) {
  await writeFile(path.join(brandDir, file), await render(svg, height));
}

const icoImages = await Promise.all(
  [16, 32, 48].map(async (size) => ({ size, data: await render(symbol, size) }))
);
await writeFile(path.join(staticDir, "favicon.ico"), toIco(icoImages));

const splashDir = path.join(staticDir, "splash_screens");
for (const file of await readdir(splashDir)) {
  // `icon.png` sits in this folder but is not a splash screen (nothing uses it)
  if (!file.endsWith(".png") || file === "icon.png") continue;
  const target = path.join(splashDir, file);
  const { width, height } = await sharp(await readFile(target)).metadata();
  const mark = await render(
    squareSymbol,
    Math.round(Math.min(width, height) * 0.28)
  );
  await sharp({ create: { width, height, channels: 4, background } })
    .composite([{ input: mark, gravity: "centre" }])
    .png({ compressionLevel: 9, palette: true })
    .toFile(target);
}
