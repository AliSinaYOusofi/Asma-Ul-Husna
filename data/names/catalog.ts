import type { Locale } from "@/i18n/locales";
import pronunciationSources from "./pronunciation-sources.json" with { type: "json" };
import ar from "./translations/ar.json" with { type: "json" };
import bs from "./translations/bs.json" with { type: "json" };
import tr from "./translations/tr.json" with { type: "json" };

export type NameText = Readonly<{
  text: string;
  sourceUrl?: string;
}>;

export type NameTranslation = Readonly<{
  meaning?: NameText;
  explanation?: NameText;
}>;

export type QuranReference = Readonly<{
  surah: number;
  ayah: number;
  wording: "name" | "related-form";
  sourceUrl: string;
}>;

export type NamePronunciation = Readonly<{
  src: string;
  credit: string;
  sourceUrl: string;
  licenseUrl: string;
}>;

export type NameRecord = Readonly<{
  id: NameId;
  slug: string;
  arabic: string;
  transliteration: string;
  translations: Readonly<Partial<Record<string, NameTranslation>>>;
  quranReferences: readonly QuranReference[];
  pronunciation?: NamePronunciation;
}>;

export const nameCatalogSources = {
  ordering: "https://99namesofallah.name/",
  arabic: "reference/assets/readable/README.md",
  transliteration: "reference/assets/hadysylmy/README.md",
  arabicCorrections: { 80: "https://quran.com/2/37" },
} as const;

