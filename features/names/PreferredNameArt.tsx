"use client";

import { usePreferences } from "@/stores/StoreProvider";
import { preferenceSelectors } from "@/stores/preferences";
import type { NameRecord } from "@/data/names/catalog";
import NameArt from "./NameArt";

export function PreferredNameArt({ name, homeEntrance }: { name: Pick<NameRecord, "id" | "arabic">; homeEntrance?: boolean }) {
  const displayStyle = usePreferences(preferenceSelectors.displayStyle);
  return <NameArt name={name} displayStyle={displayStyle} homeEntrance={homeEntrance} />;
}
