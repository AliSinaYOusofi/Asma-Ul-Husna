import { createHash } from "node:crypto";
import { mkdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

// ESO/S. Brunier, CC BY 4.0. See reference/assets/README.md for provenance.
const source = process.argv[2];
if (!source) throw new Error("Usage: node scripts/prepare-milky-way.mjs <Milkyway.jpg>");
const jpeg = await readFile(source);
const expected = "f677f84f8e44b30b0cfbe423a795aab30e1f19cbaba86d355be6dfa0a7bb9c5e";
if (createHash("sha256").update(jpeg).digest("hex") !== expected) {
  throw new Error("Expected the original 4000 × 2000 Sky3D Milkyway.jpg.");
}

// Filter at native resolution before resampling. This suppresses pinpoint stars
// without blurring the dust lanes as much as a larger median kernel would.
const { data, info } = await sharp(jpeg).median(3).raw().toBuffer({ resolveWithObject: true });
const raw = { width: info.width, height: info.height, channels: info.channels };
const directory = new URL("../public/assets/environments/milky-way/", import.meta.url);
await mkdir(directory, { recursive: true });

for (const width of [2048, 3072]) {
  const name = `diffuse-${width}.webp`;
  const result = await sharp(data, { raw })
    .resize(width)
    .webp({ quality: 90, effort: 5 })
    .toFile(fileURLToPath(new URL(name, directory)));
  console.log(`${name}  ${result.width} × ${result.height}  ${result.size} bytes`);
}
