const swipeDistance = 50;
const swipeRatio = 1.5;

export function measureSwipe(dx: number, dy: number, hasPrevious: boolean, hasNext: boolean, locked = false, origin = 0) {
  const x = Math.abs(dx);
  const y = Math.abs(dy);
  const vertical = !locked && y >= 12 && y > x;
  const horizontal = locked || (x >= 6 && x >= y * swipeRatio);
  // A second touch starts at the painted offset. Lock using the new gesture,
  // but apply edge resistance and choose a destination in track coordinates.
  const position = origin + dx;
  const available = position < 0 ? hasNext : hasPrevious;
  const direction = position < 0 ? "next" : "previous";

  // Keep a one-to-one drag except where there is no neighboring Name.
  const offset = available ? position : 7 * Math.tanh(position / 24);
  return {
    vertical,
    offset: horizontal ? offset : 0,
    destination: horizontal && available && Math.abs(position) >= swipeDistance ? direction : null,
  } as const;
}

export function settleDuration(remaining: number, width: number, velocity: number) {
  // Preserve momentum on a flick, with a short ease-out for a near-complete drag.
  const distance = Math.abs(remaining);
  const speed = Math.max(0, Math.sign(remaining) * velocity);
  const duration = 180 + 150 * Math.min(1, distance / width);
  return speed > 0 ? Math.max(120, Math.min(duration, 2 * distance / speed)) : duration;
}
