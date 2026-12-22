import type { ComponentType } from "react";
import type { Appearance, ColorMode } from "../appearance/color-modes";
import type { AnimationPreference } from "../appearance/motion";
import { environmentOptions, type EnvironmentId } from "./options";
import Sky from "./sky/Sky";

export type EnvironmentBackgroundProps = Readonly<{
  environment: EnvironmentId;
  incoming: EnvironmentId | null;
  colorMode: ColorMode;
  animation: AnimationPreference;
}>;

type EnvironmentDefinition<Id extends EnvironmentId> = Readonly<{
  id: Id;
  label: string;
  Background: ComponentType<EnvironmentBackgroundProps>;
  appearances: Readonly<Record<Appearance, Readonly<{ foreground: string }>>>;
}>;

function scene<Id extends EnvironmentId>(id: Id, light: string, dark: string): EnvironmentDefinition<Id> {
  return {
    id,
    label: environmentOptions[id].label,
    Background: Sky,
    appearances: { light: { foreground: light }, dark: { foreground: dark } },
  };
}

export const environments = {
  sky: scene("sky", "#0b3045", "#fff4de"),
  desert: scene("desert", "#442336", "#fff1d4"),
  ocean: scene("ocean", "#10384a", "#fff6e2"),
  valley: scene("valley", "#163c3b", "#fff4de"),
  // "milky-way": scene("milky-way", "#172743", "#fff2d9"),
  earth: scene("earth", "#172743", "#fff2d9"),
} satisfies { [Id in EnvironmentId]: EnvironmentDefinition<Id> };
