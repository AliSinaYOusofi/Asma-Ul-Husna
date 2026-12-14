import pronunciationSources from "./pronunciation-sources.json" with { type: "json" };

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
  [1, "ar-rahman", "الرَّحْمَٰنُ", "Ar-Rahman"],
  [2, "ar-rahim", "الرَّحِيمُ", "Ar-Rahim"],
  [3, "al-malik", "الْمَلِكُ", "Al-Malik"],
  [4, "al-quddus", "الْقُدُّوسُ", "Al-Quddus"],
  [5, "as-salam", "السَّلَامُ", "As-Salam"],
  [6, "al-mumin", "الْمُؤْمِنُ", "Al-Mumin"],
  [7, "al-muhaymin", "الْمُهَيْمِنُ", "Al-Muhaymin"],
  [8, "al-aziz", "الْعَزِيزُ", "Al-Aziz"],
  [9, "al-jabbar", "الْجَبَّارُ", "Al-Jabbar"],
  [10, "al-mutakabbir", "الْمُتَكَبِّرُ", "Al-Mutakabbir"],
  [11, "al-khaliq", "الْخَٰلِقُ", "Al-Khaliq"],
  [12, "al-bari", "الْبَارِئُ", "Al-Bari"],
  [13, "al-musawwir", "الْمُصَوِّرُ", "Al-Musawwir"],
  [14, "al-ghaffar", "الْغَفَّارُ", "Al-Ghaffar"],
  [15, "al-qahhar", "الْقَهَّارُ", "Al-Qahhar"],
  [16, "al-wahhab", "الْوَهَّابُ", "Al-Wahhab"],
  [17, "ar-razzaq", "الرَّزَّاقُ", "Ar-Razzaq"],
  [18, "al-fattah", "الْفَتَّاحُ", "Al-Fattah"],
  [19, "al-aleem", "الْعَلِيمُ", "Al-Aleem"],
  [20, "al-qabid", "الْقَابِضُ", "Al-Qabid"],
  [21, "al-basit", "الْبَاسِطُ", "Al-Basit"],
  [22, "al-khafid", "الْخَافِضُ", "Al-Khafid"],
  [23, "ar-rafi", "الرَّافِعُ", "Ar-Rafi"],
  [24, "al-muizz", "الْمُعِزُّ", "Al-Muizz"],
  [25, "al-mudhill", "الْمُذِلُّ", "Al-Mudhill"],
  [26, "as-sami", "السَّمِيعُ", "As-Sami"],
  [27, "al-basir", "الْبَصِيرُ", "Al-Basir"],
  [28, "al-hakam", "الْحَكَمُ", "Al-Hakam"],
  [29, "al-adl", "الْعَدْلُ", "Al-Adl"],
  [30, "al-latif", "اللَّطِيفُ", "Al-Latif"],
  [31, "al-khabeer", "الْخَبِيرُ", "Al-Khabeer"],
  [32, "al-haleem", "الْحَلِيمُ", "Al-Haleem"],
  [33, "al-azeem", "الْعَظِيمُ", "Al-Azeem"],
  [34, "al-ghafur", "الْغَفُورُ", "Al-Ghafur"],
  [35, "ash-shakur", "الشَّكُورُ", "Ash-Shakur"],
  [36, "al-aliy", "الْعَلِيُّ", "Al-Aliy"],
  [37, "al-kabir", "الْكَبِيرُ", "Al-Kabir"],
  [38, "al-hafeez", "الْحَفِيظُ", "Al-Hafeez"],
  [39, "al-muqeet", "الْمُقِيتُ", "Al-Muqeet"],
  [40, "al-haseeb", "الْحَسِيبُ", "Al-Haseeb"],
  [41, "al-jalil", "الْجَلِيلُ", "Al-Jalil"],
  [42, "al-karim", "الْكَرِيمُ", "Al-Karim"],
  [43, "ar-raqib", "الرَّقِيبُ", "Ar-Raqib"],
  [44, "al-mujib", "الْمُجِيبُ", "Al-Mujib"],
  [45, "al-wasi", "الْوَاسِعُ", "Al-Wasi"],
  [46, "al-hakim", "الْحَكِيمُ", "Al-Hakim"],
  [47, "al-wadud", "الْوَدُودُ", "Al-Wadud"],
  [48, "al-majid-glorious", "الْمَجِيدُ", "Al-Majīd"],
  [49, "al-baith", "الْبَاعِثُ", "Al-Baith"],
  [50, "ash-shahid", "الشَّهِيدُ", "Ash-Shahid"],
  [51, "al-haqq", "الْحَقُّ", "Al-Haqq"],
  [52, "al-wakil", "الْوَكِيلُ", "Al-Wakil"],
  [53, "al-qawwiy", "الْقَوِيُّ", "Al-Qawwiy"],
  [54, "al-matin", "الْمَتِينُ", "Al-Matin"],
  [55, "al-waliyy", "الْوَلِيُّ", "Al-Waliyy"],
  [56, "al-hamid", "الْحَمِيدُ", "Al-Hamid"],
  [57, "al-muhsiy", "الْمُحْصِي", "Al-Muhsiy"],
  [58, "al-mubdi", "الْمُبْدِئُ", "Al-Mubdi"],
  [59, "al-muid", "الْمُعِيدُ", "Al-Muid"],
  [60, "al-muhyiy", "الْمُحْيِي", "Al-Muhyiy"],
  [61, "al-mumit", "الْمُمِيتُ", "Al-Mumit"],
  [62, "al-hayy", "الْحَيُّ", "Al-Hayy"],
  [63, "al-qayyum", "الْقَيُّومُ", "Al-Qayyum"],
  [64, "al-wajid", "الْوَاجِدُ", "Al-Wajid"],
  [65, "al-majid-noble", "الْمَاجِدُ", "Al-Mājid"],
  [66, "al-wahid", "الْوَاحِدُ", "Al-Wahid"],
  [67, "al-ahad", "الْأَحَدُ", "Al-Ahad"],
  [68, "as-samad", "الصَّمَدُ", "As-Samad"],
  [69, "al-qadir", "الْقَادِرُ", "Al-Qadir"],
  [70, "al-muqtadir", "الْمُقْتَدِرُ", "Al-Muqtadir"],
  [71, "al-muqaddim", "الْمُقَدِّمُ", "Al-Muqaddim"],
  [72, "al-muakhkhir", "الْمُؤَخِّرُ", "Al-Muakhkhir"],
  [73, "al-awwal", "الْأَوَّلُ", "Al-Awwal"],
  [74, "al-akhir", "الْآخِرُ", "Al-Akhir"],
  [75, "az-zahir", "الظَّاهِرُ", "Az-Zahir"],
  [76, "al-batin", "الْبَاطِنُ", "Al-Batin"],
  [77, "al-wali", "الْوَالِي", "Al-Wālī"],
  [78, "al-mutaaliy", "الْمُتَعَالِي", "Al-Mutaaliy"],
  [79, "al-barr", "الْبَرُّ", "Al-Barr"],
  [80, "at-tawwab", "التَّوَّابُ", "At-Tawwab"],
  [81, "al-muntaqim", "الْمُنْتَقِمُ", "Al-Muntaqim"],
  [82, "al-afuw", "الْعَفُوُّ", "Al-Afuw"],
  [83, "ar-rauf", "الرَّءُوفُ", "Ar-Rauf"],
  [84, "malik-al-mulk", "مَالِكُ الْمُلْكِ", "Malik-Ul-Mulk"],
  [85, "dhu-al-jalali-wal-ikram", "ذُو الْجَلَالِ وَالْإِكْرَامِ", "Dhū al-Jalāli wal-Ikrām"],
  [86, "al-muqsit", "الْمُقْسِطُ", "Al-Muqsit"],
  [87, "al-jami", "الْجَامِعُ", "Al-Jami"],
  [88, "al-ghaniy", "الْغَنِيُّ", "Al-Ghaniy"],
  [89, "al-mughniy", "الْمُغْنِي", "Al-Mughniy"],
  [90, "al-mani", "الْمَانِعُ", "Al-Mani"],
  [91, "ad-darr", "الضَّارُّ", "Ad-Darr"],
  [92, "an-nafi", "النَّافِعُ", "An-Nafi"],
  [93, "an-nur", "النُّورُ", "An-Nur"],
  [94, "al-hadiy", "الْهَادِي", "Al-Hadiy"],
  [95, "al-badi", "الْبَدِيعُ", "Al-Badi"],
  [96, "al-baqiy", "الْبَاقِي", "Al-Baqiy"],
  [97, "al-warith", "الْوَارِثُ", "Al-Warith"],
  [98, "ar-rashid", "الرَّشِيدُ", "Ar-Rashid"],
  [99, "as-sabur", "الصَّبُورُ", "As-Sabur"],
] as const;

export type NameId = (typeof identities)[number][0];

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
  20: "The Withholder, The Restrainer",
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
  58: "The Originator, The Initiator",
  59: "The Restorer, The Reviver",
  60: "The Giver of Life",
  61: "The Taker of Life, The Causer of Death",
  62: "The Ever-Living",
  63: "The Sustainer, The Self-Subsisting",
  64: "The Ever-Wealthy, The Self-Sufficient",
  65: "The Noble, The Generous",
  66: "The One, The Indivisible",
  67: "The Unique, The Only One",
  68: "The Self-Subsisting, The One Upon Whom All Depend",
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
  90: "The Withholder",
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

    return {
      id,
      slug,
      arabic,
      transliteration,
      translations: {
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

export function getNameTranslation(name: NameRecord, locale: string): NameTranslation | undefined {
  return Object.hasOwn(name.translations, locale) ? name.translations[locale] : undefined;
}

