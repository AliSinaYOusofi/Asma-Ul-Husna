export const autoPlayPaces = {
  quick: { label: "4 seconds", readingMs: 4_000 },
  standard: { label: "6 seconds (default)", readingMs: 6_000 },
  relaxed: { label: "9 seconds", readingMs: 9_000 },
  slow: { label: "12 seconds", readingMs: 12_000 },
} as const;

export const autoPlayPaceOptions = { ...autoPlayPaces, custom: { label: "Custom" } } as const;

export const autoPlayDurationUnits = {
  seconds: { label: "Seconds", milliseconds: 1_000 },
  minutes: { label: "Minutes", milliseconds: 60_000 },
  hours: { label: "Hours", milliseconds: 3_600_000 },
} as const;

export type CustomAutoPlayPace = Readonly<{
  amount: number;
  unit: keyof typeof autoPlayDurationUnits;
}>;

export const autoPlayTransitions = {
  calligraphy: { label: "Calligraphy reveal" },
  fade: { label: "Simple fade" },
} as const;

export type AutoPlaySettings = Readonly<{
  pace: keyof typeof autoPlayPaceOptions;
  customPace: CustomAutoPlayPace;
  transition: keyof typeof autoPlayTransitions;
}>;

export const defaultAutoPlaySettings: AutoPlaySettings = {
  pace: "standard",
  customPace: { amount: 6, unit: "seconds" },
  transition: "calligraphy",
};

export function getCustomAutoPlayReadingMs({ amount, unit }: CustomAutoPlayPace): number | null {
  const milliseconds = amount * autoPlayDurationUnits[unit].milliseconds;
  const readingMs = Math.round(milliseconds);
  return milliseconds >= 1 && Number.isSafeInteger(readingMs) ? readingMs : null;
}

export function getAutoPlayReadingMs({ pace, customPace }: AutoPlaySettings): number {
  return pace === "custom"
    ? getCustomAutoPlayReadingMs(customPace) ?? autoPlayPaces.standard.readingMs
    : autoPlayPaces[pace].readingMs;
}
