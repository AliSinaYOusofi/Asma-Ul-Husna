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

Moonlit ocean uses a [coastal panorama](sky/ocean-prompt.txt) behind its animated reflections. The same WebP supplies the still water when motion is reduced or WebGL 2 is unavailable.

The [readable collections notes](readable/README.md) document the Arabic vocalization choices for editorial review. The [Hadysylmy collection notes](hadysylmy/README.md) record attribution and partial license verification. Confirm rights for the full collection before publishing its artwork.
