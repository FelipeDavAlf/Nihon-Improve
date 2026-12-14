import React, { useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Play,
  Shuffle,
  Trophy,
  X,
  XCircle,
} from 'lucide-react';
import kanaRaw from '../data/kana.json';
import kanjiRaw from '../data/kanji.json';
import { useProgress } from '../context/ProgressContext';
import {
  triggerCelebrationHaptic,
  triggerErrorHaptic,
  triggerLightTapHaptic,
  triggerSuccessHaptic,
} from '../utils/haptics';
import {
  generateKanaGroupQuiz,
  generateMixedKanaQuiz,
  type KanaQuizQuestion,
} from '../engine/exerciseGenerator';
import type {
  KanaDataset,
  KanaGroup,
  KanaGroupCategory,
  KanjiItem,
} from '../types/curriculum';

const kanaDataset = kanaRaw as KanaDataset;
const kanjiList = kanjiRaw as KanjiItem[];

type WritingSubTab = 'hiragana' | 'katakana' | 'kanji';

const CATEGORY_LABELS: Record<KanaGroupCategory | 'all', string> = {
  all: 'Todos',
  gojuon: 'Básicos',
  dakuten: 'Dakuten',
  handakuten: 'Handakuten',
  yoon: 'Yōon',
};

export const WritingTab: React.FC = () => {
  const { progress } = useProgress();
  const { hapticsEnabled } = progress.settings;
  const [subTab, setSubTab] = useState<WritingSubTab>('hiragana');
  const [categoryFilter, setCategoryFilter] = useState<KanaGroupCategory | 'all'>('all');
  const [selectedGroupIds, setSelectedGroupIds] = useState<string[]>([]);
  const [selectedKanji, setSelectedKanji] = useState<KanjiItem | null>(null);

  // Mini-quiz modal state
  const [quizTitle, setQuizTitle] = useState<string>('');
  const [quizQuestions, setQuizQuestions] = useState<KanaQuizQuestion[] | null>(null);
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizSelected, setQuizSelected] = useState<string | null>(null);
  const [quizCorrectCount, setQuizCorrectCount] = useState(0);
  const [quizFinished, setQuizFinished] = useState(false);

  const activeGroups = useMemo(() => {
    if (subTab === 'kanji') return [];
    const groups = kanaDataset[subTab];
    if (categoryFilter === 'all') return groups;
    return groups.filter((g) => g.category === categoryFilter);
  }, [subTab, categoryFilter]);

  const selectedGroups = useMemo(() => {
    if (subTab === 'kanji') return [];
    return kanaDataset[subTab].filter((g) => selectedGroupIds.includes(g.id));
  }, [subTab, selectedGroupIds]);

  const selectedCharsCount = useMemo(
    () => selectedGroups.reduce((acc, g) => acc + g.chars.length, 0),
    [selectedGroups]
  );

  const toggleGroupSelection = (groupId: string) => {
    triggerLightTapHaptic(hapticsEnabled);
    setSelectedGroupIds((prev) =>
      prev.includes(groupId)
        ? prev.filter((id) => id !== groupId)
        : [...prev, groupId]
    );
  };

  const handleSelectAllVisible = () => {
    triggerLightTapHaptic(hapticsEnabled);
    const visibleIds = activeGroups.map((g) => g.id);
    const allVisibleSelected = visibleIds.every((id) => selectedGroupIds.includes(id));

    if (allVisibleSelected) {
      setSelectedGroupIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      setSelectedGroupIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  };

  const startGroupQuiz = (group: KanaGroup) => {
    if (subTab === 'kanji') return;
    const questions = generateKanaGroupQuiz(group, kanaDataset[subTab], 8);
    setQuizTitle(`${subTab === 'hiragana' ? 'Hiragana' : 'Katakana'} · ${group.label}`);
    setQuizQuestions(questions);
    setQuizIndex(0);
    setQuizSelected(null);
    setQuizCorrectCount(0);
    setQuizFinished(false);
  };

  const startMixedQuiz = () => {
    if (subTab === 'kanji' || selectedGroups.length === 0) return;
    const questionCount = Math.min(15, selectedCharsCount);
    const questions = generateMixedKanaQuiz(
      selectedGroups,
      kanaDataset[subTab],
      questionCount
    );
    const scriptName = subTab === 'hiragana' ? 'Hiragana' : 'Katakana';
    setQuizTitle(
      `${scriptName} · Mezcla (${selectedGroups.length} ${
        selectedGroups.length === 1 ? 'fila' : 'filas'
      })`
    );
    setQuizQuestions(questions);
    setQuizIndex(0);
    setQuizSelected(null);
    setQuizCorrectCount(0);
    setQuizFinished(false);
  };

  const closeQuiz = () => {
    setQuizQuestions(null);
    setQuizSelected(null);
    setQuizFinished(false);
  };

  const handleAnswerQuiz = (option: string) => {
    if (!quizQuestions || quizSelected) return;
    const current = quizQuestions[quizIndex];
    setQuizSelected(option);
    if (option === current.target.romaji) {
      triggerSuccessHaptic(hapticsEnabled);
      setQuizCorrectCount((c) => c + 1);
    } else {
      triggerErrorHaptic(hapticsEnabled);
    }
  };

  const handleNextQuizQuestion = () => {
    if (!quizQuestions) return;
    if (quizIndex + 1 < quizQuestions.length) {
      setQuizIndex((i) => i + 1);
      setQuizSelected(null);
    } else {
      triggerCelebrationHaptic(hapticsEnabled);
      setQuizFinished(true);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 pb-6 pt-2">
      <div className="mb-4">
        <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">Escritura</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Marca varias filas para hacer un quiz mezclado o practica una fila individual.
        </p>
      </div>

      {/* Internal sub-tabs */}
      <div className="mb-4 grid grid-cols-3 gap-1.5 rounded-2xl bg-slate-200/70 p-1 dark:bg-slate-900">
        {(
          [
            { id: 'hiragana', label: 'Hiragana' },
            { id: 'katakana', label: 'Katakana' },
            { id: 'kanji', label: 'Kanji' },
          ] as const
        ).map((tab) => {
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setSubTab(tab.id);
                setSelectedGroupIds([]);
              }}
              className={`rounded-xl py-2 text-xs font-bold transition ${
                active
                  ? 'bg-white text-emerald-600 shadow-sm dark:bg-slate-800 dark:text-emerald-400'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Hiragana / Katakana view */}
      {subTab !== 'kanji' ? (
        <>
          <div className="mb-3 flex gap-1.5 overflow-x-auto pb-1">
            {(['all', 'gojuon', 'dakuten', 'handakuten', 'yoon'] as const).map((cat) => {
              const active = categoryFilter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`shrink-0 rounded-full border px-3 py-1 text-xs font-semibold transition ${
                    active
                      ? 'border-emerald-500 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                      : 'border-slate-200 bg-white text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400'
                  }`}
                >
                  {CATEGORY_LABELS[cat]}
                </button>
              );
            })}
          </div>

          {/* Multi-select helper bar */}
          <div className="mb-4 flex items-center justify-between rounded-2xl border border-slate-200/80 bg-white px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-900">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              {selectedGroups.length === 0
                ? 'Selecciona filas para mezclar'
                : `${selectedGroups.length} ${
                    selectedGroups.length === 1 ? 'fila seleccionada' : 'filas seleccionadas'
                  } (${selectedCharsCount} chars)`}
            </span>
            <div className="flex items-center gap-2">
              {selectedGroups.length > 0 ? (
                <button
                  type="button"
                  onClick={() => {
                    triggerLightTapHaptic(hapticsEnabled);
                    setSelectedGroupIds([]);
                  }}
                  className="text-xs font-bold text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  Limpiar
                </button>
              ) : null}
              <button
                type="button"
                onClick={handleSelectAllVisible}
                className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-emerald-600 transition active:scale-95 dark:bg-slate-800 dark:text-emerald-400"
              >
                {activeGroups.length > 0 &&
                activeGroups.every((g) => selectedGroupIds.includes(g.id))
                  ? 'Quitar visibles'
                  : 'Todas visibles'}
              </button>
            </div>
          </div>

          <div className={`space-y-4 ${selectedGroups.length > 0 ? 'pb-20' : ''}`}>
            {activeGroups.map((group) => {
              const isSelected = selectedGroupIds.includes(group.id);
              return (
                <section
                  key={group.id}
                  className={`rounded-3xl border-2 bg-white p-4 shadow-sm transition dark:bg-slate-900 ${
                    isSelected
                      ? 'border-emerald-500 ring-2 ring-emerald-500/20'
                      : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => toggleGroupSelection(group.id)}
                      className="flex flex-1 items-center gap-2.5 text-left"
                    >
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border-2 transition ${
                          isSelected
                            ? 'border-emerald-500 bg-emerald-500 text-white'
                            : 'border-slate-300 bg-transparent dark:border-slate-600'
                        }`}
                      >
                        {isSelected ? <Check className="h-3.5 w-3.5 stroke-[3]" /> : null}
                      </span>
                      <h2 className="text-sm font-extrabold text-slate-800 dark:text-slate-100">
                        {group.label}
                      </h2>
                    </button>

                    <button
                      type="button"
                      onClick={() => startGroupQuiz(group)}
                      className="inline-flex items-center gap-1 rounded-xl bg-emerald-500/15 px-2.5 py-1.5 text-xs font-bold text-emerald-600 transition active:scale-95 dark:text-emerald-400"
                    >
                      <Play className="h-3 w-3 fill-current" />
                      Solo esta
                    </button>
                  </div>

                  <div
                    onClick={() => toggleGroupSelection(group.id)}
                    className={`grid cursor-pointer gap-2 ${
                      group.category === 'yoon' ? 'grid-cols-3' : 'grid-cols-5'
                    }`}
                  >
                    {group.chars.map((item) => (
                      <div
                        key={`${group.id}_${item.char}`}
                        className="flex flex-col items-center justify-center rounded-2xl border border-slate-100 bg-slate-50 py-2.5 dark:border-slate-800 dark:bg-slate-950/60"
                      >
                        <span className="font-jp text-xl font-bold text-slate-900 dark:text-white">
                          {item.char}
                        </span>
                        <span className="mt-0.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                          {item.romaji}
                        </span>
                      </div>
                    ))}
                  </div>
                </section>
              );
            })}
          </div>

          {/* Floating Mixed Quiz Action Button */}
          {selectedGroups.length > 0 ? (
            <div className="fixed inset-x-0 bottom-[76px] z-30 px-4">
              <div className="mx-auto max-w-md">
                <button
                  type="button"
                  onClick={startMixedQuiz}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-emerald-500/30 transition active:scale-[0.98]"
                >
                  <Shuffle className="h-4 w-4" />
                  Iniciar quiz mezclado ({Math.min(15, selectedCharsCount)} preguntas)
                </button>
              </div>
            </div>
          ) : null}
        </>
      ) : (
        /* Kanji Grid View */
        <div className="space-y-3">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Toca cualquier kanji para ver sus lecturas y ejemplos de uso.
          </p>
          <div className="grid grid-cols-3 gap-3">
            {kanjiList.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedKanji(item)}
                className="flex flex-col items-center rounded-3xl border border-slate-200 bg-white p-4 text-center shadow-sm transition active:scale-95 dark:border-slate-800 dark:bg-slate-900"
              >
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                  L{item.lessonId}
                </span>
                <span className="font-jp mt-2 text-4xl font-bold text-slate-900 dark:text-white">
                  {item.char}
                </span>
                <span className="mt-1.5 line-clamp-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                  {item.meaning_es}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Kanji Detail Modal */}
      {selectedKanji ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/70 backdrop-blur-sm sm:items-center"
          onClick={() => setSelectedKanji(null)}
        >
          <div
            className="safe-pb w-full max-w-md rounded-t-3xl bg-white p-5 shadow-2xl dark:bg-slate-900 sm:rounded-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between">
              <span className="rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                Lección {selectedKanji.lessonId}
              </span>
              <button
                type="button"
                onClick={() => setSelectedKanji(null)}
                aria-label="Cerrar detalle de kanji"
                className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-2 flex flex-col items-center text-center">
              <div className="font-jp flex h-24 w-24 items-center justify-center rounded-3xl border border-slate-200 bg-slate-50 text-6xl font-bold text-slate-900 dark:border-slate-800 dark:bg-slate-950 dark:text-white">
                {selectedKanji.char}
              </div>
              <h3 className="mt-3 text-xl font-extrabold text-slate-900 dark:text-white">
                {selectedKanji.meaning_es}
              </h3>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-slate-100 p-3 dark:bg-slate-950/70">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  On&apos;yomi
                </p>
                <p className="font-jp mt-1 text-sm font-bold text-slate-800 dark:text-slate-100">
                  {selectedKanji.onyomi.length > 0 ? selectedKanji.onyomi.join('、') : '—'}
                </p>
              </div>
              <div className="rounded-2xl bg-slate-100 p-3 dark:bg-slate-950/70">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Kun&apos;yomi
                </p>
                <p className="font-jp mt-1 text-sm font-bold text-slate-800 dark:text-slate-100">
                  {selectedKanji.kunyomi.length > 0 ? selectedKanji.kunyomi.join('、') : '—'}
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Ejemplos
              </p>
              {selectedKanji.examples.map((ex, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between rounded-2xl border border-slate-200 px-3.5 py-2.5 dark:border-slate-800"
                >
                  <div>
                    <p className="font-jp text-base font-bold text-slate-900 dark:text-white">
                      {ex.word}{' '}
                      <span className="text-xs font-normal text-slate-400">({ex.reading})</span>
                    </p>
                    <p className="text-[11px] text-slate-400">{ex.romaji}</p>
                  </div>
                  <span className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                    {ex.meaning_es}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : null}

      {/* Kana Group Mini-Quiz Modal */}
      {quizQuestions ? (
        <div className="fixed inset-0 z-50 flex flex-col bg-slate-50 dark:bg-slate-950">
          <header className="safe-pt border-b border-slate-200 bg-white px-4 pb-3 dark:border-slate-800 dark:bg-slate-900">
            <div className="mx-auto flex max-w-md items-center justify-between">
              <button
                type="button"
                onClick={closeQuiz}
                aria-label="Salir del mini-quiz"
                className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 dark:text-slate-400"
              >
                <X className="h-6 w-6" />
              </button>
              <span className="text-sm font-bold text-slate-800 dark:text-slate-100">
                {quizTitle}
              </span>
              <span className="min-w-[40px] text-right text-xs font-bold text-slate-400">
                {quizFinished ? 'Fin' : `${quizIndex + 1}/${quizQuestions.length}`}
              </span>
            </div>
          </header>

          <main className="flex flex-1 flex-col items-center justify-center px-5">
            <div className="w-full max-w-md">
              {quizFinished ? (
                <div className="flex flex-col items-center text-center">
                  <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-emerald-500/15 text-emerald-500">
                    <Trophy className="h-10 w-10" />
                  </div>
                  <h2 className="mt-4 text-2xl font-extrabold text-slate-900 dark:text-white">
                    ¡Mini-quiz terminado!
                  </h2>
                  <p className="mt-2 text-base font-semibold text-emerald-600 dark:text-emerald-400">
                    Acertaste {quizCorrectCount} de {quizQuestions.length} caracteres
                  </p>
                  <button
                    type="button"
                    onClick={closeQuiz}
                    className="mt-6 w-full rounded-2xl bg-emerald-500 py-3.5 text-base font-bold text-white active:scale-[0.98]"
                  >
                    Volver a Escritura
                  </button>
                </div>
              ) : (
                <>
                  <p className="text-center text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                    ¿Cuál es la lectura de este carácter?
                  </p>

                  <div className="mt-4 flex h-40 items-center justify-center rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
                    <span className="font-jp text-7xl font-bold text-slate-900 dark:text-white">
                      {quizQuestions[quizIndex].target.char}
                    </span>
                  </div>

                  <div className="mt-6 grid grid-cols-2 gap-3">
                    {quizQuestions[quizIndex].options.map((opt) => {
                      const targetRomaji = quizQuestions[quizIndex].target.romaji;
                      const isCorrect = quizSelected && opt === targetRomaji;
                      const isWrongSelected =
                        quizSelected === opt && opt !== targetRomaji;

                      let btnClass =
                        'border-slate-200 bg-white text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-white';
                      if (isCorrect) {
                        btnClass =
                          'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300';
                      } else if (isWrongSelected) {
                        btnClass =
                          'border-rose-500 bg-rose-500/15 text-rose-700 dark:text-rose-300';
                      }

                      return (
                        <button
                          key={opt}
                          type="button"
                          disabled={Boolean(quizSelected)}
                          onClick={() => handleAnswerQuiz(opt)}
                          className={`rounded-2xl border-2 py-4 text-xl font-extrabold transition active:scale-95 ${btnClass}`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>

                  {quizSelected ? (
                    <div className="mt-6 space-y-3">
                      <div className="flex items-center justify-center gap-2 text-sm font-bold">
                        {quizSelected === quizQuestions[quizIndex].target.romaji ? (
                          <>
                            <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                            <span className="text-emerald-600 dark:text-emerald-400">
                              ¡Correcto!
                            </span>
                          </>
                        ) : (
                          <>
                            <XCircle className="h-5 w-5 text-rose-500" />
                            <span className="text-rose-600 dark:text-rose-400">
                              Respuesta correcta: {quizQuestions[quizIndex].target.romaji}
                            </span>
                          </>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={handleNextQuizQuestion}
                        className="w-full rounded-2xl bg-emerald-500 py-3.5 text-base font-bold text-white active:scale-[0.98]"
                      >
                        {quizIndex + 1 < quizQuestions.length ? 'Siguiente' : 'Ver resultado'}
                      </button>
                    </div>
                  ) : null}
                </>
              )}
            </div>
          </main>
        </div>
      ) : null}
    </div>
  );
};
