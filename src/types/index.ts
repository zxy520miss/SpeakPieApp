export type TrackCategory = 'daily' | 'workplace';

export interface WordToken {
  word: string;
  phonetic?: string;
  pos?: string;
  meaning?: string;
  stress?: boolean;
}

export interface LessonLine {
  id: string;
  speaker: string;
  en: string;
  zh: string;
  phoneticTip?: string;
  tokens: WordToken[];
}

export interface Lesson {
  id: string;
  title: string;
  subtitle: string;
  category: TrackCategory;
  level: 'A2' | 'B1' | 'B2' | 'C1';
  durationMin: number;
  xp: number;
  lines: LessonLine[];
}

export interface DictEntry {
  word: string;
  phonetic: string;
  pos: string;
  meaning: string;
  example: string;
  exampleZh: string;
}

export interface ReviewCard {
  id: string;
  front: string;
  phonetic?: string;
  back: string;
  context?: string;
  easeFactor: number;
  interval: number; // days
  repetitions: number;
  nextReviewAt: number; // timestamp
}

export interface SquadMember {
  id: string;
  name: string;
  avatar: string;
  streak: number;
  todayMinutes: number;
  weeklyXp: number;
  isMe?: boolean;
}

export interface SquadInfo {
  code: string;
  name: string;
  goalMinutes: number;
  members: SquadMember[];
}

export interface UserSettings {
  dailyGoalMinutes: number;
  speechRate: number;
  accent: 'en-US' | 'en-GB';
  autoPlayNext: boolean;
  apiEndpoint: string;
}

export interface UserProgress {
  xp: number;
  streak: number;
  todayMinutes: number;
  lastStudyDate: string;
  completedLessonIds: string[];
  lineScores: Record<string, number>;
}
