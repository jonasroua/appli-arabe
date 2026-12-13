import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { LESSONS } from '@/content';
import type { Exercise } from '@/lib/exercises';
import { Card, Grade, addDays, daysBetween, localDate, newCard, review } from '@/lib/srs';

const KEY = 'appli-arabe/progress/v1';

export type Visibility = 'always' | 'after' | 'never';

export interface Settings {
  showAr: Visibility;
  showHe: Visibility;
  showLat: Visibility;
  autoplay: boolean;
  slowDefault: boolean;
  dailyGoalLessons: number;
}

export interface ItemResult {
  errors: number;
  recall?: Grade;
}

export interface LessonRun {
  lessonId: string;
  queue: Exercise[];
  index: number;
  results: Record<string, ItemResult>;
  firstGrades: Record<string, Grade>;
  xp: number;
}

export interface ProgressState {
  version: 1;
  cards: Record<string, Card>;
  completedLessons: string[];
  forceUnlocked: string[];
  run: LessonRun | null;
  xpByDay: Record<string, number>;
  streak: { count: number; last: string | null; jokers: string[] };
  settings: Settings;
}

export const DEFAULT_SETTINGS: Settings = {
  showAr: 'always',
  showHe: 'always',
  showLat: 'never',
  autoplay: true,
  slowDefault: false,
  dailyGoalLessons: 1,
};

const initial = (): ProgressState => ({
  version: 1,
  cards: {},
  completedLessons: [],
  forceUnlocked: [],
  run: null,
  xpByDay: {},
  streak: { count: 0, last: null, jokers: [] },
  settings: DEFAULT_SETTINGS,
});

/** Série de jours, avec 1 joker par semaine pour un jour manqué (SPEC § 11). */
function bumpStreak(s: ProgressState['streak'], today: string): ProgressState['streak'] {
  if (s.last === today) return s;
  if (!s.last) return { ...s, count: 1, last: today };
  const gap = daysBetween(s.last, today);
  const jokerFree = !s.jokers.some((d) => daysBetween(d, today) < 7);
  if (gap === 1) return { ...s, count: s.count + 1, last: today };
  if (gap === 2 && jokerFree) return { count: s.count + 1, last: today, jokers: [...s.jokers.slice(-4), addDays(today, -1)] };
  return { ...s, count: 1, last: today };
}

export function currentStreak(s: ProgressState['streak'], today = localDate()): number {
  if (!s.last) return 0;
  const gap = daysBetween(s.last, today);
  const jokerFree = !s.jokers.some((d) => daysBetween(d, today) < 7);
  if (gap <= 1 || (gap === 2 && jokerFree)) return s.count;
  return 0;
}

interface Ctx {
  ready: boolean;
  state: ProgressState;
  isUnlocked: (lessonId: string) => boolean;
  nextLessonId: () => string | null;
  saveRun: (run: LessonRun | null) => void;
  finishLesson: (run: LessonRun) => { xp: number };
  finishReview: (grades: Record<string, Grade>, xp: number) => { xp: number };
  forceUnlock: (lessonId: string) => void;
  updateSettings: (p: Partial<Settings>) => void;
  exportJSON: () => string;
  importJSON: (json: string) => void;
  resetAll: () => void;
}

const ProgressContext = createContext<Ctx | null>(null);

