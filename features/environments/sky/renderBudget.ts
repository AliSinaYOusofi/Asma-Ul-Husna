// Hardware hints are optional. A missing value shouldn't downgrade quality.
export function limitedGraphics(device: { hardwareConcurrency?: number; deviceMemory?: number }) {
  return (device.hardwareConcurrency ?? Infinity) <= 4 || (device.deviceMemory ?? Infinity) <= 4;
}

export function scenePixels(mobile: boolean, limited: boolean) {
  if (limited) return mobile ? 600_000 : 1_000_000;
  return mobile ? 1_000_000 : 1920 * 1080;
}

// Keep a stable 30 Hz cadence on 60, 90 and 120 Hz displays. After a stall
// start from the current frame rather than drawing a burst to catch up.
export function nextDriftFrame(now: number, deadline: number) {
  const interval = 1000 / 30;
  return (now - deadline > interval ? now : deadline) + interval;
}
