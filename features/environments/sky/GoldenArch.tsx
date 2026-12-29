import { AnimatePresence, usePresence } from "motion/react";
import { useId, useLayoutEffect, useRef, type CSSProperties } from "react";
import type { ReadingTiming } from "@/features/names/useAutoPlay";
import { useReadingTiming } from "@/stores/StoreProvider";
import styles from "./GoldenArch.module.css";

type Point = [number, number];
type Curve = [Point, Point, Point];

// Each pair of curves bounds one strip of inlay, from the crown to the upright.
const outer: Curve[] = [
  [[440, 10], [374, 82], [240, 151]],
  [[240, 151], [10, 277], [10, 453]],
];
const inner: Curve[] = [
  [[440, 27], [374, 98], [246, 163]],
  [[246, 163], [24, 284], [24, 455]],
];

function outline([top, side]: Curve[]) {
  return `M${top[0]} Q${top[1]} ${top[2]} Q${side[1]} ${side[2]} V899`;
}

function point([a, b, c]: Curve, t: number) {
  const u = 1 - t;
  return a.map((v, i) => (u * u * v + 2 * u * t * b[i] + t * t * c[i]).toFixed(2));
}

// Cross two strands between the rails. Leave the joints clear for the star motifs.
function lattice(section: number, divisions: number) {
  return [0, 1].map((phase) => {
    const points = Array.from({ length: divisions - 1 }, (_, i) => {
      const rail = (i + phase) % 2 ? outer : inner;
      return point(rail[section], (i + 1) / divisions);
    });
    return `M${points.join(" L")}`;
  }).join(" ");
}

const outerLine = outline(outer);
const innerLine = outline(inner);
const inlay = `${lattice(0, 19)} ${lattice(1, 33)}`;
const star = "M0-16 5-11 11-11 11-5 16 0 11 5 11 11 5 11 0 16-5 11-11 11-11 5-16 0-11-5-11-11-5-11Z";

function Pendant() {
  return (
    <svg className={styles.pendant} viewBox="-40 -40 80 80" fill="none" stroke="currentColor">
      <path d="M0-40V-29 M0 25V32" />
      <path d="M0-35 3-31 0-27-3-31Z M0 30 3 35 0 40-3 35Z" fill="currentColor" />
      <g transform="translate(0 -2)">
        <path d={star} transform="scale(1.62)" strokeWidth=".85" />
        {Array.from({ length: 8 }, (_, i) => (
          <path key={i} d="M0-24 6-10 0-5-6-10Z" transform={`rotate(${45 * i})`} />
        ))}
        <path d={star} transform="scale(.45)" fill="currentColor" />
        <circle r="2.4" className={styles.jewel} stroke="none" />
      </g>
    </svg>
  );
}

// The backing follows the full band. Reading progress stops above the cloud bank.
function archBand(bottom: number) {
  return `M863 ${bottom}V454Q863 280.5 637 157Q506 90 440 18.5Q374 90 243 157Q17 280.5 17 454V${bottom}`;
}
const progressPath = archBand(622);
const backingPath = archBand(899);
// At low heights only the uprights and the lower half of the curves are visible.
const progressSide = "M17 622V454Q17 367.25 73.5 293";

function ReadingProgress() {
  const timing = useReadingTiming();
  return (
    <AnimatePresence>
      {timing && <ProgressStroke key={timing.readingId} timing={timing} />}
    </AnimatePresence>
  );
}

function ProgressStroke({ timing }: { timing: ReadingTiming }) {
  const [present, remove] = usePresence();
  const stroke = useRef<SVGSVGElement>(null);

  // The dash animation is frozen on exit. Only wait for the opacity transition,
  // which can be absent with reduced motion or an immediate stop.
  useLayoutEffect(() => {
    if (present || !stroke.current) return;
    const fade = stroke.current.getAnimations().find(animation =>
      "transitionProperty" in animation && animation.transitionProperty === "opacity"
    );
    let cancelled = false;
    const finish = () => { if (!cancelled) remove(); };
    void Promise.resolve(fade?.finished).then(finish, finish);
    return () => { cancelled = true; };
  }, [present, remove]);

  const style = {
    "--remaining": timing.remainingMs / timing.durationMs,
    "--reading-time": `${timing.remainingMs}ms`,
    "--progress-in": `${Math.min(240, timing.durationMs / 4)}ms`,
  } as CSSProperties;

  return (
    <svg ref={stroke} className={styles.progress} viewBox="0 0 880 900" preserveAspectRatio="none" fill="none"
      data-running={timing.running} data-leaving={!present || undefined} style={style}>
      <path className={styles.full} d={progressPath} pathLength="1" />
      <g className={styles.sides}>
        <path d={progressSide} pathLength="1" />
        <path d={progressSide} pathLength="1" transform="translate(880) scale(-1 1)" />
      </g>
    </svg>
  );
}

export function GoldenArch() {
  const gold = useId();
  return (
    <div className={styles.arch}>
      <svg className={styles.frame} viewBox="0 0 880 900" preserveAspectRatio="none" fill="none">
        <defs>
          <linearGradient id={gold} gradientUnits="userSpaceOnUse" x1="440" y1="0" x2="110" y2="580">
            <stop stopColor="var(--gold-high)" />
            <stop offset=".12" stopColor="var(--gold-mid)" />
            <stop offset=".24" stopColor="var(--gold-low)" />
            <stop offset=".33" stopColor="var(--gold-high)" />
            <stop offset=".48" stopColor="var(--gold-mid)" />
            <stop offset=".65" stopColor="var(--gold-low)" />
            <stop offset=".79" stopColor="var(--gold-high)" />
            <stop offset="1" stopColor="var(--gold-mid)" />
          </linearGradient>
          <linearGradient id={`${gold}-inner`} href={`#${gold}`}>
            <stop stopColor="var(--gold-mid)" />
            <stop offset="1" stopColor="color-mix(in srgb, var(--gold-mid), var(--gold-low) 65%)" />
          </linearGradient>
        </defs>
        <g className={styles.inlay}>
          <path className={styles.backing} d={backingPath} />
        </g>
        {[false, true].map((mirror) => (
          <g key={String(mirror)} transform={mirror ? "translate(880) scale(-1 1)" : undefined} stroke={`url(#${gold})`}>
            <path className={styles.outer} d={outerLine} pathLength="1" />
            <path className={styles.inner} data-environment-entrance="" d={innerLine} pathLength="1" stroke={`url(#${gold}-inner)`} />
            <g className={styles.inlay}>
              <path className={styles.weave} d={inlay} />
              <g transform="translate(243 157)" stroke="currentColor">
                <path d={star} />
                <path d="M0-11 11 0 0 11-11 0Z M-7-7H7V7H-7Z" />
                <circle r="2.6" fill="currentColor" />
              </g>
              <path d="M17 431 24 453 17 475 10 453Z M17 447 20 453 17 459 14 453Z" />
            </g>
          </g>
        ))}
        <path className={styles.chain} d="M440 27V55 M440 10 444 19 440 27 436 19Z" stroke="currentColor" />
      </svg>
      <Pendant />
      <ReadingProgress />
    </div>
  );
}
