export const animationOptions = {
  system: { label: "Follow device setting" },
  reduced: { label: "Reduce motion" },
} as const;

export type AnimationPreference = keyof typeof animationOptions;
export const defaultAnimation = "system" satisfies AnimationPreference;