// Tuple fields are ID, slug, Arabic, and transliteration. Keep IDs and slugs
// fixed when editing display text. Array order is the catalog's reading order.
const identities = [
  [1, "ar-rahman", "ٱلرَّحْمَٰنُ", "Ar-Raḥmān"],
  [2, "ar-rahim", "ٱلرَّحِيمُ", "Ar-Raḥīm"],
  [3, "al-malik", "ٱلْمَلِكُ", "Al-Malik"],
  [4, "al-quddus", "ٱلْقُدُّوسُ", "Al-Quddūs"],
  [5, "as-salam", "ٱلسَّلَامُ", "As-Salām"],
  [6, "al-mumin", "ٱلْمُؤْمِنُ", "Al-Muʾmin"],
  [7, "al-muhaymin", "ٱلْمُهَيْمِنُ", "Al-Muhaymin"],
  [8, "al-aziz", "ٱلْعَزِيزُ", "Al-ʿAzīz"],
  [9, "al-jabbar", "ٱلْجَبَّارُ", "Al-Jabbār"],
  [10, "al-mutakabbir", "ٱلْمُتَكَبِّرُ", "Al-Mutakabbir"],
  [11, "al-khaliq", "ٱلْخَٰلِقُ", "Al-Khāliq"],
  [12, "al-bari", "ٱلْبَارِئُ", "Al-Bāriʾ"],
  [13, "al-musawwir", "ٱلْمُصَوِّرُ", "Al-Muṣawwir"],
  [14, "al-ghaffar", "ٱلْغَفَّارُ", "Al-Ghaffār"],
  [15, "al-qahhar", "ٱلْقَهَّارُ", "Al-Qahhār"],
  [16, "al-wahhab", "ٱلْوَهَّابُ", "Al-Wahhāb"],
  [17, "ar-razzaq", "ٱلرَّزَّاقُ", "Ar-Razzāq"],
  [18, "al-fattah", "ٱلْفَتَّاحُ", "Al-Fattāḥ"],
  [19, "al-aleem", "ٱلْعَلِيمُ", "Al-ʿAlīm"],
  [20, "al-qabid", "ٱلْقَابِضُ", "Al-Qābiḍ"],
  [21, "al-basit", "ٱلْبَاسِطُ", "Al-Bāsiṭ"],
  [22, "al-khafid", "ٱلْخَافِضُ", "Al-Khāfiḍ"],
  [23, "ar-rafi", "ٱلرَّافِعُ", "Ar-Rāfiʿ"],
  [24, "al-muizz", "ٱلْمُعِزُّ", "Al-Muʿizz"],
  [25, "al-mudhill", "ٱلْمُذِلُّ", "Al-Mudhill"],
  [26, "as-sami", "ٱلسَّمِيعُ", "As-Samīʿ"],
  [27, "al-basir", "ٱلْبَصِيرُ", "Al-Baṣīr"],
  [28, "al-hakam", "ٱلْحَكَمُ", "Al-Ḥakam"],
  [29, "al-adl", "ٱلْعَدْلُ", "Al-ʿAdl"],
  [30, "al-latif", "ٱللَّطِيفُ", "Al-Laṭīf"],
  [31, "al-khabeer", "ٱلْخَبِيرُ", "Al-Khabīr"],
  [32, "al-haleem", "ٱلْحَلِيمُ", "Al-Ḥalīm"],
  [33, "al-azeem", "ٱلْعَظِيمُ", "Al-ʿAẓīm"],
  [34, "al-ghafur", "ٱلْغَفُورُ", "Al-Ghafūr"],
  [35, "ash-shakur", "ٱلشَّكُورُ", "Ash-Shakūr"],
  [36, "al-aliy", "ٱلْعَلِيُّ", "Al-ʿAliyy"],
  [37, "al-kabir", "ٱلْكَبِيرُ", "Al-Kabīr"],
  [38, "al-hafeez", "ٱلْحَفِيظُ", "Al-Ḥafīẓ"],
  [39, "al-muqeet", "ٱلْمُقِيتُ", "Al-Muqīt"],
  [40, "al-haseeb", "ٱلْحَسِيبُ", "Al-Ḥasīb"],
  [41, "al-jalil", "ٱلْجَلِيلُ", "Al-Jalīl"],
  [42, "al-karim", "ٱلْكَرِيمُ", "Al-Karīm"],
  [43, "ar-raqib", "ٱلرَّقِيبُ", "Ar-Raqīb"],
  [44, "al-mujib", "ٱلْمُجِيبُ", "Al-Mujīb"],
  [45, "al-wasi", "ٱلْوَاسِعُ", "Al-Wāsiʿ"],
  [46, "al-hakim", "ٱلْحَكِيمُ", "Al-Ḥakīm"],
  [47, "al-wadud", "ٱلْوَدُودُ", "Al-Wadūd"],
  [48, "al-majid-glorious", "ٱلْمَجِيدُ", "Al-Majīd"],
  [49, "al-baith", "ٱلْبَاعِثُ", "Al-Bāʿith"],
  [50, "ash-shahid", "ٱلشَّهِيدُ", "Ash-Shahīd"],
  [51, "al-haqq", "ٱلْحَقُّ", "Al-Ḥaqq"],
  [52, "al-wakil", "ٱلْوَكِيلُ", "Al-Wakīl"],
  [53, "al-qawwiy", "ٱلْقَوِيُّ", "Al-Qawiyy"],
  [54, "al-matin", "ٱلْمَتِينُ", "Al-Matīn"],
  [55, "al-waliyy", "ٱلْوَلِيُّ", "Al-Waliyy"],
  [56, "al-hamid", "ٱلْحَمِيدُ", "Al-Ḥamīd"],
  [57, "al-muhsiy", "ٱلْمُحْصِي", "Al-Muḥṣī"],
  [58, "al-mubdi", "ٱلْمُبْدِئُ", "Al-Mubdiʾ"],
  [59, "al-muid", "ٱلْمُعِيدُ", "Al-Muʿīd"],
  [60, "al-muhyiy", "ٱلْمُحْيِي", "Al-Muḥyī"],
  [61, "al-mumit", "ٱلْمُمِيتُ", "Al-Mumīt"],
  [62, "al-hayy", "ٱلْحَيُّ", "Al-Ḥayy"],
  [63, "al-qayyum", "ٱلْقَيُّومُ", "Al-Qayyūm"],
  [64, "al-wajid", "ٱلْوَاجِدُ", "Al-Wājid"],
  [65, "al-majid-noble", "ٱلْمَاجِدُ", "Al-Mājid"],
  [66, "al-wahid", "ٱلْوَاحِدُ", "Al-Wāḥid"],
  [67, "al-ahad", "ٱلْأَحَدُ", "Al-Aḥad"],
  [68, "as-samad", "ٱلصَّمَدُ", "Aṣ-Ṣamad"],
  [69, "al-qadir", "ٱلْقَادِرُ", "Al-Qādir"],
  [70, "al-muqtadir", "ٱلْمُقْتَدِرُ", "Al-Muqtadir"],
  [71, "al-muqaddim", "ٱلْمُقَدِّمُ", "Al-Muqaddim"],
  [72, "al-muakhkhir", "ٱلْمُؤَخِّرُ", "Al-Muʾakhkhir"],
  [73, "al-awwal", "ٱلْأَوَّلُ", "Al-Awwal"],
  [74, "al-akhir", "ٱلْآخِرُ", "Al-Ākhir"],
  [75, "az-zahir", "ٱلظَّاهِرُ", "Aẓ-Ẓāhir"],
  [76, "al-batin", "ٱلْبَاطِنُ", "Al-Bāṭin"],
  [77, "al-wali", "ٱلْوَالِي", "Al-Wālī"],
  [78, "al-mutaaliy", "ٱلْمُتَعَالِي", "Al-Mutaʿālī"],
  [79, "al-barr", "ٱلْبَرُّ", "Al-Barr"],
  [80, "at-tawwab", "ٱلتَّوَّابُ", "At-Tawwāb"],
  [81, "al-muntaqim", "ٱلْمُنْتَقِمُ", "Al-Muntaqim"],
  [82, "al-afuw", "ٱلْعَفُوُّ", "Al-ʿAfuww"],
  [83, "ar-rauf", "ٱلرَّءُوفُ", "Ar-Raʾūf"],
  [84, "malik-al-mulk", "مَالِكُ ٱلْمُلْكِ", "Mālik al-Mulk"],
  [85, "dhu-al-jalali-wal-ikram", "ذُو ٱلْجَلَالِ وَٱلْإِكْرَامِ", "Dhū al-Jalāl wa-l-Ikrām"],
  [86, "al-muqsit", "ٱلْمُقْسِطُ", "Al-Muqsiṭ"],
  [87, "al-jami", "ٱلْجَامِعُ", "Al-Jāmiʿ"],
  [88, "al-ghaniy", "ٱلْغَنِيُّ", "Al-Ghaniyy"],
  [89, "al-mughniy", "ٱلْمُغْنِي", "Al-Mughnī"],
  [90, "al-mani", "ٱلْمَانِعُ", "Al-Māniʿ"],
  [91, "ad-darr", "ٱلضَّارُّ", "Aḍ-Ḍārr"],
  [92, "an-nafi", "ٱلنَّافِعُ", "An-Nāfiʿ"],
  [93, "an-nur", "ٱلنُّورُ", "An-Nūr"],
  [94, "al-hadiy", "ٱلْهَادِي", "Al-Hādī"],
  [95, "al-badi", "ٱلْبَدِيعُ", "Al-Badīʿ"],
  [96, "al-baqiy", "ٱلْبَاقِي", "Al-Bāqī"],
  [97, "al-warith", "ٱلْوَارِثُ", "Al-Wārith"],
  [98, "ar-rashid", "ٱلرَّشِيدُ", "Ar-Rashīd"],
  [99, "as-sabur", "ٱلصَّبُورُ", "Aṣ-Ṣabūr"],
] as const;

