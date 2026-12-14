import type { TrackableItemType, VocabItem } from './curriculum';

export type ExerciseKind =
  | 'multiple_choice_jp_es'
  | 'multiple_choice_es_jp'
  | 'match_pairs'
  | 'word_bank'
  | 'fill_blank';

export interface MultipleChoiceOption {
  id: string;
  label: string;
  sublabel?: string;
  kanji?: string;
  kana?: string;
  romaji?: string;
}

export interface MultipleChoiceExerciseItem {
  uid: string;
  kind: 'multiple_choice_jp_es' | 'multiple_choice_es_jp';
  itemId: string;
  itemType: TrackableItemType;
  lessonId: number;
  promptText: string;
  promptKanji?: string;
  promptKana?: string;
  romajiHint: string;
  correctOptionId: string;
  correctDisplayAnswer: string;
  options: MultipleChoiceOption[];
  sourceVocab: VocabItem;
}

export interface MatchPairEntry {
  itemId: string;
  lessonId: number;
  jp: string;
  kanji?: string;
  romaji: string;
  es: string;
}

export interface MatchPairsExerciseItem {
  uid: string;
  kind: 'match_pairs';
  itemId: string;
  itemType: 'vocab';
  lessonId: number;
  pairs: MatchPairEntry[];
  romajiHint: string;
}

export interface WordBankExerciseItem {
  uid: string;
  kind: 'word_bank';
  itemId: string;
  itemType: 'sentence';
  lessonId: number;
  promptEs: string;
  correctBlocks: string[];
  shuffledBank: Array<{ id: string; text: string }>;
  romajiHint: string;
  focus: string;
}

export interface FillBlankExerciseItem {
  uid: string;
  kind: 'fill_blank';
  itemId: string;
  itemType: 'fillBlank';
  lessonId: number;
  promptJp: string;
  promptEs: string;
  answer: string;
  options: string[];
  explanation: string;
  romajiHint: string;
}

export type PracticeExercise =
  | MultipleChoiceExerciseItem
  | MatchPairsExerciseItem
  | WordBankExerciseItem
  | FillBlankExerciseItem;

export interface SessionMistake {
  itemId: string;
  label: string;
  expected: string;
  romaji?: string;
}

export interface SessionResult {
  xpEarned: number;
  totalQuestions: number;
  correctCount: number;
  accuracyPercent: number;
  mistakes: SessionMistake[];
}
