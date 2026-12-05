import { DAILY_LESSONS } from './lessons-daily';
import { WORKPLACE_LESSONS } from './lessons-workplace';
import { Lesson, TrackCategory } from '../types';

export const ALL_LESSONS: Lesson[] = [...DAILY_LESSONS, ...WORKPLACE_LESSONS];

export function getLessonsByCategory(category: TrackCategory): Lesson[] {
  return ALL_LESSONS.filter((lesson) => lesson.category === category);
}

export function getLessonById(id: string): Lesson | undefined {
  return ALL_LESSONS.find((lesson) => lesson.id === id);
}