export type NameId = (typeof identities)[number][0];

type TranslationCatalog = Readonly<Partial<Record<NameId, NameTranslation>>>;
const contributorCatalogs: Record<Exclude<Locale, "en">, TranslationCatalog> = { tr, ar, bs };

export function parseNameSource(value: unknown): URL | undefined {
  if (typeof value !== "string" || !/^https:\/\/[^/\\\s]/i.test(value) || /[\p{Cc}\\]/u.test(value)) return;
  try {
    const url = new URL(value);
    if (!url.username && !url.password) return url;
  } catch {
    return undefined;
  }
}

export function isUsableNameText(text: unknown): text is string {
  return typeof text === "string"
    && /[^\s\p{Default_Ignorable_Code_Point}]/u.test(text)
    && !/(?![\t\n\r])[\p{Cc}\p{Cs}]/u.test(text);
}

const englishMeanings = {
  1: "The Most Merciful, The Entirely Merciful",
  2: "The Especially Merciful",
  3: "The King and Owner of Dominion",
  4: "The Absolutely Pure and Perfect",
  5: "The Source of Peace, The Flawless",
  6: "The Granter of Security and Faith",
  7: "The Guardian, The Witness, The Overseer",
  8: "The Almighty, The All-Powerful, The Invincible, The Honorable",
  9: "The Compeller, The Restorer",
  10: "The Supreme in Glory, The Rightfully Proud",
  11: "The Creator, The Maker",
  12: "The Originator, The Inventor",
  13: "The Fashioner, The Shaper",
  14: "The Constant Forgiver, The Great Forgiver",
  15: "The Subduer, The Ever-Dominating",
  16: "The Giver of Gifts, The Bestower",
  17: "The Ever-Providing, The Constant Provider",
  18: "The Opener, The Judge",
  19: "The All-Knowing, The Omniscient",
  20: "The Restrainer, The Constrictor",
  21: "The Extender, The Expander",
  22: "The Reducer, The Abaser",
  23: "The Exalter, The Elevator",
  24: "The Honourer, The Bestower of Honor",
  25: "The Dishonourer, The Humiliator",
  26: "The All-Hearing",
  27: "The All-Seeing",
  28: "The Judge, The Giver of Justice",
  29: "The Utterly Just",
  30: "The Most Gentle, The Subtle One",
  31: "The All-Aware, The All-Acquainted",
  32: "The Most Forbearing",
  33: "The Magnificent, The Supreme",
  34: "The Forgiving, The Exceedingly Forgiving",
  35: "The Most Appreciative",
  36: "The Most High, The Exalted",
  37: "The Greatest, The Most Grand",
  38: "The Preserver, The All-Heedful and All-Protecting",
  39: "The Nourisher, The All-Powerful Maintainer",
  40: "The Reckoner",
  41: "The Majestic",
  42: "The Most Generous, The Most Noble",
  43: "The Watchful, The All-Watchful",
  44: "The Responsive, The Answerer",
  45: "The All-Encompassing, the Boundless",
  46: "The All-Wise",
  47: "The Most Loving",
  48: "The All-Glorious, The Ever-Majestic",
  49: "The Infuser of New Life, The Resurrector",
  50: "The All-Witnessing",
  51: "The Absolute Truth",
  52: "The Trustee, The Disposer of Affairs",
  53: "The All-Strong",
  54: "The Firm, The Steadfast",
  55: "The Protector, The Guardian",
  56: "The Praiseworthy, The Most Praised",
  57: "The All-Enumerating, The Counter",
  58: "The Initiator of Creation",
  59: "The Restorer, The Reviver",
  60: "The Giver of Life",
  61: "The Taker of Life, The Causer of Death",
  62: "The Ever-Living",
  63: "The Self-Subsisting, The Sustainer of All",
  64: "The Ever-Wealthy, The Self-Sufficient",
  65: "The Noble, The Generous",
  66: "The One, The Indivisible",
  67: "The Unique, The Only One",
  68: "The One Upon Whom All Depend",
  69: "The Omnipotent, The All-Able",
  70: "The All-Powerful, The Dominant",
  71: "The Expediter, The Promoter",
  72: "The Delayer, The Postponer",
  73: "The First, The Pre-Existing",
  74: "The Last, The Ever-Remaining",
  75: "The Manifest, The Highest",
  76: "The Hidden One, Knower of the Hidden",
  77: "The Sole Governor",
  78: "The Self-Exalted",
  79: "The Source of All Goodness",
  80: "The Accepter of Repentance, The Ever-Relenting",
  81: "The Avenger",
  82: "The Pardoner",
  83: "The Most Kind",
  84: "Master of the Dominion, Owner of the Kingdom",
  85: "Possessor of Glory and Honour",
  86: "The Just One",
  87: "The Gatherer, the Uniter",
  88: "The Self-Sufficient, The Free of All Need",
  89: "The Enricher",
  90: "The Withholder, The Preventer",
  91: "The Creator of Harm",
  92: "The Propitious, The Benefactor",
  93: "The Light",
  94: "The Guide",
  95: "The Incomparable Originator",
  96: "The Ever-Lasting",
  97: "The Inheritor",
  98: "The Guide to the Right Path",
  99: "The Patient",
} satisfies Record<NameId, string>;

