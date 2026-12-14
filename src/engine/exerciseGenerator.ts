import type {
  FillBlankExercise,
  ItemProgress,
  KanaChar,
  KanaGroup,
  Lesson,
  SentenceExercise,
  VocabItem,
} from '../types/curriculum';
import type {
  FillBlankExerciseItem,
  MatchPairsExerciseItem,
  MultipleChoiceExerciseItem,
  PracticeExercise,
  WordBankExerciseItem,
} from '../types/exercise';

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildMultipleChoiceExercise(
  vocab: VocabItem,
  distractorPool: VocabItem[],
  lessonId: number,
  direction: 'jp_es' | 'es_jp',
  uidSuffix: string
): MultipleChoiceExerciseItem {
  const candidates = shuffleArray(
    distractorPool.filter((item) => item.id !== vocab.id && item.es !== vocab.es)
  ).slice(0, 3);

  const allOptions = shuffleArray([vocab, ...candidates]);

  if (direction === 'jp_es') {
    return {
      uid: `mc_jpes_${vocab.id}_${uidSuffix}`,
      kind: 'multiple_choice_jp_es',
      itemId: vocab.id,
      itemType: 'vocab',
      lessonId,
      promptText: vocab.jp,
      promptKanji: vocab.kanji,
      promptKana: vocab.jp,
      romajiHint: vocab.romaji,
      correctOptionId: vocab.id,
      correctDisplayAnswer: vocab.es,
      sourceVocab: vocab,
      options: allOptions.map((opt) => ({
        id: opt.id,
        label: opt.es,
      })),
    };
  }

  return {
    uid: `mc_esjp_${vocab.id}_${uidSuffix}`,
    kind: 'multiple_choice_es_jp',
    itemId: vocab.id,
    itemType: 'vocab',
    lessonId,
    promptText: vocab.es,
    romajiHint: vocab.romaji,
    correctOptionId: vocab.id,
    correctDisplayAnswer: vocab.jp,
    sourceVocab: vocab,
    options: allOptions.map((opt) => ({
      id: opt.id,
      label: opt.jp,
      kanji: opt.kanji,
      kana: opt.jp,
      romaji: opt.romaji,
    })),
  };
}

function buildMatchPairsExercise(
  vocabItems: VocabItem[],
  lessonId: number,
  uidSuffix: string
): MatchPairsExerciseItem {
  const selected = shuffleArray(vocabItems).slice(0, Math.min(5, vocabItems.length));
  return {
    uid: `match_${lessonId}_${uidSuffix}`,
    kind: 'match_pairs',
    itemId: selected[0]?.id ?? `match_${lessonId}`,
    itemType: 'vocab',
    lessonId,
    pairs: selected.map((v) => ({
      itemId: v.id,
      lessonId,
      jp: v.jp,
      kanji: v.kanji,
      romaji: v.romaji,
      es: v.es,
    })),
    romajiHint: selected.map((v) => `${v.jp} = ${v.romaji}`).join(' · '),
  };
}

function buildWordBankExercise(
  sentence: SentenceExercise,
  lessonId: number,
  uidSuffix: string
): WordBankExerciseItem {
  const rawTokens = [...sentence.jp_blocks, ...sentence.distractors];
  const shuffledBank = shuffleArray(
    rawTokens.map((text, index) => ({
      id: `${sentence.id}_tok_${index}`,
      text,
    }))
  );

  return {
    uid: `wb_${sentence.id}_${uidSuffix}`,
    kind: 'word_bank',
    itemId: sentence.id,
    itemType: 'sentence',
    lessonId,
    promptEs: sentence.es,
    correctBlocks: sentence.jp_blocks,
    shuffledBank,
    romajiHint: sentence.romaji,
    focus: sentence.focus,
  };
}

function buildFillBlankExercise(
  fillBlank: FillBlankExercise,
  lessonId: number,
  uidSuffix: string
): FillBlankExerciseItem {
  return {
    uid: `fb_${fillBlank.id}_${uidSuffix}`,
    kind: 'fill_blank',
    itemId: fillBlank.id,
    itemType: 'fillBlank',
    lessonId,
    promptJp: fillBlank.prompt_jp,
    promptEs: fillBlank.prompt_es,
    answer: fillBlank.answer,
    options: shuffleArray(fillBlank.options),
    explanation: fillBlank.explanation,
    romajiHint: `Respuesta clave: ${fillBlank.answer} (${fillBlank.prompt_es})`,
  };
}

/**
 * Generates a balanced ~10-exercise practice round for a specific lesson,
 * mixing all 4 Duolingo-style mechanics.
 */
