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

// Fixed seed keeps the tree line and reflections stable across hydration and navigation.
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

function ripples(seed: number, reflection: boolean) {
  const random = scatter(seed);
  return Array.from({ length: reflection ? 165 : 320 }, () => {
    const depth = random();
    const x = reflection ? 1166 + (random() + random() - 1) * (60 + depth * 175) : random() * 1440;
    const y = 90 + depth ** 1.5 * 270;
    const w = 3 + random() * (18 + 55 * depth);
    const h = 0.4 + depth * 2.8;
    return `M${Math.round(x - w / 2)} ${Math.round(y)}q${Math.round(w / 2)} -${h.toFixed(1)} ${Math.round(w)} 0q-${Math.round(w / 2)} ${h.toFixed(1)} -${Math.round(w)} 0`;
  }).join("");
}

const waves = [ripples(34, false), ripples(76, false)];
const reflections = [ripples(12, true), ripples(29, true)];

function Ocean() {
  const id = useId();
  return (
    <>
      <defs>
        <Wash id={id + "sea"} top="#83c7ce" bottom="#185674" />
        <Wash id={id + "cliff"} top="#48697a" bottom="#173c54" />
        <radialGradient id={id + "light"} cy="0" r=".5">
          <stop stopColor="#ffefc1" stopOpacity=".74" />
          <stop offset="1" stopColor="#b4ecee" stopOpacity="0" />
        </radialGradient>
      </defs>
      <path fill="#617c96" opacity=".52" d="M0 50L55 49 93 37 146 66 230 73 270 70 319 83 465 91H0ZM908 92L958 83 979 84 1003 76 1069 92ZM1250 92L1320 72 1360 70 1391 46 1440 34V95Z" />
      <path d="M0 89H1440V360H0Z" fill={`url(#${id}sea)`} />
      <path d="M906 90h520v540H906Z" fill={`url(#${id}light)`} />
      <path d="M0 89H1440" stroke="#fff4cb" strokeWidth="2" opacity=".75" />
      {waves.map((d, i) => (
        <g className={styles.wave} key={i}>
          <path d={d} fill="#c6f4ff" opacity=".45" />
          <path d={reflections[i]} fill="#fffae0" opacity=".95" />
        </g>
      ))}
      <path fill={`url(#${id}cliff)`} d="M0 26L54 43 87 46 114 75 135 79 153 99 216 111 255 127H0ZM1290 118L1350 104 1378 87 1386 63 1440 53V123Z" />
      <path fill="#133647" opacity=".72" d="M0 117L91 130 53 137 190 144 82 149 157 158 0 166ZM1440 116L1320 126 1400 131 1344 138 1440 152Z" />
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
        <Wash id={id + "far"} top="#688a91" bottom="#e1ede0" />
        <Wash id={id + "middle"} top="#365e66" bottom="#b7d3c5" />
        <Wash id={id + "near"} top="#244b51" bottom="#54847a" />
        <Wash id={id + "mist"} top="#e0eee5" bottom="#9fbfc0" />
      </defs>
      <path fill={`url(#${id}far)`} d="M0 52L79 12 124 45 142 43 220 92 273 84 310 61 359 42 393 75 419 83 500 146 584 108 650 151 731 135 792 147 855 98 878 99 995 38 1012 48 1032 46 1117 107 1262 32 1325 71 1440 4V360H0Z" />
      <path fill="#faffed" opacity=".45" d="M310 61L359 42 393 75 365 60 372 74 350 59 319 75 346 53ZM936 70L995 38 1012 48 1032 46 1067 71 1030 57 1018 65 995 49 986 76 978 58Z" />
      <path fill={`url(#${id}middle)`} d="M0 30L138 106 199 99 359 166 511 136 659 195 892 159 1008 133 1091 146 1320 55 1440 76V360H0Z" />
      <path className={styles.fog} fill={`url(#${id}mist)`} d="M-100 105Q339 198 705 158T1540 120V350H-100Z" />
      <path fill={`url(#${id}middle)`} d={forest[0]} />
      <path className={`${styles.fog} ${styles.lowFog}`} fill="#d5ebdd" d="M-100 280Q389 175 689 222T1540 178V360H-100Z" />
      <path fill={`url(#${id}near)`} d={forest[1]} />
    </>
  );
}

export function Landscape({ scene }: { scene: Exclude<EnvironmentId, "sky"> }) {
  return (
    <svg className={styles.land} viewBox="0 0 1440 360" preserveAspectRatio="none">
      {scene === "desert" ? <Dunes /> : scene === "ocean" ? <Ocean /> : <Valley />}
    </svg>
  );
}
