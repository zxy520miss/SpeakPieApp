export interface WordToken {
  word: string;
  phonetic?: string;
  pos?: string;
  meaning?: string;
  stress?: boolean;
}

export interface DialogueLine {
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
  category: 'daily' | 'workplace';
  level: 'A2' | 'B1' | 'B2' | 'C1';
  durationMin: number;
  xp: number;
  lines: DialogueLine[];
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
  example?: string;
  exampleZh?: string;
  easeFactor: number;
  interval: number;
  repetitions: number;
  nextReviewAt: number;
}

export interface SquadMember {
  id: string;
  name: string;
  avatar: string;
  todayMinutes: number;
  xp: number;
  isCurrentUser?: boolean;
}

export interface SquadInfo {
  id: string;
  code: string;
  name: string;
  dailyTargetMinutes: number;
  members: SquadMember[];
}

export interface UserProgress {
  streakDays: number;
  todayMinutes: number;
  totalMinutes: number;
  xp: number;
  completedLessons: string[];
  lessonScores: Record<string, number>;
  lastActiveDate: string;
}

export interface UserSettings {
  dailyGoalMinutes: number;
  accent: 'en-US' | 'en-GB';
  speechRate: number;
  autoPlayNext: boolean;
  apiEndpoint: string;
}
