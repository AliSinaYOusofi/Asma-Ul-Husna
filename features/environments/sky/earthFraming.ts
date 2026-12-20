// Layout offsets ignore the temporary transforms used for swipes and entrances.
export function meaningBottom(meaning?: HTMLElement) {
  let bottom = meaning?.offsetHeight ?? 0;
  for (let node: Element | null | undefined = meaning; node instanceof HTMLElement; node = node.offsetParent) {
    bottom += node.offsetTop;
  }
  return bottom;
}
