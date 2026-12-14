import React, { useState } from 'react';
import { BookOpen, Languages, RotateCcw, Settings } from 'lucide-react';
import { PracticeSession } from './components/PracticeSession';
import { ProgressProvider, useProgress } from './context/ProgressContext';
import { getVocabularyUpToLesson, LESSONS } from './data/lessons';
import {
  generateLessonSession,
  generateReviewSession,
} from './engine/exerciseGenerator';
import { LearnTab } from './pages/LearnTab';
import { ReviewTab } from './pages/ReviewTab';
import { SettingsTab } from './pages/SettingsTab';
import { WritingTab } from './pages/WritingTab';
import type { ItemProgress, Lesson } from './types/curriculum';
import type { PracticeExercise } from './types/exercise';

type MainTab = 'learn' | 'writing' | 'review' | 'settings';

interface ActiveSessionState {
  title: string;
  exercises: PracticeExercise[];
}

const AppShell: React.FC = () => {
  const { getReviewItems } = useProgress();
  const [activeTab, setActiveTab] = useState<MainTab>('learn');
  const [activeSession, setActiveSession] = useState<ActiveSessionState | null>(null);

  const reviewCount = getReviewItems().length;

  const handleStartLessonPractice = (lesson: Lesson) => {
    const distractorPool = getVocabularyUpToLesson(lesson.id);
    const exercises = generateLessonSession(lesson, distractorPool, 10);
    setActiveSession({
      title: lesson.title,
      exercises,
    });
  };

  const handleStartReviewPractice = (reviewItems: ItemProgress[]) => {
    const exercises = generateReviewSession(reviewItems, LESSONS, 10);
    setActiveSession({
      title: 'Sesión de repaso',
      exercises,
    });
  };

  return (
    <div className="flex h-full flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Main scrollable content with top safe area */}
      <main className="safe-pt flex-1 overflow-y-auto pb-24">
        {activeTab === 'learn' ? (
          <LearnTab onStartLessonPractice={handleStartLessonPractice} />
        ) : null}
        {activeTab === 'writing' ? <WritingTab /> : null}
        {activeTab === 'review' ? (
          <ReviewTab onStartReviewPractice={handleStartReviewPractice} />
        ) : null}
        {activeTab === 'settings' ? <SettingsTab /> : null}
      </main>

      {/* Fixed 4-tab bottom navigation bar */}
      <nav
        aria-label="Navegación principal"
        className="safe-pb fixed inset-x-0 bottom-0 z-40 border-t border-slate-200/90 bg-white/95 backdrop-blur dark:border-slate-800/90 dark:bg-slate-900/95"
      >
        <div className="mx-auto grid max-w-md grid-cols-4 px-2 pt-2">
          {(
            [
              { id: 'learn', label: 'Aprender', icon: BookOpen },
              { id: 'writing', label: 'Escritura', icon: Languages },
              { id: 'review', label: 'Repaso', icon: RotateCcw, badge: reviewCount },
              { id: 'settings', label: 'Ajustes', icon: Settings },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            const badge = 'badge' in item ? item.badge : 0;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`relative flex flex-col items-center justify-center gap-1 rounded-2xl py-1.5 transition ${
                  isActive
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300'
                }`}
              >
                <div className="relative">
                  <Icon className={`h-5 w-5 ${isActive ? 'stroke-[2.5]' : ''}`} />
                  {badge > 0 ? (
                    <span className="absolute -right-2.5 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-extrabold text-white">
                      {badge > 99 ? '99+' : badge}
                    </span>
                  ) : null}
                </div>
                <span className="text-[11px] font-bold">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Fullscreen Practice Session Overlay */}
      {activeSession ? (
        <PracticeSession
          title={activeSession.title}
          exercises={activeSession.exercises}
          onClose={() => setActiveSession(null)}
        />
      ) : null}
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <ProgressProvider>
      <AppShell />
    </ProgressProvider>
  );
};

export default App;
