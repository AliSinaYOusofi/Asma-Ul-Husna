import { ViewTransition, type ComponentProps } from "react";
import Link from "next/link";

// Only explicit page links participate. In-reader steps, Auto Play URL updates
// and late Suspense reveals already have their own motion.
const pageMotion = { default: "none", navigate: "page" };

export function PageLink(props: ComponentProps<typeof Link>) {
  return <Link {...props} transitionTypes={["navigate"]} />;
}

// Independent snapshots prevent the tall directory stretching into a short page.
export function PageMain(props: ComponentProps<"main">) {
  return (
    <ViewTransition default="none" enter={pageMotion} exit={pageMotion}>
      <main id="main-content" tabIndex={-1} {...props} />
    </ViewTransition>
  );
}
