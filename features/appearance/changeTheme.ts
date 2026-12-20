import { flushSync } from "react-dom";
import { limitedGraphics } from "@/features/environments/sky/renderBudget";
import type { AnimationPreference } from "./motion";

// On touch screens and smaller devices, blend two viewport snapshots instead
// of resolving every inherited palette color on every frame of the sunset.
export function changeTheme(motion: AnimationPreference, update: () => void) {
  if (motion === "reduced" || !document.startViewTransition ||
      !CSS.supports("selector(:active-view-transition-type(palette))") ||
      (!matchMedia("(pointer: coarse)").matches && !limitedGraphics(navigator))) {
    update();
    return;
  }
  document.startViewTransition({ types: ["palette"], update: () => flushSync(update) });
}
