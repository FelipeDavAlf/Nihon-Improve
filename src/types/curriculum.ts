export interface VocabItem {
  id: string;
  jp: string;
  kanji?: string;
  romaji: string;
  es: string;
  category: string;
}

export interface GrammarNote {
  pattern: string;
  summary: string;
}

export interface SentenceExercise {
  id: string;
  es: string;
  jp_blocks: string[];
  distractors: string[];
  romaji: string;
  focus: string;
}

export interface FillBlankExercise {
  id: string;
  prompt_jp: string;
  prompt_es: string;
  answer: string;
  options: string[];
  explanation: string;
}

export interface Lesson {
  id: number;
  title: string;
  description: string;
  vocabulary: VocabItem[];
  grammarNotes: GrammarNote[];
  sentences: SentenceExercise[];
  fillBlanks: FillBlankExercise[];
}

export type KanaScript = 'hiragana' | 'katakana';

export type KanaGroupCategory = 'gojuon' | 'dakuten' | 'handakuten' | 'yoon';

export interface KanaChar {
  char: string;
  romaji: string;
}

export interface KanaGroup {
  id: string;
  label: string;
  category: KanaGroupCategory;
  chars: KanaChar[];
}

export interface KanaDataset {
  hiragana: KanaGroup[];
  katakana: KanaGroup[];
}

export interface KanjiExample {
  word: string;
  reading: string;
  romaji: string;
  meaning_es: string;
}

export interface KanjiItem {
  id: string;
  lessonId: number;
  char: string;
  meaning_es: string;
  onyomi: string[];
  kunyomi: string[];
  examples: KanjiExample[];
}

export type ReadingMode = 'kana_only' | 'kanji_furigana' | 'kanji_only';

export type ThemeMode = 'dark' | 'light';

export interface UserSettings {
  theme: ThemeMode;
  readingMode: ReadingMode;
  showRomajiByDefault: boolean;
  hapticsEnabled: boolean;
}

export type TrackableItemType = 'vocab' | 'sentence' | 'fillBlank';

export interface ItemProgress {
  itemId: string;
  itemType: TrackableItemType;
  lessonId: number;
  correctCount: number;
  wrongCount: number;
  needsReview: boolean;
  lastPracticedAt: string;
}

export interface UserProgress {
  totalXp: number;
  dailyStreak: number;
  lastPracticeDate: string | null;
  completedSessions: number;
  itemStats: Record<string, ItemProgress>;
  settings: UserSettings;
}
