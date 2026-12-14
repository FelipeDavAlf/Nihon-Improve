import React, { useMemo } from 'react';
import { CheckCircle2, Play, RotateCcw } from 'lucide-react';
import { useProgress } from '../context/ProgressContext';
import { LESSONS } from '../data/lessons';
import type { ItemProgress } from '../types/curriculum';

interface ReviewTabProps {
  onStartReviewPractice: (reviewItems: ItemProgress[]) => void;
}

interface ResolvedReviewEntry {
  stat: ItemProgress;
  badge: string;
  primaryText: string;
  secondaryText: string;
}

export const ReviewTab: React.FC<ReviewTabProps> = ({ onStartReviewPractice }) => {
  const { getReviewItems } = useProgress();
  const reviewItems = getReviewItems();

  const resolvedEntries = useMemo<ResolvedReviewEntry[]>(() => {
    const entries: ResolvedReviewEntry[] = [];

    for (const stat of reviewItems) {
      const lesson = LESSONS.find((l) => l.id === stat.lessonId);
      if (!lesson) continue;

      if (stat.itemType === 'vocab') {
        const vocab = lesson.vocabulary.find((v) => v.id === stat.itemId);
        if (vocab) {
          entries.push({
            stat,
            badge: 'Vocabulario',
            primaryText: vocab.jp,
            secondaryText: `${vocab.es} (${vocab.romaji})`,
          });
        }
      } else if (stat.itemType === 'sentence') {
        const sentence = lesson.sentences.find((s) => s.id === stat.itemId);
        if (sentence) {
          entries.push({
            stat,
            badge: 'Oración',
            primaryText: sentence.jp_blocks.join(' '),
            secondaryText: sentence.es,
          });
        }
      } else if (stat.itemType === 'fillBlank') {
        const fb = lesson.fillBlanks.find((f) => f.id === stat.itemId);
        if (fb) {
          entries.push({
            stat,
            badge: 'Completar',
            primaryText: fb.prompt_jp.replace('___', `(${fb.answer})`),
            secondaryText: fb.prompt_es,
          });
        }
      }
    }

    return entries;
  }, [reviewItems]);

  return (
    <div className="mx-auto max-w-md px-4 pb-6 pt-2">
      <div className="mb-4">
        <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">
          Repaso inteligente
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Aquí se acumulan automáticamente las palabras y ejercicios que fallaste para reforzarlos.
        </p>
      </div>

      {resolvedEntries.length === 0 ? (
        <div className="mt-8 flex flex-col items-center rounded-3xl border border-slate-200 bg-white px-6 py-10 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-emerald-500/15 text-emerald-500">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <h2 className="mt-4 text-lg font-extrabold text-slate-900 dark:text-white">
            ¡Todo al día!
          </h2>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
            No tienes errores pendientes por repasar. Completa lecciones en la pestaña Aprender y
            cualquier fallo aparecerá aquí automáticamente.
          </p>
        </div>
      ) : (
        <>
          <div className="mb-5 rounded-3xl border border-rose-500/25 bg-rose-500/10 p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                  Cola de repaso
                </p>
                <p className="mt-0.5 text-2xl font-black text-slate-900 dark:text-white">
                  {resolvedEntries.length}{' '}
                  <span className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                    {resolvedEntries.length === 1 ? 'elemento pendiente' : 'elementos pendientes'}
                  </span>
                </p>
              </div>
              <RotateCcw className="h-7 w-7 text-rose-500" />
            </div>

            <button
              type="button"
              onClick={() => onStartReviewPractice(reviewItems)}
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-rose-500 py-3 text-sm font-bold text-white shadow-sm shadow-rose-500/20 transition active:scale-[0.98]"
            >
              <Play className="h-4 w-4 fill-current" />
              Practicar puntos débiles
            </button>
          </div>

          <div className="space-y-2.5">
            <h2 className="px-1 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Detalle de elementos
            </h2>

            {resolvedEntries.map(({ stat, badge, primaryText, secondaryText }) => (
              <div
                key={stat.itemId}
                className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {badge} · L{stat.lessonId}
                  </span>
                  <span className="text-[11px] font-bold text-rose-500">
                    {stat.wrongCount} {stat.wrongCount === 1 ? 'fallo' : 'fallos'}
                  </span>
                </div>
                <p className="font-jp mt-2 text-base font-bold text-slate-900 dark:text-white">
                  {primaryText}
                </p>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  {secondaryText}
                </p>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
};
