import { flushSync } from "react-dom";

// Removing a saved name also unmounts its button. Capture the old row before
// the store update, then let the remaining rows move into their new positions.
export function removeSavedName(button: HTMLButtonElement, remove: () => void) {
  // The last card fades with the whole list as the empty panel takes over.
  if (button.closest("[data-saved-names]")?.childElementCount === 1
    || !button.closest('[data-animation="system"]') || matchMedia("(prefers-reduced-motion: reduce)").matches
    || !document.startViewTransition || !CSS.supports("view-transition-name: match-element")
    || !CSS.supports("selector(:active-view-transition-type(remove-name))")) {
    remove();
    return;
  }
  document.startViewTransition({ types: ["remove-name"], update: () => flushSync(remove) });
}
