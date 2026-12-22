import { persist } from "zustand/middleware";
import { createStore } from "zustand/vanilla";
import type { NameId } from "../data/names/catalog";
import { buildReviewSchedule, type RecallMode } from "../features/memorization/review-schedule";
import { isRecord, versionedLocalStorage } from "./local-storage";

export type Review = Readonly<{
  nameId: NameId;
  reviewedAt: number;
  recalled: boolean;
  mode?: RecallMode;
}>;

type Progress = Readonly<{
  lastViewedNameId: NameId | null;
  bookmarkedNameIds: readonly NameId[];
  memorizedNameIds: readonly NameId[];
  reviewHistory: readonly Review[];
  dailyGoal: number | null;
}>;

type ProgressState = {
  progress: Progress;
  setLastViewedName: (nameId: NameId | null) => void;
  setBookmarked: (nameId: NameId, bookmarked: boolean) => void;
  setMemorized: (nameId: NameId, memorized: boolean) => void;
  recordReview: (review: Review) => boolean;
  setDailyGoal: (goal: number | null) => void;
};

export const progressStorage = { key: "asma-ul-husna.progress", version: 1 } as const;
const defaults: Progress = {
  lastViewedNameId: null,
  bookmarkedNameIds: [],
  memorizedNameIds: [],
  reviewHistory: [],
  dailyGoal: null,
};

function isNameId(value: unknown): value is NameId {
  return typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= 99;
}

function readNameIds(value: unknown): NameId[] {
  return Array.isArray(value) ? [...new Set(value.filter(isNameId))] : [];
}

function readReview(value: unknown): Review | undefined {
  if (!isRecord(value)) return undefined;

  const { nameId, reviewedAt, recalled, mode } = value;
  if (
    !isNameId(nameId) ||
    typeof reviewedAt !== "number" ||
    !Number.isSafeInteger(reviewedAt) ||
    reviewedAt < 0 ||
    reviewedAt > 8.64e15 ||
    typeof recalled !== "boolean" ||
    (mode !== undefined && mode !== "meaning" && mode !== "name")
  ) {
    return undefined;
  }

  return { nameId, reviewedAt, recalled, mode: mode ?? "meaning" };
}

function validateProgress(value: unknown, fallback = defaults): Progress {
  if (!isRecord(value)) return fallback;

  const { lastViewedNameId, bookmarkedNameIds, memorizedNameIds, reviewHistory, dailyGoal } = value;
  return {
    lastViewedNameId: isNameId(lastViewedNameId) ? lastViewedNameId : null,
    bookmarkedNameIds: readNameIds(bookmarkedNameIds),
    memorizedNameIds: readNameIds(memorizedNameIds),
    reviewHistory: Array.isArray(reviewHistory)
      ? reviewHistory.map(readReview).filter((review) => review !== undefined)
      : [],
    dailyGoal: isNameId(dailyGoal) ? dailyGoal : null,
  };
}

function setMembership(ids: readonly NameId[], id: NameId, included: boolean): readonly NameId[] {
  if (!isNameId(id) || typeof included !== "boolean" || ids.includes(id) === included) return ids;
  return included ? [...ids, id] : ids.filter((entry) => entry !== id);
}

export function createProgressStore() {
  const { key, version } = progressStorage;
  const storage = versionedLocalStorage(version);
  // Keep write status outside persist so reporting a failed write never retries it.
  const saveFailed = createStore<boolean>(() => false);

  const store = createStore<ProgressState>()(
    persist(
      (set, get) => {
        function updateProgress(update: (progress: Progress) => Progress) {
          const current = get().progress;
          const stored = storage.readChangedState(key);
          const base = stored === undefined ? current : validateProgress(stored, current);
          const progress = update(base);
          if (progress !== current) saveFailed.setState(set({ progress }) === false);
        }

        return {
          progress: defaults,
          setLastViewedName: (nameId) => {
            if (nameId === null || isNameId(nameId)) {
              updateProgress((progress) => nameId === progress.lastViewedNameId
                ? progress : { ...progress, lastViewedNameId: nameId });
            }
          },
          setBookmarked: (nameId, bookmarked) =>
            updateProgress((progress) => {
              const ids = setMembership(progress.bookmarkedNameIds, nameId, bookmarked);
              return ids === progress.bookmarkedNameIds ? progress : { ...progress, bookmarkedNameIds: ids };
            }),
          setMemorized: (nameId, memorized) =>
            updateProgress((progress) => {
              const ids = setMembership(progress.memorizedNameIds, nameId, memorized);
              return ids === progress.memorizedNameIds ? progress : { ...progress, memorizedNameIds: ids };
            }),
          recordReview: (input) => {
            const review = readReview(input);
            if (!review) return false;

            let recorded = false;
            updateProgress((progress) => {
              const history = progress.reviewHistory.filter(({ nameId }) => nameId === review.nameId);
              const next = buildReviewSchedule(history, review.mode).get(review.nameId);
              if (next && next.dueAt > review.reviewedAt) return progress;

              recorded = true;
              return { ...progress, reviewHistory: [...progress.reviewHistory, review] };
            });
            return recorded;
          },
          setDailyGoal: (dailyGoal) => {
            if (dailyGoal === null || isNameId(dailyGoal)) {
              updateProgress((progress) => dailyGoal === progress.dailyGoal
                ? progress : { ...progress, dailyGoal });
            }
          },
        };
      },
      {
        name: key,
        version,
        storage,
        skipHydration: true,
        partialize: ({ progress }) => progress,
        migrate: (stored) => validateProgress(stored),
        merge: (stored, current) => ({
          ...current,
          progress: validateProgress(stored, current.progress),
        }),
      },
    ),
  );
  return Object.assign(store, { saveFailed });
}

export const progressSelectors = {
  lastViewedNameId: (state: ProgressState) => state.progress.lastViewedNameId,
  bookmarkedNameIds: (state: ProgressState) => state.progress.bookmarkedNameIds,
  memorizedNameIds: (state: ProgressState) => state.progress.memorizedNameIds,
  memorizedCount: (state: ProgressState) => state.progress.memorizedNameIds.length,
  reviewHistory: (state: ProgressState) => state.progress.reviewHistory,
  dailyGoal: (state: ProgressState) => state.progress.dailyGoal,
};
