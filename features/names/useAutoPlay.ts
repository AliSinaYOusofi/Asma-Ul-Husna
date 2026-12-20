import { useCallback, useEffectEvent, useLayoutEffect, useRef, useState } from "react";

type Clock = {
  now: () => number;
  schedule: (callback: () => void, delay: number) => () => void;
};

type ClockTiming = Readonly<{ durationMs: number; remainingMs: number; running: boolean }>;
export type ReadingTiming = ClockTiming & { readonly readingId: number };

// Each reading owns a stroke, including an immediate restart on the same Name.
let nextReadingId = 0;

// Browsers use a signed 32-bit timeout delay. Longer reading times use multiple timers.
const maxTimerDelay = 2_147_483_647;

const browserClock: Clock = {
  now: () => performance.now(),
  schedule(callback, delay) {
    const timer = window.setTimeout(callback, Math.ceil(delay));
    return () => window.clearTimeout(timer);
  },
};

export function createReadingClock(
  readingMs: number,
  onElapsed: () => void,
  clock = browserClock,
  canRun = () => true,
) {
  let remaining = readingMs;
  let deadline = 0;
  let cancelTimer: (() => void) | undefined;
  let finished = false;

  function pause() {
    if (!cancelTimer) return;
    cancelTimer();
    cancelTimer = undefined;
    remaining = Math.max(0, deadline - clock.now());
  }

  function resume() {
    if (cancelTimer || finished || !canRun()) return;
    deadline = clock.now() + remaining;
    cancelTimer = clock.schedule(() => {
      cancelTimer = undefined;
      remaining = Math.max(0, deadline - clock.now());
      if (!canRun()) return;
      if (remaining > 0) {
        resume();
        return;
      }
      finished = true;
      onElapsed();
    }, Math.min(remaining, maxTimerDelay));
  }

  function timing(): ClockTiming {
    return {
      durationMs: readingMs,
      remainingMs: cancelTimer ? Math.max(0, deadline - clock.now()) : remaining,
      running: Boolean(cancelTimer),
    };
  }

  return { pause, resume, timing };
}

export function useAutoPlay(
  readyName: string | null,
  readingMs: number,
  onElapsed: () => void,
  setTiming: (timing: ReadingTiming | null) => void,
  showProgress: boolean,
) {
  const [paused, setPaused] = useState(false);
  const manualPause = useRef(false);
  const syncClock = useRef<(() => void) | null>(null);
  const elapsed = useEffectEvent(onElapsed);

  // Rejoin the current reading when motion returns, without restarting its timer.
  useLayoutEffect(() => {
    if (showProgress) syncClock.current?.();
  }, [showProgress]);

  useLayoutEffect(() => {
    if (readyName === null) return;

    const canRun = () => !document.hidden && !manualPause.current;
    const clock = createReadingClock(readingMs, () => elapsed(), browserClock, canRun);
    const readingId = ++nextReadingId;

    function sync() {
      if (canRun()) clock.resume();
      else clock.pause();
      // Resynchronize only at clock boundaries, never render React on each frame.
      setTiming({ ...clock.timing(), readingId });
    }

    syncClock.current = sync;
    document.addEventListener("visibilitychange", sync);
    sync();

    return () => {
      clock.pause();
      setTiming(null);
      document.removeEventListener("visibilitychange", sync);
      syncClock.current = null;
    };
  }, [readingMs, readyName, setTiming]);

  const setManualPause = useCallback((value: boolean) => {
    manualPause.current = value;
    setPaused(value);
    syncClock.current?.();
  }, []);

  return { paused, setManualPause };
}
