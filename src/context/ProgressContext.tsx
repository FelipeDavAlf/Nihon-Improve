import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type {
  ItemProgress,
  Lesson,
  TrackableItemType,
  UserProgress,
  UserSettings,
} from '../types/curriculum';

const STORAGE_KEY = 'nihongo_improve_progress_v1';

const DEFAULT_SETTINGS: UserSettings = {
  theme: 'dark',
  readingMode: 'kana_only',
  showRomajiByDefault: false,
  hapticsEnabled: true,
};

const DEFAULT_PROGRESS: UserProgress = {
  totalXp: 0,
  dailyStreak: 0,
  lastPracticeDate: null,
  completedSessions: 0,
  itemStats: {},
  settings: DEFAULT_SETTINGS,
};

function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getYesterdayDateKey(): string {
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  return getLocalDateKey(yesterday);
}

function loadStoredProgress(): UserProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<UserProgress>;
    return {
      totalXp: typeof parsed.totalXp === 'number' ? parsed.totalXp : 0,
      dailyStreak: typeof parsed.dailyStreak === 'number' ? parsed.dailyStreak : 0,
      lastPracticeDate:
        typeof parsed.lastPracticeDate === 'string' ? parsed.lastPracticeDate : null,
      completedSessions:
        typeof parsed.completedSessions === 'number' ? parsed.completedSessions : 0,
      itemStats:
        parsed.itemStats && typeof parsed.itemStats === 'object' ? parsed.itemStats : {},
      settings: {
        theme: parsed.settings?.theme === 'light' ? 'light' : 'dark',
        readingMode:
          parsed.settings?.readingMode === 'kanji_furigana' ||
          parsed.settings?.readingMode === 'kanji_only'
            ? parsed.settings.readingMode
            : 'kana_only',
        showRomajiByDefault: Boolean(parsed.settings?.showRomajiByDefault),
        hapticsEnabled:
          typeof parsed.settings?.hapticsEnabled === 'boolean'
            ? parsed.settings.hapticsEnabled
            : true,
      },
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

interface ProgressContextValue {
  progress: UserProgress;
  recordAnswer: (
    itemId: string,
    itemType: TrackableItemType,
    lessonId: number,
    isCorrect: boolean
  ) => void;
  completeSession: (xpEarned: number) => void;
  updateSettings: (partial: Partial<UserSettings>) => void;
  exportProgressJson: () => string;
  importProgressJson: (rawJson: string) => { ok: boolean; error?: string };
  resetProgress: () => void;
  getLessonMasteryPercent: (lesson: Lesson) => number;
  getReviewItems: () => ItemProgress[];
}

const ProgressContext = createContext<ProgressContextValue | undefined>(undefined);

export const ProgressProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [progress, setProgress] = useState<UserProgress>(() => loadStoredProgress());

  // Persist progress to localStorage on every update
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // Ignore storage quota failures silently in offline mode
    }
  }, [progress]);

  // Apply dark/light theme class to root element and update mobile status bar theme color
  useEffect(() => {
    const root = document.documentElement;
    const isDark = progress.settings.theme === 'dark';
    root.classList.toggle('dark', isDark);

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', isDark ? '#0f172a' : '#f8fafc');
    }
  }, [progress.settings.theme]);

  const recordAnswer = useCallback(
    (
      itemId: string,
      itemType: TrackableItemType,
      lessonId: number,
      isCorrect: boolean
    ) => {
      setProgress((prev) => {
        const existing = prev.itemStats[itemId];
        const nextStat: ItemProgress = {
          itemId,
          itemType,
          lessonId,
          correctCount: (existing?.correctCount ?? 0) + (isCorrect ? 1 : 0),
          wrongCount: (existing?.wrongCount ?? 0) + (isCorrect ? 0 : 1),
          needsReview: !isCorrect,
          lastPracticedAt: new Date().toISOString(),
        };

        return {
          ...prev,
          itemStats: {
            ...prev.itemStats,
            [itemId]: nextStat,
          },
        };
      });
    },
    []
  );

  const completeSession = useCallback((xpEarned: number) => {
    setProgress((prev) => {
      const today = getLocalDateKey();
      const yesterday = getYesterdayDateKey();

      let nextStreak = prev.dailyStreak;
      if (prev.lastPracticeDate === today) {
        nextStreak = Math.max(1, prev.dailyStreak);
      } else if (prev.lastPracticeDate === yesterday) {
        nextStreak = prev.dailyStreak + 1;
      } else {
        nextStreak = 1;
      }

      return {
        ...prev,
        totalXp: prev.totalXp + xpEarned,
        dailyStreak: nextStreak,
        lastPracticeDate: today,
        completedSessions: prev.completedSessions + 1,
      };
    });
  }, []);

  const updateSettings = useCallback((partial: Partial<UserSettings>) => {
    setProgress((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        ...partial,
      },
    }));
  }, []);

  const exportProgressJson = useCallback(() => {
    return JSON.stringify(progress, null, 2);
  }, [progress]);

  const importProgressJson = useCallback(
    (rawJson: string): { ok: boolean; error?: string } => {
      try {
        const parsed = JSON.parse(rawJson) as Partial<UserProgress>;
        if (!parsed || typeof parsed !== 'object') {
          return { ok: false, error: 'El archivo JSON no tiene un formato válido.' };
        }
        if (typeof parsed.totalXp !== 'number' || typeof parsed.itemStats !== 'object') {
          return {
            ok: false,
            error: 'El archivo no corresponde a una copia de seguridad de Nihongo Improve.',
          };
        }

        const sanitized: UserProgress = {
          totalXp: Math.max(0, parsed.totalXp),
          dailyStreak:
            typeof parsed.dailyStreak === 'number' ? Math.max(0, parsed.dailyStreak) : 0,
          lastPracticeDate:
            typeof parsed.lastPracticeDate === 'string' ? parsed.lastPracticeDate : null,
          completedSessions:
            typeof parsed.completedSessions === 'number'
              ? Math.max(0, parsed.completedSessions)
              : 0,
          itemStats: parsed.itemStats ?? {},
          settings: {
            theme: parsed.settings?.theme === 'light' ? 'light' : 'dark',
            readingMode:
              parsed.settings?.readingMode === 'kanji_furigana' ||
              parsed.settings?.readingMode === 'kanji_only'
                ? parsed.settings.readingMode
                : 'kana_only',
            showRomajiByDefault: Boolean(parsed.settings?.showRomajiByDefault),
            hapticsEnabled:
              typeof parsed.settings?.hapticsEnabled === 'boolean'
                ? parsed.settings.hapticsEnabled
                : true,
          },
        };

        setProgress(sanitized);
        return { ok: true };
      } catch {
        return {
          ok: false,
          error: 'No se pudo leer el JSON. Verifica que el archivo no esté dañado.',
        };
      }
    },
    []
  );

  const resetProgress = useCallback(() => {
    setProgress((prev) => ({
      ...DEFAULT_PROGRESS,
      settings: prev.settings,
    }));
  }, []);

  const getLessonMasteryPercent = useCallback(
    (lesson: Lesson): number => {
      const allIds = [
        ...lesson.vocabulary.map((v) => v.id),
        ...lesson.sentences.map((s) => s.id),
        ...lesson.fillBlanks.map((f) => f.id),
      ];
      if (allIds.length === 0) return 0;

      const masteredCount = allIds.filter((id) => {
        const stat = progress.itemStats[id];
        return stat && stat.correctCount > 0 && !stat.needsReview;
      }).length;

      return Math.round((masteredCount / allIds.length) * 100);
    },
    [progress.itemStats]
  );

  const getReviewItems = useCallback((): ItemProgress[] => {
    return Object.values(progress.itemStats)
      .filter((stat) => stat.needsReview)
      .sort((a, b) => b.wrongCount - a.wrongCount);
  }, [progress.itemStats]);

  return (
    <ProgressContext.Provider
      value={{
        progress,
        recordAnswer,
        completeSession,
        updateSettings,
        exportProgressJson,
        importProgressJson,
        resetProgress,
        getLessonMasteryPercent,
        getReviewItems,
      }}
    >
      {children}
    </ProgressContext.Provider>
  );
};

export function useProgress(): ProgressContextValue {
  const ctx = useContext(ProgressContext);
  if (!ctx) {
    throw new Error('useProgress must be used within a ProgressProvider');
  }
  return ctx;
}