export function generateLessonSession(
  lesson: Lesson,
  distractorVocabPool: VocabItem[],
  targetCount = 10
): PracticeExercise[] {
  const exercises: PracticeExercise[] = [];
  const shuffledVocab = shuffleArray(lesson.vocabulary);
  const shuffledSentences = shuffleArray(lesson.sentences);
  const shuffledFillBlanks = shuffleArray(lesson.fillBlanks);

  // 1. Multiple choice JP -> ES (2 exercises)
  shuffledVocab.slice(0, 2).forEach((vocab, idx) => {
    exercises.push(
      buildMultipleChoiceExercise(
        vocab,
        distractorVocabPool,
        lesson.id,
        'jp_es',
        `a${idx}`
      )
    );
  });

  // 2. Multiple choice ES -> JP (2 exercises)
  shuffledVocab.slice(2, 4).forEach((vocab, idx) => {
    exercises.push(
      buildMultipleChoiceExercise(
        vocab,
        distractorVocabPool,
        lesson.id,
        'es_jp',
        `b${idx}`
      )
    );
  });

  // 3. Match pairs (1 round of up to 5 pairs)
  if (lesson.vocabulary.length >= 2) {
    exercises.push(buildMatchPairsExercise(lesson.vocabulary, lesson.id, 'm1'));
  }

  // 4. Word bank sentences (2 to 3 exercises)
  shuffledSentences.slice(0, 3).forEach((sentence, idx) => {
    exercises.push(buildWordBankExercise(sentence, lesson.id, `s${idx}`));
  });

  // 5. Fill in the blank (2 exercises)
  shuffledFillBlanks.slice(0, 2).forEach((fb, idx) => {
    exercises.push(buildFillBlankExercise(fb, lesson.id, `f${idx}`));
  });

  // Top up with extra vocab multiple choice if lesson has fewer items than targetCount
  let extraIdx = 4;
  while (exercises.length < targetCount && extraIdx < shuffledVocab.length) {
    const vocab = shuffledVocab[extraIdx];
    const dir = extraIdx % 2 === 0 ? 'jp_es' : 'es_jp';
    exercises.push(
      buildMultipleChoiceExercise(
        vocab,
        distractorVocabPool,
        lesson.id,
        dir,
        `extra_${extraIdx}`
      )
    );
    extraIdx += 1;
  }

  return shuffleArray(exercises).slice(0, targetCount);
}

/**
 * Generates a targeted review session from previously failed items across all lessons.
 */
export function generateReviewSession(
  reviewItems: ItemProgress[],
  allLessons: Lesson[],
  targetCount = 10
): PracticeExercise[] {
  const allVocab = allLessons.flatMap((l) => l.vocabulary);
  const exercises: PracticeExercise[] = [];
  const reviewVocabList: Array<{ vocab: VocabItem; lessonId: number }> = [];

  for (const stat of reviewItems) {
    const lesson = allLessons.find((l) => l.id === stat.lessonId);
    if (!lesson) continue;

    if (stat.itemType === 'vocab') {
      const vocab = lesson.vocabulary.find((v) => v.id === stat.itemId);
      if (vocab) {
        reviewVocabList.push({ vocab, lessonId: lesson.id });
        const direction = exercises.length % 2 === 0 ? 'jp_es' : 'es_jp';
        exercises.push(
          buildMultipleChoiceExercise(
            vocab,
            allVocab,
            lesson.id,
            direction,
            `rev_${exercises.length}`
          )
        );
      }
    } else if (stat.itemType === 'sentence') {
      const sentence = lesson.sentences.find((s) => s.id === stat.itemId);
      if (sentence) {
        exercises.push(buildWordBankExercise(sentence, lesson.id, `rev_${exercises.length}`));
      }
    } else if (stat.itemType === 'fillBlank') {
      const fb = lesson.fillBlanks.find((f) => f.id === stat.itemId);
      if (fb) {
        exercises.push(buildFillBlankExercise(fb, lesson.id, `rev_${exercises.length}`));
      }
    }
  }

  // Add a match round if there are at least 3 failed vocabulary items
  if (reviewVocabList.length >= 3 && exercises.length < targetCount) {
    exercises.push(
      buildMatchPairsExercise(
        reviewVocabList.map((entry) => entry.vocab),
        reviewVocabList[0].lessonId,
        'rev_match'
      )
    );
  }

  return shuffleArray(exercises).slice(0, targetCount);
}

export interface KanaQuizQuestion {
  id: string;
  target: KanaChar;
  options: string[];
}

/**
 * Generates a recognition quiz mixing characters from one or more selected Kana groups.
 */
export function generateMixedKanaQuiz(
  selectedGroups: KanaGroup[],
  allGroupsInScript: KanaGroup[],
  maxQuestions = 15
): KanaQuizQuestion[] {
  const combinedChars = selectedGroups.flatMap((g) => g.chars);
  const uniqueChars = combinedChars.filter(
    (item, idx, arr) => arr.findIndex((c) => c.char === item.char) === idx
  );

  const selectedRomajiPool = Array.from(new Set(uniqueChars.map((c) => c.romaji)));
  const allRomajiPool = Array.from(
    new Set(allGroupsInScript.flatMap((g) => g.chars.map((c) => c.romaji)))
  );

  const targetChars = shuffleArray(uniqueChars).slice(0, maxQuestions);

  return targetChars.map((target, idx) => {
    const primaryDistractors = selectedRomajiPool.filter((r) => r !== target.romaji);
    const fallbackDistractors = allRomajiPool.filter(
      (r) => r !== target.romaji && !primaryDistractors.includes(r)
    );

    const distractors = [
      ...shuffleArray(primaryDistractors).slice(0, 3),
      ...shuffleArray(fallbackDistractors),
    ]
      .filter((value, index, self) => self.indexOf(value) === index)
      .slice(0, 3);

    return {
      id: `mixed_q_${idx}_${target.char}`,
      target,
      options: shuffleArray([target.romaji, ...distractors]),
    };
  });
}

/**
 * Generates a quick recognition quiz for a single Kana group.
 */
export function generateKanaGroupQuiz(
  group: KanaGroup,
  allGroupsInScript: KanaGroup[],
  maxQuestions = 8
): KanaQuizQuestion[] {
  return generateMixedKanaQuiz([group], allGroupsInScript, maxQuestions);
}
