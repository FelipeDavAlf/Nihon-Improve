import type { Lesson, VocabItem } from '../../types/curriculum';
import lesson01 from './lesson_01.json';
import lesson0203 from './lesson_02_03.json';
import lesson04 from './lesson_04.json';
import lesson05 from './lesson_05.json';
import lesson06 from './lesson_06.json';

// Register new lessons here as JSON files are added to src/data/lessons/
const rawLessons: Lesson[] = [
  lesson01 as Lesson,
  lesson0203 as Lesson,
  lesson04 as Lesson,
  lesson05 as Lesson,
  lesson06 as Lesson,
];

export const LESSONS: Lesson[] = [...rawLessons].sort((a, b) => a.id - b.id);

export function getLessonById(lessonId: number): Lesson | undefined {
  return LESSONS.find((lesson) => lesson.id === lessonId);
}

export function getVocabularyUpToLesson(lessonId: number): VocabItem[] {
  return LESSONS.filter((lesson) => lesson.id <= lessonId).flatMap(
    (lesson) => lesson.vocabulary
  );
}

export function getAllVocabulary(): VocabItem[] {
  return LESSONS.flatMap((lesson) => lesson.vocabulary);
}
