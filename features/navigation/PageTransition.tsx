import { ViewTransition, type ComponentProps } from "react";
export { PageLink } from "./PageLink";

// Only explicit page links participate. In-reader steps, Auto Play URL updates
// and late Suspense reveals already have their own motion.
const pageMotion = { default: "none", navigate: "page" };

// Independent snapshots prevent the tall directory stretching into a short page.
export function PageMain(props: ComponentProps<"main">) {
  return (
    <ViewTransition default="none" enter={pageMotion} exit={pageMotion}>
      <main id="main-content" tabIndex={-1} {...props} />
    </ViewTransition>
  );
}
