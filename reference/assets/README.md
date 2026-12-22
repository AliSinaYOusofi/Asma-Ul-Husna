# Asset inventory

| Collection | Production files | Reference files |
| --- | --- | --- |
| Lateef Bold | `public/assets/names/lateef/` | `readable/Lateef/` |
| Scheherazade New Bold | `public/assets/names/scheherazade/` | `readable/ScheherazadeNew/` |
| Hadysylmy calligraphy | | [Reference collection](hadysylmy/) |
| Sky | `public/assets/environments/sky/` | `sky/` |
| Next.js starter images | | [Starter images](next-starter/) |

Each original Name collection contains 99 numbered SVGs and 99 matching JSON entries. Lateef and Scheherazade New each serve 98 SVGs in production. Their original artwork for #80 is archived alongside each collection’s reference JSON. Run `python scripts/check_assets.py` from the repository root to check the drawings, embedded preview data, and Sky URLs.

Open the [day and night preview](sky/Preview.html), the [calligraphy explorer](hadysylmy/preview.html), or the [readable artwork comparison](readable/Naskh-preview.png). The Sky component and stylesheet are in [the Sky feature](../../features/environments/sky/). The [font configuration](fonts/fonts.ts) is reference source.

The readable collections retain their SIL Open Font License files beside the production artwork. The Lateef license in `sky/Lateef-OFL.txt` is byte-identical to the production copy and belongs to the original Sky reference package.

Sky and Misty valley use transparent WebP panoramas generated with OpenAI ImageGen. The [ridge and cloud deck prompts](alpine-scenery-prompts.txt) include the production dimensions. The original arch, moon, sun, mountains, and three cloud SVGs remain as references.

The moon images are resized, rotated and color adjusted from NASA Goddard Space Flight Center’s [Waning Crescent](https://commons.wikimedia.org/wiki/File:Waning_Crescent_(15797501110).jpg) and [Full Moon](https://commons.wikimedia.org/wiki/File:Full_Moon_(15984763045).jpg), [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/). [The Sun in white light](https://commons.wikimedia.org/wiki/File:The_Sun_in_white_light.jpg) by Matúš Motlo was resized, cropped and color adjusted under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

Moonlit ocean uses a [coastal panorama](sky/ocean-prompt.txt) behind its animated reflections. The same WebP supplies the still water when motion is reduced or WebGL 2 is unavailable.

Milky Way uses [The Milky Way panorama](https://www.eso.org/public/images/eso0932a/) by ESO/S. Brunier, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The [4,000 × 2,000 JPEG from Sky3D](https://github.com/TokisanGames/Sky3D/blob/main/addons/sky_3d/assets/thirdparty/textures/milkyway/Milkyway.jpg) was encoded as WebP at full size and at 2,280 × 1,140. CSS rotates, crops and color grades the photograph, layering it behind the existing alpine ridge. The full credit and license are linked on the scene.

The WebGL background textures in `public/assets/environments/milky-way/` use the same ESO/S. Brunier panorama and license. Run `node scripts/prepare-milky-way.mjs <path-to-Milkyway.jpg>` with the original Sky3D JPEG. The script verifies the source, applies a 3 × 3 median filter to suppress small stars, then resizes and encodes two sRGB WebPs. Some bright stars remain. Both maps preserve the full 2:1 panorama with the galactic centre in the middle and north at the top.

For the higher-detail variants, use the [6000 × 3000 original JPEG on Wikimedia Commons](https://commons.wikimedia.org/wiki/File:ESO_-_Milky_Way.jpg) of [the ESO panorama](https://www.eso.org/public/images/eso0932a/) by ESO/S. Brunier, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Run `node scripts/prepare-milky-way.mjs <path-to-ESO_-_Milky_Way.jpg>`. The script verifies the JPEG and softens bright local peaks before encoding `detail-3072.webp` for the full sky and `detail-3200.webp` for wide desktops. The desktop map is a native crop at (2000, 1125) in the 6000 × 3000 source.

The same command generates `sky/milky-way-preview.webp` (1024 × 512) for startup. The larger static photos load only if WebGL is unavailable or the renderer fails.

For full-sky maps the renderer skips the northernmost 3/8 of the source during upload. The remaining rows cover galactic latitudes from +22.5° to −90° at the original resolution. Recheck the latitude and longitude limits of both layouts across screen sizes and the full camera cycle when changing the projection. Memory estimates include mipmaps and exclude driver overhead.

| WebGL background | WebP dimensions | GPU dimensions | sRGB8 + alpha |
| --- | --- | --- | --- |
| Data saver, ≤2 GB RAM or fallback · `diffuse-2048.webp` | 2048 × 1024 | 2048 × 640 | ~6.7 MiB |
| Mobile, narrower windows or ≤4 GB RAM · `detail-3072.webp` | 3072 × 1536 | 3072 × 960 | ~15 MiB |
| Desktop aspect ≥1.3 · `detail-3200.webp` | 3200 × 1728 | 3200 × 1728 | ~28.1 MiB |

These are upper limits. The renderer checks reported device memory and data saver when available, respects the GPU texture size limit and steps down on decode or upload failure. The static photograph covers startup and remains visible if no texture loads.

Run `python scripts/prepare_stars.py <path-to-hygdata_v41.csv>` with the [HYG v4.1 CSV](https://raw.githubusercontent.com/astronexus/HYG-Database/main/hyg/CURRENT/hygdata_v41.csv) by David Nash (Astronexus), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Keep the [catalogue credit and license](../../public/assets/environments/milky-way/stars.txt) with `stars.bin`.

Each 10-byte record contains five little-endian signed 16-bit integers. Divide the first three by 32767 for the ESO direction (right, north, core), the fourth by 100 for apparent magnitude and the fifth by 1000 for B−V color index (`-32768` means unknown). The first 2,865 records reach magnitude 5.5 and all 8,920 reach 6.5.

The [readable collections notes](readable/README.md) document the Arabic vocalization choices for editorial review. The [Hadysylmy collection notes](hadysylmy/README.md) record attribution and partial license verification. Confirm rights for the full collection before publishing its artwork.