type VerseContent = Readonly<{
  explanation?: NameText;
  quranReferences: NameRecord["quranReferences"];
}>;

function fromVerse(
  surah: number,
  ayah: number,
  options: { wording?: QuranReference["wording"]; explanation?: string } = {},
): VerseContent {
  const sourceUrl = `https://quran.com/${surah}/${ayah}`;
  const { wording = "name", explanation } = options;

  return {
    ...(explanation && { explanation: { text: explanation, sourceUrl } }),
    quranReferences: [{ surah, ayah, wording, sourceUrl }],
  };
}

const verseContent: Partial<Record<NameId, VerseContent>> = {
  1: fromVerse(59, 22),
  2: fromVerse(59, 22),
  3: fromVerse(59, 23),
  4: fromVerse(59, 23),
  5: fromVerse(59, 23),
  6: fromVerse(59, 23),
  7: fromVerse(59, 23),
  8: fromVerse(59, 23),
  9: fromVerse(59, 23),
  10: fromVerse(59, 23),
  11: fromVerse(59, 24, {
    explanation: "This verse brings together three names of creation: the Creator, the Originator, and the Shaper. It also says that everything in the heavens and earth glorifies Allah.",
  }),
  12: fromVerse(59, 24),
  13: fromVerse(59, 24),
  15: fromVerse(13, 16),
  17: fromVerse(51, 58),
  26: fromVerse(42, 11),
  27: fromVerse(42, 11),
  33: fromVerse(2, 255),
  34: fromVerse(85, 14),
  36: fromVerse(2, 255),
  46: fromVerse(59, 24),
  47: fromVerse(85, 14),
  54: fromVerse(51, 58),
  56: fromVerse(35, 15),
  62: fromVerse(2, 255, {
    explanation: "Ayat al-Kursi pairs this name with Al-Qayyum and describes Allah as subject to neither drowsiness nor sleep.",
  }),
  63: fromVerse(2, 255),
  66: fromVerse(13, 16),
  67: fromVerse(112, 1, {
    wording: "related-form",
  }),
  68: fromVerse(112, 2),
  73: fromVerse(57, 3),
  74: fromVerse(57, 3),
  79: fromVerse(52, 28),
  80: fromVerse(2, 37, {
    explanation: "The verse uses this name after describing how Adam received words from his Lord and Allah accepted his repentance.",
  }),
  84: fromVerse(3, 26),
  85: fromVerse(55, 27),
  88: fromVerse(35, 15, {
    explanation: "The verse contrasts humanity's need for Allah with His self-sufficiency and describes Him as worthy of praise.",
  }),
  93: fromVerse(24, 35, {
    wording: "related-form",
    explanation: "The verse describes Allah as the Light of the heavens and the earth and gives a parable of His light using a lamp in a niche.",
  }),
  95: fromVerse(6, 101, {
    wording: "related-form",
  }),
};

