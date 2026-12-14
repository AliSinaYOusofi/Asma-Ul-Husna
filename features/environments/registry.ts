import type { ComponentType } from "react";
import type { Appearance, ColorMode } from "../appearance/color-modes";
import type { AnimationPreference } from "../appearance/motion";
import { environmentOptions, type EnvironmentId } from "./options";
import Sky from "./sky/Sky";

export type EnvironmentBackgroundProps = Readonly<{
  colorMode: ColorMode;
  animation: AnimationPreference;
}>;

type EnvironmentDefinition<Id extends EnvironmentId> = Readonly<{
  id: Id;
  label: string;
  Background: ComponentType<EnvironmentBackgroundProps>;
  appearances: Readonly<Record<Appearance, Readonly<{ foreground: string }>>>;
}>;

export const environments = {
  sky: {
    ...environmentOptions.sky,
    Background: Sky,
    appearances: {
      light: { foreground: "#0b3045" },
      dark: { foreground: "#fff4de" },
    },
  },
} as const satisfies { [Id in EnvironmentId]: EnvironmentDefinition<Id> };
