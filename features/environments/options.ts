export const environmentOptions = {
  sky: { id: "sky", label: "Sky" },
  desert: { id: "desert", label: "Sunset dunes" },
  ocean: { id: "ocean", label: "Moonlit ocean" },
  valley: { id: "valley", label: "Misty valley" },
  // Temporarily disabled for performance. Saved selections fall back to Sky.
  // "milky-way": { id: "milky-way", label: "Milky Way" },
  earth: { id: "earth", label: "Earth" },
} as const;

export type EnvironmentId = keyof typeof environmentOptions;
export const defaultEnvironment = "sky" satisfies EnvironmentId;
