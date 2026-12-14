export const environmentOptions = {
  sky: { id: "sky", label: "Sky" },
} as const;

export type EnvironmentId = keyof typeof environmentOptions;
export const defaultEnvironment = "sky" satisfies EnvironmentId;
