import { preferenceStorage } from "@/stores/preferences";

// Only explicit saved choices need pre-paint overrides. CSS handles System.
const initialize = `
try {
  const saved = JSON.parse(localStorage.getItem(${JSON.stringify(preferenceStorage.key)}) || "null");
  const version = saved?.version === undefined ? 0 : saved.version;
  const mode = saved?.state?.colorMode;
  if (Number.isSafeInteger(version) && version >= 0 && version <= ${preferenceStorage.version}) {
    if (mode === "light" || mode === "dark") {
      document.documentElement.dataset.initialColorMode = mode;
    }
    if (saved?.state?.animation === "reduced") {
      document.documentElement.dataset.initialAnimation = "reduced";
    }
  }
} catch {}
`;

export function InitialColorMode() {
  return <script dangerouslySetInnerHTML={{ __html: initialize }} />;
}
