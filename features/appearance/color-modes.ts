export const colorModes = {
  light: { label: "Light" },
  dark: { label: "Dark" },
  system: { label: "System" },
} as const;

export type ColorMode = keyof typeof colorModes;
export type Appearance = Exclude<ColorMode, "system">;

export const defaultColorMode = "system" satisfies ColorMode;
