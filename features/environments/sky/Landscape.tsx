import { useId } from "react";
import type { EnvironmentId } from "../options";
import styles from "./Landscape.module.css";

function Wash({ id, top, bottom }: { id: string; top: string; bottom: string }) {
  return (
    <linearGradient id={id} x2="0" y2="1">
      <stop stopColor={top} />
      <stop offset="1" stopColor={bottom} />
    </linearGradient>
  );
}

// Keep the tree line stable across hydration and navigation.
function scatter(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
}

function Dunes() {
  const id = useId();
  return (
    <>
      <defs>
        <Wash id={id + "sand"} top="#ffcc82" bottom="#cb6c54" />
        <Wash id={id + "shade"} top="#ae5044" bottom="#703346" />
        <Wash id={id + "gold"} top="#ffbb67" bottom="#cb6240" />
        <Wash id={id + "near"} top="#8a3f40" bottom="#492538" />
      </defs>
      <path fill="#dc8064" opacity=".54" d="M0 69Q94 51 206 85T459 102Q598 82 807 110T1140 85Q1301 48 1440 75V360H0Z" />
      <path fill={`url(#${id}sand)`} d="M0 117C242 147 247 51 444 101S693 171 956 125S1297 64 1440 118V360H0Z" />
      <path fill="#a44848" opacity=".55" d="M410 94C532 115 506 186 785 146Q676 201 441 165L297 129Q358 86 410 94" />
      <path fill={`url(#${id}shade)`} d="M0 68C263 98 239 183 554 169S786 91 1017 150S1301 191 1440 115V360H0Z" />
      <path fill={`url(#${id}gold)`} d="M0 68C204 90 217 149 394 166C174 147 244 257 0 267Z" />
      <path fill={`url(#${id}sand)`} d="M0 263C213 259 323 142 597 180S872 269 1120 164Q1300 92 1440 126V360H0Z" />
      <path fill={`url(#${id}shade)`} d="M1440 126C1264 87 1218 252 916 232S407 167 259 209Q576 159 643 360H1440Z" />
      <path fill={`url(#${id}gold)`} d="M0 159C297 172 310 288 703 283S1215 183 1440 187V360H0Z" />
      <path fill={`url(#${id}near)`} d="M0 159C193 190 131 283 590 298S1068 218 1440 254V360H0Z" />
      <g fill="none" stroke="#ffe2a3" strokeWidth="1.8" opacity=".65">
        <path d="M0 68C263 98 239 183 554 169S786 91 1017 150" />
        <path d="M0 263C213 259 323 142 597 180S872 269 1120 164Q1300 92 1440 126" />
        <path d="M0 159C297 172 310 288 703 283S1215 183 1440 187" />
      </g>
      <g fill="none" stroke="#ffe4ab" opacity=".14">
        {Array.from({ length: 12 }, (_, i) => (
          <path key={i} d={`M${3 * i} ${182 + 7 * i} Q${220 - i * 4} ${210 + i * 8} 420 ${296 + i * 5}`} />
        ))}
      </g>
    </>
  );
}

function ridge(seed: number, start: number, slope: number) {
  const random = scatter(seed);
  let line = "M0 360";
  for (let x = 0; x <= 1440; x += 4) {
    const y = start + slope * (1 - Math.abs(x - 720) / 720)
      + 18 * Math.sin(x / 93 + seed) + 7 * Math.sin(x / 27) + 3 * random();
    const h = 3 + random() ** 2 * 23 * (1 - Math.min(1, x / 720) * 0.4);
    line += `L${x} ${Math.round(y)}l-1 -${Math.round(h * 0.4)} 2 1 1 -${Math.round(h * 0.6)} 2 ${Math.round(h)}`;
  }
  return line + "V360Z";
}

const forest = [ridge(37, 98, 157), ridge(49, 176, 161)];

function Valley() {
  const id = useId();
  return (
    <>
      <defs>
        <Wash id={id + "middle"} top="#365e66" bottom="#b7d3c5" />
        <Wash id={id + "near"} top="#244b51" bottom="#54847a" />
        <Wash id={id + "mist"} top="#e0eee5" bottom="#9fbfc0" />
      </defs>
      <path className={styles.fog} fill={`url(#${id}mist)`} d="M-100 105Q339 198 705 158T1540 120V350H-100Z" />
      <path fill={`url(#${id}middle)`} d={forest[0]} />
      <path className={`${styles.fog} ${styles.lowFog}`} fill="#d5ebdd" d="M-100 280Q389 175 689 222T1540 178V360H-100Z" />
      <path fill={`url(#${id}near)`} d={forest[1]} />
    </>
  );
}

export function Landscape({ scene }: { scene: Exclude<EnvironmentId, "sky" | "ocean"> }) {
  return (
    <svg className={styles.land} viewBox="0 0 1440 360" preserveAspectRatio="none">
      {scene === "desert" ? <Dunes /> : <Valley />}
    </svg>
  );
}
