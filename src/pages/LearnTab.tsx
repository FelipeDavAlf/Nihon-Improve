import React, { useState } from 'react';
import { BookOpen, ChevronRight, Flame, Play, Sparkles, X } from 'lucide-react';
import { useProgress } from '../context/ProgressContext';
import { LESSONS } from '../data/lessons';
import type { Lesson } from '../types/curriculum';
import { JapaneseText } from '../components/JapaneseText';

interface LearnTabProps {
  onStartLessonPractice: (lesson: Lesson) => void;
}

export const LearnTab: React.FC<LearnTabProps> = ({ onStartLessonPractice }) => {
  const { progress, getLessonMasteryPercent } = useProgress();
  const [activeNotesLesson, setActiveNotesLesson] = useState<Lesson | null>(null);

  return (
    <div className="mx-auto max-w-md px-4 pb-6 pt-2">
      {/* Hero stats bar */}
      <div className="mb-5 flex items-center justify-between rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
            Minna no Nihongo
          </p>
          <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">
            Nihongo Improve
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 rounded-2xl bg-orange-500/10 px-3 py-1.5 text-orange-600 dark:text-orange-400">
            <Flame className="h-4 w-4" />
            <span className="text-sm font-extrabold">{progress.dailyStreak}</span>
          </div>
          <div className="flex items-center gap-1 rounded-2xl bg-amber-500/10 px-3 py-1.5 text-amber-600 dark:text-amber-400">
            <Sparkles className="h-4 w-4" />
            <span className="text-sm font-extrabold">{progress.totalXp} XP</span>
          </div>
        </div>
      </div>

      {/* Lesson path */}
      <div className="space-y-4">
        <h2 className="px-1 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Ruta de lecciones
        </h2>

        {LESSONS.map((lesson) => {
          const mastery = getLessonMasteryPercent(lesson);
          return (
            <article
              key={lesson.id}
              className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="inline-flex items-center rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                      Unidad {lesson.id}
                    </span>
                    <h3 className="mt-2 text-lg font-extrabold text-slate-900 dark:text-white">
                      {lesson.title}
                    </h3>
                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                      {lesson.description}
                    </p>
                  </div>
                </div>

                {/* Mastery bar */}
                <div className="mt-4">
                  <div className="mb-1.5 flex items-center justify-between text-xs font-semibold">
                    <span className="text-slate-500 dark:text-slate-400">Dominio</span>
                    <span className="text-emerald-600 dark:text-emerald-400">{mastery}%</span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                      style={{ width: `${mastery}%` }}
                    />
                  </div>
                </div>

                {/* Metadata pills */}
                <div className="mt-3 flex flex-wrap gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className="rounded-lg bg-slate-100 px-2 py-1 dark:bg-slate-800">
                    {lesson.vocabulary.length} palabras
                  </span>
                  <span className="rounded-lg bg-slate-100 px-2 py-1 dark:bg-slate-800">
                    {lesson.grammarNotes.length} apuntes
                  </span>
                  <span className="rounded-lg bg-slate-100 px-2 py-1 dark:bg-slate-800">
                    {lesson.sentences.length + lesson.fillBlanks.length} ejercicios
                  </span>
                </div>

                {/* Actions */}
                <div className="mt-4 grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setActiveNotesLesson(lesson)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm font-bold text-slate-700 transition active:scale-95 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <BookOpen className="h-4 w-4" />
                    Apuntes
                  </button>

                  <button
                    type="button"
                    onClick={() => onStartLessonPractice(lesson)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-emerald-500 px-3 py-3 text-sm font-bold text-white shadow-sm shadow-emerald-500/20 transition active:scale-95"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    Practicar
                  </button>
                </div>
              </div>
            </article>
          );
        })}

        {/* Upcoming lessons placeholder */}
        <div className="flex items-center justify-between rounded-3xl border border-dashed border-slate-300 bg-slate-100/50 p-4 text-slate-500 dark:border-slate-800 dark:bg-slate-900/40 dark:text-slate-400">
          <div>
            <p className="text-sm font-bold">Próximas lecciones</p>
            <p className="text-xs">
              Agrega más archivos JSON en src/data/lessons/ para expandir la ruta.
            </p>
          </div>
          <ChevronRight className="h-5 w-5 opacity-50" />
        </div>
      </div>

      {/* Grammar Notes Modal */}
      {activeNotesLesson ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/70 backdrop-blur-sm sm:items-center"
          onClick={() => setActiveNotesLesson(null)}
        >
          <div
            className="safe-pb flex max-h-[85vh] w-full max-w-md flex-col rounded-t-3xl bg-white shadow-2xl dark:bg-slate-900 sm:rounded-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                  Apuntes rápidos
                </p>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                  {activeNotesLesson.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveNotesLesson(null)}
                aria-label="Cerrar apuntes"
                className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
              {/* Grammar patterns */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Gramática clave
                </h4>
                {activeNotesLesson.grammarNotes.map((note, idx) => (
                  <div
                    key={idx}
                    className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950/60"
                  >
                    <p className="font-jp text-base font-extrabold text-emerald-600 dark:text-emerald-400">
                      {note.pattern}
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                      {note.summary}
                    </p>
                  </div>
                ))}
              </div>

              {/* Vocabulary preview */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Vocabulario de la lección
                </h4>
                <div className="divide-y divide-slate-200 rounded-2xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
                  {activeNotesLesson.vocabulary.map((vocab) => (
                    <div
                      key={vocab.id}
                      className="flex items-center justify-between gap-3 px-3.5 py-2.5"
                    >
                      <JapaneseText
                        kana={vocab.jp}
                        kanji={vocab.kanji}
                        romaji={vocab.romaji}
                        readingMode={progress.settings.readingMode}
                        showRomaji
                        className="text-base font-bold text-slate-900 dark:text-slate-100"
                        romajiClassName="text-[11px] text-slate-400"
                      />
                      <span className="text-right text-sm font-medium text-slate-600 dark:text-slate-300">
                        {vocab.es}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="border-t border-slate-200 px-5 pt-3 dark:border-slate-800">
              <button
                type="button"
                onClick={() => {
                  const lesson = activeNotesLesson;
                  setActiveNotesLesson(null);
                  onStartLessonPractice(lesson);
                }}
                className="w-full rounded-2xl bg-emerald-500 py-3 text-sm font-bold text-white shadow-sm active:scale-[0.98]"
              >
                Iniciar práctica
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
};
