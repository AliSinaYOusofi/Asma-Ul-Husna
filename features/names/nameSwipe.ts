const swipeDistance = 50;
const swipeRatio = 1.5;

export function measureSwipe(dx: number, dy: number, hasPrevious: boolean, hasNext: boolean) {
  const x = Math.abs(dx);
  const y = Math.abs(dy);
  const vertical = y >= 12 && y > x;
  const horizontal = x >= 6 && x >= y * swipeRatio;
  const available = dx < 0 ? hasNext : hasPrevious;
  const direction = dx < 0 ? "next" : "previous";

  // Ease into resistance before the text can reach the navigation arrows.
  const limit = available ? 24 : 7;
  return {
    vertical,
    offset: horizontal ? limit * Math.tanh(dx / 80) : 0,
    destination: horizontal && available && x >= swipeDistance ? direction : null,
  } as const;
}
