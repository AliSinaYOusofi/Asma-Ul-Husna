type SvgDisplayStyle<Id extends string> = Readonly<{
  id: Id;
  label: string;
  kind: "svg";
  resolveAsset: (nameId: number) => string | undefined;
}>;

function svgStyle<Id extends string>(id: Id, label: string): SvgDisplayStyle<Id> {
  return {
    id,
    label,
    kind: "svg",
    resolveAsset(nameId) {
      if (!Number.isInteger(nameId) || nameId < 1 || nameId > 99) {
        return undefined;
      }

      // The preserved originals omit the shadda on the wāw in Qur'an 2:37.
      if (nameId === 80) return undefined;

      const filename = String(nameId).padStart(2, "0");
      return `/assets/names/${id}/${filename}.svg`;
    },
  };
}

export const nameDisplayStyles = {
  lateef: svgStyle("lateef", "Lateef Bold"),
  scheherazade: svgStyle("scheherazade", "Scheherazade New Bold"),
} as const;

export type NameDisplayStyleId = keyof typeof nameDisplayStyles;

export const defaultNameDisplayStyle = "lateef" satisfies NameDisplayStyleId;

export function resolveNameArtwork(styleId: string, nameId: number): string | undefined {
  const style = Object.hasOwn(nameDisplayStyles, styleId)
    ? nameDisplayStyles[styleId as NameDisplayStyleId]
    : nameDisplayStyles[defaultNameDisplayStyle];

  return style.resolveAsset(nameId);
}