const recordings: Partial<Record<NameId, Omit<NamePronunciation, "licenseUrl">>> = pronunciationSources;
const pronunciationLicense = "https://creativecommons.org/licenses/by-sa/4.0/";

export const names: readonly NameRecord[] = identities.map(
  ([id, slug, arabic, transliteration]) => {
    const content = verseContent[id];
    const recording = recordings[id];
    const contributed: Record<string, NameTranslation> = {};
    for (const [locale, catalog] of Object.entries(contributorCatalogs)) {
      if (!catalog || typeof catalog !== "object" || Array.isArray(catalog) || !Object.hasOwn(catalog, id)) continue;
      const entry = catalog[id];
      if (entry && typeof entry === "object" && !Array.isArray(entry)) contributed[locale] = entry;
    }

    return {
      id,
      slug,
      arabic,
      transliteration,
      translations: {
        ...contributed,
        en: {
          meaning: { text: englishMeanings[id] },
          ...(content?.explanation && { explanation: content.explanation }),
        },
      },
      quranReferences: content?.quranReferences ?? [],
      ...(recording && { pronunciation: { ...recording, licenseUrl: pronunciationLicense } }),
    };
  },
);

const namesById = new Map<number, NameRecord>(names.map((name) => [name.id, name]));
const namesBySlug = new Map<string, NameRecord>(names.map((name) => [name.slug, name]));

export function getNameById(id: number): NameRecord | undefined {
  return namesById.get(id);
}

export function getNameBySlug(slug: string): NameRecord | undefined {
  return namesBySlug.get(slug);
}

export function isValidNameSlugSegment(segment: string): boolean {
  let slug: string;
  try {
    slug = decodeURIComponent(segment);
  } catch {
    return false;
  }
  return namesBySlug.has(slug);
}

export function getNameTranslation(name: NameRecord, locale: string): NameTranslation | undefined {
  return Object.hasOwn(name.translations, locale) ? name.translations[locale] : undefined;
}

export function resolveNameTranslation(name: NameRecord, locale: Locale, fallbackLocale: Locale) {
  const languages = locale === fallbackLocale ? [locale] : [locale, fallbackLocale];
  const candidates = languages.map(language => ({ language, entry: getNameTranslation(name, language) }));

  function field(key: keyof NameTranslation) {
    for (const { language, entry } of candidates) {
      const value = entry?.[key];
      if (value && isUsableNameText(value.text)) {
        return { ...value, text: value.text.trim(), locale: language };
      }
    }
  }
  return { meaning: field("meaning"), explanation: field("explanation") };
}

