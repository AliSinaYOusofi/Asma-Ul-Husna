import type { EnvironmentId } from "../options";

// A third selection takes over after the nearer end of the current dissolve.
// At 5x this takes at most 105ms, without mounting another full-screen layer.
export function scenePlaybackRate(
  base: EnvironmentId,
  incoming: EnvironmentId,
  selected: EnvironmentId,
  progress: number,
): number {
  if (selected === base) return -1;
  if (selected === incoming) return 1;
  return progress < 0.5 ? -5 : 5;
}
