import { createHash } from "node:crypto";
import { mkdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

// ESO/S. Brunier, CC BY 4.0. See reference/assets/README.md for provenance.
const source = process.argv[2];
if (!source) throw new Error("Usage: node scripts/prepare-milky-way.mjs <ESO_-_Milky_Way.jpg | Milkyway.jpg>");
const jpeg = await readFile(source);
const hash = createHash("sha256").update(jpeg).digest("hex");
const detail = hash === "e0b3297194c948cef4ab4a574193103bfcf2a5342207a4e7a3cf8921233c4b87";
if (!detail && hash !== "f677f84f8e44b30b0cfbe423a795aab30e1f19cbaba86d355be6dfa0a7bb9c5e") {
  throw new Error("Expected the 6000px ESO panorama from Wikimedia Commons or the 4000px Sky3D JPEG.");
}

const { data: median, info } = await sharp(jpeg).median(3).raw().toBuffer({ resolveWithObject: true });
const data = detail ? await sharp(jpeg).raw().toBuffer() : median;
if (detail) {
  // Use the local median only to soften isolated bright peaks under the catalogue stars.
  // Keep dark dust lanes and low-contrast texture intact before encoding.
  const luma = (rgb, i) => (rgb[i] + 2 * rgb[i + 1] + rgb[i + 2]) / 4;
  for (let i = 0; i < data.length; i += 3) {
    const excess = luma(data, i) - luma(median, i);
    if (excess <= 24) continue;
    const blend = 0.8 * (1 - 24 / excess);
    for (let j = i; j < i + 3; j++) data[j] = Math.round(data[j] + blend * (median[j] - data[j]));
  }
}
const raw = { width: info.width, height: info.height, channels: info.channels };
const directory = new URL("../public/assets/environments/milky-way/", import.meta.url);
await mkdir(directory, { recursive: true });

if (detail) {
  await sharp(jpeg).resize(1024).webp({ quality: 74, effort: 5 })
    .toFile(fileURLToPath(new URL("../sky/milky-way-preview.webp", directory)));
}

for (const width of detail ? [3072, 3200] : [2048, 3072]) {
  const name = `${detail ? "detail" : "diffuse"}-${width}.webp`;
  const map = sharp(data, { raw });
  // Native 6000px sampling for wide desktops. Keep in sync with the renderer's UV bounds.
  if (width === 3200) map.extract({ left: 2000, top: 1125, width, height: 1728 });
  else map.resize(width);
  const result = await map
    .webp({ quality: detail ? 88 : 90, effort: 5 })
    .toFile(fileURLToPath(new URL(name, directory)));
  console.log(`${name}  ${result.width} × ${result.height}  ${result.size} bytes`);
}