export function ProgressProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<ProgressState>(initial);
  const [ready, setReady] = useState(false);
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (raw) {
          const parsed = JSON.parse(raw) as ProgressState;
          setState({ ...initial(), ...parsed, settings: { ...DEFAULT_SETTINGS, ...parsed.settings } });
        }
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    if (ready) AsyncStorage.setItem(KEY, JSON.stringify(state)).catch(() => {});
  }, [state, ready]);

  const update = useCallback((fn: (s: ProgressState) => ProgressState) => {
    setState((s) => {
      const n = fn(s);
      stateRef.current = n;
      return n;
    });
  }, []);

  const isUnlocked = useCallback(
    (lessonId: string) => {
      const s = stateRef.current;
      const idx = LESSONS.findIndex((l) => l.id === lessonId);
      if (idx <= 0) return true;
      return s.completedLessons.includes(lessonId) || s.forceUnlocked.includes(lessonId) || s.completedLessons.includes(LESSONS[idx - 1].id);
    },
    [state],
  );

  const nextLessonId = useCallback(() => {
    const s = stateRef.current;
    if (s.run) return s.run.lessonId;
    return LESSONS.find((l) => !s.completedLessons.includes(l.id))?.id ?? null;
  }, [state]);

  const saveRun = useCallback((run: LessonRun | null) => update((s) => ({ ...s, run })), [update]);

  const finishLesson = useCallback(
    (run: LessonRun) => {
      const today = localDate();
      const lesson = LESSONS.find((l) => l.id === run.lessonId);
      const xp = run.xp + 20;
      update((s) => {
        const cards = { ...s.cards };
        for (const it of lesson?.items ?? []) {
          const r = run.results[it.id] ?? { errors: 0 };
          // Note finale : celle du rappel actif, rabaissée à « Difficile » s'il y a eu des erreurs en QCM.
          let g: Grade = r.recall ?? (r.errors ? 'fail' : 'good');
          if (r.errors && (g === 'good' || g === 'easy')) g = 'hard';
          const card = cards[it.id] ?? newCard(it.id, today);
          cards[it.id] = review(card, g, today);
        }
        return {
          ...s,
          cards,
          run: null,
          completedLessons: s.completedLessons.includes(run.lessonId) ? s.completedLessons : [...s.completedLessons, run.lessonId],
          xpByDay: { ...s.xpByDay, [today]: (s.xpByDay[today] ?? 0) + xp },
          streak: bumpStreak(s.streak, today),
        };
      });
      return { xp };
    },
    [update],
  );

  const finishReview = useCallback(
    (grades: Record<string, Grade>, xpEarned: number) => {
      const today = localDate();
      const xp = xpEarned + 10;
      update((s) => {
        const cards = { ...s.cards };
        for (const [id, g] of Object.entries(grades)) cards[id] = review(cards[id] ?? newCard(id, today), g, today);
        return { ...s, cards, xpByDay: { ...s.xpByDay, [today]: (s.xpByDay[today] ?? 0) + xp }, streak: bumpStreak(s.streak, today) };
      });
      return { xp };
    },
    [update],
  );

  const forceUnlock = useCallback((id: string) => update((s) => ({ ...s, forceUnlocked: [...s.forceUnlocked, id] })), [update]);
  const updateSettings = useCallback((p: Partial<Settings>) => update((s) => ({ ...s, settings: { ...s.settings, ...p } })), [update]);
  const exportJSON = useCallback(() => JSON.stringify(stateRef.current, null, 2), []);
  const importJSON = useCallback(
    (json: string) => {
      const parsed = JSON.parse(json) as ProgressState;
      if (parsed.version !== 1 || typeof parsed.cards !== 'object') throw new Error('Fichier de progression invalide');
      update(() => ({ ...initial(), ...parsed, settings: { ...DEFAULT_SETTINGS, ...parsed.settings } }));
    },
    [update],
  );
  const resetAll = useCallback(() => update(() => initial()), [update]);

  const value = useMemo(
    () => ({ ready, state, isUnlocked, nextLessonId, saveRun, finishLesson, finishReview, forceUnlock, updateSettings, exportJSON, importJSON, resetAll }),
    [ready, state, isUnlocked, nextLessonId, saveRun, finishLesson, finishReview, forceUnlock, updateSettings, exportJSON, importJSON, resetAll],
  );
  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}

export function useProgress() {
  const c = useContext(ProgressContext);
  if (!c) throw new Error('useProgress hors ProgressProvider');
  return c;
}
