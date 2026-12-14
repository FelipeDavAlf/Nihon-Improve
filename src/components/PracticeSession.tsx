import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Flame,
  HelpCircle,
  RotateCcw,
  Sparkles,
  Trophy,
  X,
  XCircle,
} from 'lucide-react';
import { useProgress } from '../context/ProgressContext';
import type {
  FillBlankExerciseItem,
  MatchPairEntry,
  MatchPairsExerciseItem,
  MultipleChoiceExerciseItem,
  PracticeExercise,
  SessionMistake,
  SessionResult,
  WordBankExerciseItem,
} from '../types/exercise';
import { JapaneseText } from './JapaneseText';
import {
  triggerCelebrationHaptic,
  triggerErrorHaptic,
  triggerLightTapHaptic,
  triggerSuccessHaptic,
} from '../utils/haptics';

interface PracticeSessionProps {
  title: string;
  exercises: PracticeExercise[];
  onClose: () => void;
}

interface FeedbackState {
  isCorrect: boolean;
  correctAnswerText?: string;
  explanation?: string;
}

function shuffleDeterministic<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const PracticeSession: React.FC<PracticeSessionProps> = ({
  title,
  exercises,
  onClose,
}) => {
  const { progress, recordAnswer, completeSession } = useProgress();
  const { readingMode, showRomajiByDefault, hapticsEnabled } = progress.settings;

  const [currentIndex, setCurrentIndex] = useState(0);
  const [showHint, setShowHint] = useState(showRomajiByDefault);
  const [feedback, setFeedback] = useState<FeedbackState | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [mistakes, setMistakes] = useState<SessionMistake[]>([]);
  const [sessionResult, setSessionResult] = useState<SessionResult | null>(null);

  // State for multiple choice & fill blank
  const [selectedOption, setSelectedOption] = useState<string | null>(null);

  // State for word bank
  const [selectedTokens, setSelectedTokens] = useState<Array<{ id: string; text: string }>>([]);

  // State for match pairs
  const [selectedJpId, setSelectedJpId] = useState<string | null>(null);
  const [selectedEsId, setSelectedEsId] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [wrongFlashPair, setWrongFlashPair] = useState<{ jpId: string; esId: string } | null>(null);
  const [matchHadMistake, setMatchHadMistake] = useState(false);

  const currentExercise = exercises[currentIndex];

  // Shuffled columns for match_pairs exercise
  const matchColumns = useMemo(() => {
    if (!currentExercise || currentExercise.kind !== 'match_pairs') {
      return { left: [] as MatchPairEntry[], right: [] as MatchPairEntry[] };
    }
    return {
      left: shuffleDeterministic(currentExercise.pairs),
      right: shuffleDeterministic(currentExercise.pairs),
    };
  }, [currentExercise]);

  // Reset per-question state when moving to the next exercise
  useEffect(() => {
    setShowHint(showRomajiByDefault);
    setFeedback(null);
    setSelectedOption(null);
    setSelectedTokens([]);
    setSelectedJpId(null);
    setSelectedEsId(null);
    setMatchedIds([]);
    setWrongFlashPair(null);
    setMatchHadMistake(false);
  }, [currentIndex, showRomajiByDefault]);

  if (!currentExercise && !sessionResult) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-slate-50 p-6 text-center dark:bg-slate-950">
        <p className="text-lg font-semibold text-slate-800 dark:text-slate-100">
          No hay ejercicios disponibles para esta sesión.
        </p>
        <button
          type="button"
          onClick={onClose}
          className="mt-4 rounded-2xl bg-emerald-500 px-6 py-3 font-bold text-white shadow-sm active:scale-95"
        >
          Volver
        </button>
      </div>
    );
  }

  const addMistakeIfUnique = (mistake: SessionMistake) => {
    setMistakes((prev) =>
      prev.some((m) => m.itemId === mistake.itemId) ? prev : [...prev, mistake]
    );
  };

  // Evaluate match pairs selection
  const evaluateMatchSelection = (
    jpId: string,
    esId: string,
    exercise: MatchPairsExerciseItem
  ) => {
    if (jpId === esId) {
      triggerSuccessHaptic(hapticsEnabled);
      const nextMatched = [...matchedIds, jpId];
      setMatchedIds(nextMatched);
      setSelectedJpId(null);
      setSelectedEsId(null);

      const pair = exercise.pairs.find((p) => p.itemId === jpId);
      if (pair) {
        recordAnswer(pair.itemId, 'vocab', pair.lessonId, true);
      }

      // Check if all pairs are matched
      if (nextMatched.length === exercise.pairs.length) {
        if (!matchHadMistake) {
          setCorrectCount((c) => c + 1);
        }
        setFeedback({
          isCorrect: true,
          explanation: matchHadMistake
            ? '¡Todos los pares conectados! Repasa los que fallaste al principio.'
            : '¡Perfecto! Emparejaste todos los términos sin errores.',
        });
      }
    } else {
      triggerErrorHaptic(hapticsEnabled);
      setMatchHadMistake(true);
      setWrongFlashPair({ jpId, esId });

      const pair = exercise.pairs.find((p) => p.itemId === jpId);
      if (pair) {
        recordAnswer(pair.itemId, 'vocab', pair.lessonId, false);
        addMistakeIfUnique({
          itemId: pair.itemId,
          label: pair.jp,
          expected: pair.es,
          romaji: pair.romaji,
        });
      }

      window.setTimeout(() => {
        setWrongFlashPair(null);
        setSelectedJpId(null);
        setSelectedEsId(null);
      }, 480);
    }
  };

  const handleSelectJpPair = (itemId: string, exercise: MatchPairsExerciseItem) => {
    if (matchedIds.includes(itemId) || feedback) return;
    triggerLightTapHaptic(hapticsEnabled);
    setSelectedJpId(itemId);
    if (selectedEsId) {
      evaluateMatchSelection(itemId, selectedEsId, exercise);
    }
  };

  const handleSelectEsPair = (itemId: string, exercise: MatchPairsExerciseItem) => {
    if (matchedIds.includes(itemId) || feedback) return;
    triggerLightTapHaptic(hapticsEnabled);
    setSelectedEsId(itemId);
    if (selectedJpId) {
      evaluateMatchSelection(selectedJpId, itemId, exercise);
    }
  };

  const handleCheckAnswer = () => {
    if (!currentExercise || feedback) return;

    if (
      currentExercise.kind === 'multiple_choice_jp_es' ||
      currentExercise.kind === 'multiple_choice_es_jp'
    ) {
      if (!selectedOption) return;
      const isCorrect = selectedOption === currentExercise.correctOptionId;
      recordAnswer(
        currentExercise.itemId,
        currentExercise.itemType,
        currentExercise.lessonId,
        isCorrect
      );

      if (isCorrect) {
        triggerSuccessHaptic(hapticsEnabled);
        setCorrectCount((c) => c + 1);
      } else {
        triggerErrorHaptic(hapticsEnabled);
        addMistakeIfUnique({
          itemId: currentExercise.itemId,
          label: currentExercise.sourceVocab.jp,
          expected: currentExercise.sourceVocab.es,
          romaji: currentExercise.sourceVocab.romaji,
        });
      }

      setFeedback({
        isCorrect,
        correctAnswerText: isCorrect ? undefined : currentExercise.correctDisplayAnswer,
      });
      return;
    }

    if (currentExercise.kind === 'word_bank') {
      if (selectedTokens.length === 0) return;
      const userAnswer = selectedTokens.map((t) => t.text).join('');
      const expectedAnswer = currentExercise.correctBlocks.join('');
      const isCorrect = userAnswer === expectedAnswer;

      recordAnswer(
        currentExercise.itemId,
        currentExercise.itemType,
        currentExercise.lessonId,
        isCorrect
      );

      if (isCorrect) {
        triggerSuccessHaptic(hapticsEnabled);
        setCorrectCount((c) => c + 1);
      } else {
        triggerErrorHaptic(hapticsEnabled);
        addMistakeIfUnique({
          itemId: currentExercise.itemId,
          label: currentExercise.promptEs,
          expected: currentExercise.correctBlocks.join(' '),
          romaji: currentExercise.romajiHint,
        });
      }

      setFeedback({
        isCorrect,
        correctAnswerText: isCorrect
          ? undefined
          : currentExercise.correctBlocks.join(' '),
      });
      return;
    }

    if (currentExercise.kind === 'fill_blank') {
      if (!selectedOption) return;
      const isCorrect = selectedOption === currentExercise.answer;

      recordAnswer(
        currentExercise.itemId,
        currentExercise.itemType,
        currentExercise.lessonId,
        isCorrect
      );

      if (isCorrect) {
        triggerSuccessHaptic(hapticsEnabled);
        setCorrectCount((c) => c + 1);
      } else {
        triggerErrorHaptic(hapticsEnabled);
        addMistakeIfUnique({
          itemId: currentExercise.itemId,
          label: currentExercise.promptJp.replace('___', `(${currentExercise.answer})`),
          expected: currentExercise.promptEs,
        });
      }

      setFeedback({
        isCorrect,
        correctAnswerText: isCorrect ? undefined : currentExercise.answer,
        explanation: currentExercise.explanation,
      });
    }
  };

  const handleNext = () => {
    if (currentIndex + 1 < exercises.length) {
      setCurrentIndex((prev) => prev + 1);
    } else {
      const totalQuestions = exercises.length;
      const accuracyPercent = Math.round((correctCount / totalQuestions) * 100);
      const xpEarned = correctCount * 10 + 15;
      completeSession(xpEarned);
      triggerCelebrationHaptic(hapticsEnabled);
      setSessionResult({
        xpEarned,
        totalQuestions,
        correctCount,
        accuracyPercent,
        mistakes,
      });
    }
  };

  // Summary screen after finishing all exercises
  if (sessionResult) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col bg-slate-50 dark:bg-slate-950">
        <div className="safe-pt flex-1 overflow-y-auto px-5 pb-8">
          <div className="mx-auto flex max-w-md flex-col items-center pt-6 text-center">
            <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-3xl bg-emerald-500/15 text-emerald-500 ring-1 ring-emerald-500/30">
              <Trophy className="h-10 w-10" />
            </div>

            <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
              ¡Sesión completada!
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{title}</p>

            <div className="mt-6 grid w-full grid-cols-2 gap-3">
              <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4">
                <div className="flex items-center justify-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-amber-600 dark:text-amber-400">
                  <Sparkles className="h-4 w-4" />
                  XP Ganados
                </div>
                <p className="mt-1 text-3xl font-black text-amber-600 dark:text-amber-400">
                  +{sessionResult.xpEarned}
                </p>
              </div>

              <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4">
                <div className="flex items-center justify-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-emerald-600 dark:text-emerald-400">
                  <Flame className="h-4 w-4" />
                  Precisión
                </div>
                <p className="mt-1 text-3xl font-black text-emerald-600 dark:text-emerald-400">
                  {sessionResult.accuracyPercent}%
                </p>
              </div>
            </div>

            <div className="mt-6 w-full text-left">
              <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {sessionResult.mistakes.length > 0
                  ? `Para repasar (${sessionResult.mistakes.length})`
                  : 'Sin errores en esta ronda'}
              </h2>

              {sessionResult.mistakes.length === 0 ? (
                <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-sm text-emerald-700 dark:text-emerald-300">
                  ¡Dominaste todos los ejercicios sin fallos! Sigue así para mantener tu racha.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {sessionResult.mistakes.map((item) => (
                    <div
                      key={item.itemId}
                      className="rounded-2xl border border-rose-500/20 bg-white p-3.5 shadow-sm dark:bg-slate-900"
                    >
                      <p className="font-jp text-base font-bold text-slate-900 dark:text-slate-100">
                        {item.label}
                      </p>
                      <p className="mt-0.5 text-sm font-medium text-emerald-600 dark:text-emerald-400">
                        {item.expected}
                      </p>
                      {item.romaji ? (
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                          {item.romaji}
                        </p>
                      ) : null}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="safe-pb border-t border-slate-200 bg-white px-5 pt-3 dark:border-slate-800 dark:bg-slate-900">
          <div className="mx-auto max-w-md">
            <button
              type="button"
              onClick={onClose}
              className="w-full rounded-2xl bg-emerald-500 py-3.5 text-base font-bold text-white shadow-md shadow-emerald-500/20 transition active:scale-[0.98]"
            >
              Finalizar y volver
            </button>
          </div>
        </div>
      </div>
    );
  }

  const progressPercent = Math.round(((currentIndex + (feedback ? 1 : 0)) / exercises.length) * 100);

  const canCheck =
    currentExercise.kind === 'match_pairs'
      ? false
      : currentExercise.kind === 'word_bank'
        ? selectedTokens.length > 0
        : selectedOption !== null;

  const renderMultipleChoice = (ex: MultipleChoiceExerciseItem) => {
    const isJpPrompt = ex.kind === 'multiple_choice_jp_es';
    return (
      <div className="flex flex-col">
        <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
          {isJpPrompt ? 'Traduce al español' : 'Elige la palabra en japonés'}
        </span>

        <div className="mt-4 flex flex-col items-center justify-center rounded-3xl border border-slate-200 bg-white px-6 py-7 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
          {isJpPrompt ? (
            <JapaneseText
              kana={ex.promptKana ?? ex.promptText}
              kanji={ex.promptKanji}
              romaji={ex.romajiHint}
              readingMode={readingMode}
              showRomaji={showHint}
              className="text-3xl font-bold text-slate-900 dark:text-white"
              romajiClassName="mt-2 text-sm font-medium text-amber-600 dark:text-amber-400"
            />
          ) : (
            <>
              <p className="text-2xl font-bold text-slate-900 dark:text-white">
                {ex.promptText}
              </p>
              {showHint ? (
                <p className="mt-2 text-sm font-medium text-amber-600 dark:text-amber-400">
                  Pista: {ex.romajiHint}
                </p>
              ) : null}
            </>
          )}
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3">
          {ex.options.map((opt) => {
            const isSelected = selectedOption === opt.id;
            const isCorrectOpt = feedback && opt.id === ex.correctOptionId;
            const isWrongSelected = feedback && isSelected && !feedback.isCorrect;

            let cardClasses =
              'border-slate-200 bg-white text-slate-800 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100';
            if (isCorrectOpt) {
              cardClasses =
                'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300';
            } else if (isWrongSelected) {
              cardClasses =
                'border-rose-500 bg-rose-500/15 text-rose-700 dark:text-rose-300';
            } else if (isSelected) {
              cardClasses =
                'border-sky-500 bg-sky-500/10 text-sky-700 ring-2 ring-sky-500/30 dark:text-sky-300';
            }

            return (
              <button
                key={opt.id}
                type="button"
                disabled={Boolean(feedback)}
                onClick={() => {
                  triggerLightTapHaptic(hapticsEnabled);
                  setSelectedOption(opt.id);
                }}
                className={`flex min-h-[60px] items-center justify-center rounded-2xl border-2 px-4 py-3 text-center font-semibold transition active:scale-[0.98] ${cardClasses}`}
              >
                {ex.kind === 'multiple_choice_es_jp' ? (
                  <JapaneseText
                    kana={opt.kana ?? opt.label}
                    kanji={opt.kanji}
                    romaji={opt.romaji}
                    readingMode={readingMode}
                    showRomaji={showHint}
                    className="text-xl font-bold"
                  />
                ) : (
                  <span className="text-base">{opt.label}</span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  const renderMatchPairs = (ex: MatchPairsExerciseItem) => {
    return (
      <div className="flex flex-col">
        <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
          Empareja los pares ({matchedIds.length}/{ex.pairs.length})
        </span>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Toca una tarjeta en japonés y su significado correspondiente en español.
        </p>

        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="space-y-2.5">
            {matchColumns.left.map((pair) => {
              const isMatched = matchedIds.includes(pair.itemId);
              const isSelected = selectedJpId === pair.itemId;
              const isWrong = wrongFlashPair?.jpId === pair.itemId;

              let btnClass =
                'border-slate-200 bg-white text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100';
              if (isMatched) {
                btnClass =
                  'border-emerald-500/30 bg-emerald-500/10 text-emerald-600/60 opacity-50 dark:text-emerald-400/60';
              } else if (isWrong) {
                btnClass = 'border-rose-500 bg-rose-500/15 text-rose-600 dark:text-rose-300';
              } else if (isSelected) {
                btnClass =
                  'border-sky-500 bg-sky-500/15 text-sky-700 ring-2 ring-sky-500/30 dark:text-sky-300';
              }

              return (
                <button
                  key={`jp_${pair.itemId}`}
                  type="button"
                  disabled={isMatched || Boolean(feedback)}
                  onClick={() => handleSelectJpPair(pair.itemId, ex)}
                  className={`flex min-h-[62px] w-full items-center justify-center rounded-2xl border-2 px-3 py-2 text-center transition active:scale-95 ${btnClass}`}
                >
                  <JapaneseText
                    kana={pair.jp}
                    kanji={pair.kanji}
                    romaji={pair.romaji}
                    readingMode={readingMode}
                    showRomaji={showHint}
                    className="text-base font-bold"
                    romajiClassName="text-[11px] text-slate-400 mt-0.5 block"
                  />
                </button>
              );
            })}
          </div>

          <div className="space-y-2.5">
            {matchColumns.right.map((pair) => {
              const isMatched = matchedIds.includes(pair.itemId);
              const isSelected = selectedEsId === pair.itemId;
              const isWrong = wrongFlashPair?.esId === pair.itemId;

              let btnClass =
                'border-slate-200 bg-white text-slate-800 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100';
              if (isMatched) {
                btnClass =
                  'border-emerald-500/30 bg-emerald-500/10 text-emerald-600/60 opacity-50 dark:text-emerald-400/60';
              } else if (isWrong) {
                btnClass = 'border-rose-500 bg-rose-500/15 text-rose-600 dark:text-rose-300';
              } else if (isSelected) {
                btnClass =
                  'border-sky-500 bg-sky-500/15 text-sky-700 ring-2 ring-sky-500/30 dark:text-sky-300';
              }

              return (
                <button
                  key={`es_${pair.itemId}`}
                  type="button"
                  disabled={isMatched || Boolean(feedback)}
                  onClick={() => handleSelectEsPair(pair.itemId, ex)}
                  className={`flex min-h-[62px] w-full items-center justify-center rounded-2xl border-2 px-3 py-2 text-center text-sm font-semibold transition active:scale-95 ${btnClass}`}
                >
                  {pair.es}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  const renderWordBank = (ex: WordBankExerciseItem) => {
    const selectedIds = new Set(selectedTokens.map((t) => t.id));

    return (
      <div className="flex flex-col">
        <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
          Arma la oración en japonés
        </span>

        <div className="mt-3 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <p className="text-lg font-bold text-slate-900 dark:text-white">{ex.promptEs}</p>
          {showHint ? (
            <p className="mt-2 text-sm font-medium text-amber-600 dark:text-amber-400">
              Pista: {ex.romajiHint}
            </p>
          ) : null}
        </div>

        {/* Answer tray */}
        <div className="mt-5 min-h-[84px] rounded-2xl border-2 border-dashed border-slate-300 bg-slate-100/70 p-3 dark:border-slate-700 dark:bg-slate-900/60">
          {selectedTokens.length === 0 ? (
            <p className="py-4 text-center text-sm text-slate-400 dark:text-slate-500">
              Toca los bloques de abajo para construir la oración...
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {selectedTokens.map((tok) => (
                <button
                  key={tok.id}
                  type="button"
                  disabled={Boolean(feedback)}
                  onClick={() => {
                    triggerLightTapHaptic(hapticsEnabled);
                    setSelectedTokens((prev) => prev.filter((item) => item.id !== tok.id));
                  }}
                  className="font-jp rounded-xl border-2 border-sky-500/60 bg-sky-500/15 px-3.5 py-2 text-base font-bold text-sky-700 shadow-sm transition active:scale-95 dark:text-sky-200"
                >
                  {tok.text}
                </button>
              ))}
            </div>
          )}
        </div>

        {selectedTokens.length > 0 && !feedback ? (
          <div className="mt-2 flex justify-end">
            <button
              type="button"
              onClick={() => setSelectedTokens([])}
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-700 dark:text-slate-400"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Limpiar
            </button>
          </div>
        ) : null}

        {/* Bank tiles */}
        <div className="mt-5 flex flex-wrap justify-center gap-2.5">
          {ex.shuffledBank.map((tok) => {
            const isUsed = selectedIds.has(tok.id);
            return (
              <button
                key={tok.id}
                type="button"
                disabled={isUsed || Boolean(feedback)}
                onClick={() => {
                  triggerLightTapHaptic(hapticsEnabled);
                  setSelectedTokens((prev) => [...prev, tok]);
                }}
                className={`font-jp rounded-xl border-2 px-4 py-2.5 text-base font-bold transition active:scale-95 ${
                  isUsed
                    ? 'border-slate-200 bg-slate-200/50 text-transparent dark:border-slate-800 dark:bg-slate-800/40'
                    : 'border-slate-200 bg-white text-slate-900 shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100'
                }`}
              >
                {tok.text}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  const renderFillBlank = (ex: FillBlankExerciseItem) => {
    const parts = ex.promptJp.split('___');
    return (
      <div className="flex flex-col">
        <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
          Completa el hueco
        </span>

        <div className="mt-4 rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <p className="font-jp text-2xl font-bold leading-relaxed text-slate-900 dark:text-white">
            {parts[0]}
            <span className="mx-1.5 inline-block min-w-[56px] rounded-xl border-b-4 border-emerald-500 bg-emerald-500/10 px-3 py-0.5 text-emerald-600 dark:text-emerald-400">
              {selectedOption ?? '___'}
            </span>
            {parts[1] ?? ''}
          </p>
          <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">{ex.promptEs}</p>
          {showHint ? (
            <p className="mt-2 text-xs font-medium text-amber-600 dark:text-amber-400">
              {ex.romajiHint}
            </p>
          ) : null}
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3">
          {ex.options.map((opt) => {
            const isSelected = selectedOption === opt;
            const isCorrectOpt = feedback && opt === ex.answer;
            const isWrongSelected = feedback && isSelected && !feedback.isCorrect;

            let btnClass =
              'border-slate-200 bg-white text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100';
            if (isCorrectOpt) {
              btnClass =
                'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300';
            } else if (isWrongSelected) {
              btnClass =
                'border-rose-500 bg-rose-500/15 text-rose-700 dark:text-rose-300';
            } else if (isSelected) {
              btnClass =
                'border-sky-500 bg-sky-500/10 text-sky-700 ring-2 ring-sky-500/30 dark:text-sky-300';
            }

            return (
              <button
                key={opt}
                type="button"
                disabled={Boolean(feedback)}
                onClick={() => {
                  triggerLightTapHaptic(hapticsEnabled);
                  setSelectedOption(opt);
                }}
                className={`font-jp flex min-h-[60px] items-center justify-center rounded-2xl border-2 px-4 py-3 text-xl font-bold transition active:scale-95 ${btnClass}`}
              >
                {opt}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-slate-50 dark:bg-slate-950">
      {/* Top Bar */}
      <header className="safe-pt border-b border-slate-200/80 bg-white/90 px-4 pb-3 backdrop-blur dark:border-slate-800/80 dark:bg-slate-900/90">
        <div className="mx-auto flex max-w-md items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            aria-label="Salir de la práctica"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-6 w-6" />
          </button>

          <div className="flex-1">
            <div className="h-3 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          <span className="min-w-[42px] text-right text-xs font-bold text-slate-500 dark:text-slate-400">
            {currentIndex + 1}/{exercises.length}
          </span>
        </div>
      </header>

      {/* Main Exercise Area */}
      <main className="flex-1 overflow-y-auto px-5 py-5">
        <div className="mx-auto max-w-md">
          {/* Hint button row */}
          <div className="mb-3 flex items-center justify-between">
            <span className="truncate text-xs font-medium text-slate-400">{title}</span>
            <button
              type="button"
              onClick={() => setShowHint((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition active:scale-95 ${
                showHint
                  ? 'border-amber-500/40 bg-amber-500/15 text-amber-600 dark:text-amber-300'
                  : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              {showHint ? (
                <>
                  <EyeOff className="h-3.5 w-3.5" />
                  Ocultar pista
                </>
              ) : (
                <>
                  <Eye className="h-3.5 w-3.5" />
                  Pista (Romaji)
                </>
              )}
            </button>
          </div>

          {currentExercise.kind === 'multiple_choice_jp_es' ||
          currentExercise.kind === 'multiple_choice_es_jp'
            ? renderMultipleChoice(currentExercise)
            : null}
          {currentExercise.kind === 'match_pairs'
            ? renderMatchPairs(currentExercise)
            : null}
          {currentExercise.kind === 'word_bank'
            ? renderWordBank(currentExercise)
            : null}
          {currentExercise.kind === 'fill_blank'
            ? renderFillBlank(currentExercise)
            : null}
        </div>
      </main>

      {/* Fixed Bottom Action / Feedback Panel */}
      <footer
        className={`safe-pb border-t px-5 pt-3 transition-colors ${
          feedback
            ? feedback.isCorrect
              ? 'border-emerald-500/30 bg-emerald-50 dark:bg-emerald-950/60'
              : 'border-rose-500/30 bg-rose-50 dark:bg-rose-950/60'
            : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
        }`}
      >
        <div className="mx-auto max-w-md">
          {feedback ? (
            <div className="space-y-3">
              <div className="flex items-start gap-2.5">
                {feedback.isCorrect ? (
                  <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <XCircle className="mt-0.5 h-6 w-6 shrink-0 text-rose-600 dark:text-rose-400" />
                )}
                <div className="flex-1 text-sm">
                  <p
                    className={`font-extrabold ${
                      feedback.isCorrect
                        ? 'text-emerald-700 dark:text-emerald-300'
                        : 'text-rose-700 dark:text-rose-300'
                    }`}
                  >
                    {feedback.isCorrect ? '¡Correcto!' : 'Respuesta incorrecta'}
                  </p>
                  {feedback.correctAnswerText ? (
                    <p className="mt-0.5 font-jp font-semibold text-rose-800 dark:text-rose-200">
                      Solución: {feedback.correctAnswerText}
                    </p>
                  ) : null}
                  {feedback.explanation ? (
                    <p className="mt-1 flex items-start gap-1 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                      <HelpCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 opacity-70" />
                      <span>{feedback.explanation}</span>
                    </p>
                  ) : null}
                </div>
              </div>

              <button
                type="button"
                onClick={handleNext}
                className={`w-full rounded-2xl py-3.5 text-base font-bold text-white shadow-sm transition active:scale-[0.98] ${
                  feedback.isCorrect
                    ? 'bg-emerald-500 hover:bg-emerald-600'
                    : 'bg-rose-500 hover:bg-rose-600'
                }`}
              >
                {currentIndex + 1 < exercises.length ? 'Continuar' : 'Ver resumen'}
              </button>
            </div>
          ) : currentExercise.kind === 'match_pairs' ? (
            <p className="py-2 text-center text-xs font-medium text-slate-500 dark:text-slate-400">
              Conecta todos los pares para continuar
            </p>
          ) : (
            <button
              type="button"
              disabled={!canCheck}
              onClick={handleCheckAnswer}
              className={`w-full rounded-2xl py-3.5 text-base font-bold transition active:scale-[0.98] ${
                canCheck
                  ? 'bg-emerald-500 text-white shadow-md shadow-emerald-500/20'
                  : 'bg-slate-200 text-slate-400 dark:bg-slate-800 dark:text-slate-600'
              }`}
            >
              Comprobar
            </button>
          )}
        </div>
      </footer>
    </div>
  );
};
