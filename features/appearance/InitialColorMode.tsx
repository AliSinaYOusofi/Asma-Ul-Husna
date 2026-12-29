import { progressStorage } from "@/stores/progress";
import { preferenceStorage } from "@/stores/preferences";
import { defaultEnvironment, environmentOptions } from "@/features/environments/options";

const savedScenes = Object.keys(environmentOptions).filter((id) => id !== defaultEnvironment);

// Only explicit saved choices need pre-paint overrides. CSS handles System.
const initialize = `
try {
  const home = "/" + document.documentElement.lang;
  if (location.pathname === "/" || location.pathname === home || location.pathname === home + "/") {
    const progress = JSON.parse(localStorage.getItem(${JSON.stringify(progressStorage.key)}) || "null");
    if (progress?.state?.lastViewedNameId > 1) document.documentElement.dataset.resume = "";
  }
} catch {}
try {
  const saved = JSON.parse(localStorage.getItem(${JSON.stringify(preferenceStorage.key)}) || "null");
  const version = saved?.version === undefined ? 0 : saved.version;
  const mode = saved?.state?.colorMode;
  if (Number.isSafeInteger(version) && version >= 0 && version <= ${preferenceStorage.version}) {
    if (mode === "light" || mode === "dark") {
      document.documentElement.dataset.initialColorMode = mode;
    }
    // The server always renders the default scene. Hold back a different
    // saved scene until the store is ready instead of flashing the wrong one.
    if (${JSON.stringify(savedScenes)}.includes(saved?.state?.environment)) {
      document.documentElement.dataset.initialEnvironment = saved.state.environment;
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
