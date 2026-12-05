import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_SETTINGS } from '../config/env';
import { ReviewCard, SquadInfo, UserProgress, UserSettings } from '../types';

const KEYS = {
  PROGRESS: 'speakpie_progress_v1',
  SETTINGS: 'speakpie_settings_v1',
  REVIEW_CARDS: 'speakpie_review_cards_v1',
  SQUAD: 'speakpie_squad_v1',
};

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

const INITIAL_PROGRESS: UserProgress = {
  streakDays: 1,
  todayMinutes: 0,
  totalMinutes: 0,
  xp: 0,
  completedLessons: [],
  lessonScores: {},
  lastActiveDate: todayKey(),
};

const INITIAL_CARDS: ReviewCard[] = [
  {
    id: 'card-init-1',
    front: 'Could I grab an iced oat latte?',
    phonetic: '/kʊd aɪ ɡræb ən aɪst oʊt ˈlɑːteɪ/',
    back: '我能来一杯冰燕麦拿铁吗？',
    example: 'Could I grab a medium iced oat latte with light ice?',
    exampleZh: '我能要一杯中杯冰燕麦拿铁，少冰吗？',
    easeFactor: 2.5,
    interval: 1,
    repetitions: 0,
    nextReviewAt: Date.now() - 1000,
  },
  {
    id: 'card-init-2',
    front: 'completely swamped',
    phonetic: '/kəmˈpliːtli swɑːmpt/',
    back: '忙得不可开交；被工作淹没',
    example: "Honestly, I'm completely swamped today. Can I take a raincheck?",
    exampleZh: '说实话我今天忙翻了，我能改天再约吗？',
    easeFactor: 2.5,
    interval: 1,
    repetitions: 0,
    nextReviewAt: Date.now() - 1000,
  },
];

export function createInitialSquad(): SquadInfo {
  return {
    id: 'squad-default',
    code: 'PIE888',
    name: '我的口语打卡小队',
    dailyTargetMinutes: 20,
    members: [
      {
        id: 'u-me',
        name: '我 (Me)',
        avatar: '🎙️',
        todayMinutes: 0,
        xp: 0,
        isCurrentUser: true,
      },
    ],
  };
}

function safeJsonParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as T) : fallback;
  } catch {
    return fallback;
  }
}

export const StorageService = {
  async getProgress(): Promise<UserProgress> {
    const raw = await AsyncStorage.getItem(KEYS.PROGRESS);
    const base: UserProgress = {
      ...INITIAL_PROGRESS,
      completedLessons: [],
      lessonScores: {},
    };
    if (!raw) {
      await AsyncStorage.setItem(KEYS.PROGRESS, JSON.stringify(base));
      return base;
    }
    const parsed = safeJsonParse<Partial<UserProgress>>(raw, {});
    const merged: UserProgress = {
      ...base,
      ...parsed,
      completedLessons: Array.isArray(parsed.completedLessons) ? parsed.completedLessons : [],
      lessonScores:
        parsed.lessonScores && typeof parsed.lessonScores === 'object' ? parsed.lessonScores : {},
    };
    const today = todayKey();
    if (merged.lastActiveDate !== today) {
      merged.todayMinutes = 0;
      merged.lastActiveDate = today;
      await AsyncStorage.setItem(KEYS.PROGRESS, JSON.stringify(merged));
    }
    return merged;
  },

  async recordPractice(
    minutes: number,
    xpEarned: number,
    lessonId?: string,
    score?: number
  ): Promise<UserProgress> {
    const progress = await this.getProgress();
    progress.todayMinutes += minutes;
    progress.totalMinutes += minutes;
    progress.xp += xpEarned;
    progress.lastActiveDate = todayKey();
    if (lessonId && !progress.completedLessons.includes(lessonId)) {
      progress.completedLessons.push(lessonId);
    }
    if (lessonId && typeof score === 'number') {
      const prevBest = progress.lessonScores[lessonId] || 0;
      progress.lessonScores[lessonId] = Math.max(prevBest, score);
    }
    await AsyncStorage.setItem(KEYS.PROGRESS, JSON.stringify(progress));

    const squad = await this.getSquad();
    squad.members = squad.members.map((m) =>
      m.isCurrentUser
        ? {
            ...m,
            todayMinutes: m.todayMinutes + minutes,
            xp: m.xp + xpEarned,
          }
        : m
    );
    await this.saveSquad(squad);

    return progress;
  },

  async getSettings(): Promise<UserSettings> {
    const raw = await AsyncStorage.getItem(KEYS.SETTINGS);
    if (!raw) {
      await AsyncStorage.setItem(KEYS.SETTINGS, JSON.stringify(DEFAULT_SETTINGS));
      return { ...DEFAULT_SETTINGS };
    }
    const parsed = safeJsonParse<Partial<UserSettings>>(raw, {});
    return { ...DEFAULT_SETTINGS, ...parsed };
  },

  async saveSettings(settings: UserSettings): Promise<void> {
    await AsyncStorage.setItem(KEYS.SETTINGS, JSON.stringify(settings));
  },

  async getReviewCards(): Promise<ReviewCard[]> {
    const raw = await AsyncStorage.getItem(KEYS.REVIEW_CARDS);
    if (!raw) {
      await AsyncStorage.setItem(KEYS.REVIEW_CARDS, JSON.stringify(INITIAL_CARDS));
      return [...INITIAL_CARDS];
    }
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [...INITIAL_CARDS];
    } catch {
      return [...INITIAL_CARDS];
    }
  },

  async saveReviewCards(cards: ReviewCard[]): Promise<void> {
    await AsyncStorage.setItem(KEYS.REVIEW_CARDS, JSON.stringify(cards));
  },

  async upsertReviewCard(input: {
    front: string;
    phonetic?: string;
    back: string;
    example?: string;
    exampleZh?: string;
  }): Promise<{ cards: ReviewCard[]; isDuplicate: boolean }> {
    const normalizedFront = input.front.trim();
    const cards = await this.getReviewCards();
    const existingIndex = cards.findIndex(
      (c) => c.front.trim().toLowerCase() === normalizedFront.toLowerCase()
    );

    if (existingIndex >= 0) {
      cards[existingIndex] = {
        ...cards[existingIndex],
        phonetic: input.phonetic?.trim() || cards[existingIndex].phonetic,
        back: input.back.trim() || cards[existingIndex].back,
        example: input.example?.trim() || cards[existingIndex].example,
        exampleZh: input.exampleZh?.trim() || cards[existingIndex].exampleZh,
      };
      await this.saveReviewCards(cards);
      return { cards, isDuplicate: true };
    }

    const newCard: ReviewCard = {
      id: `card-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      front: normalizedFront,
      phonetic: input.phonetic?.trim() || undefined,
      back: input.back.trim(),
      example: input.example?.trim() || undefined,
      exampleZh: input.exampleZh?.trim() || undefined,
      easeFactor: 2.5,
      interval: 1,
      repetitions: 0,
      nextReviewAt: Date.now() - 1000,
    };
    const nextCards = [newCard, ...cards];
    await this.saveReviewCards(nextCards);
    return { cards: nextCards, isDuplicate: false };
  },

  async deleteReviewCard(cardId: string): Promise<ReviewCard[]> {
    const cards = await this.getReviewCards();
    const nextCards = cards.filter((c) => c.id !== cardId);
    await this.saveReviewCards(nextCards);
    return nextCards;
  },

  async getSquad(): Promise<SquadInfo> {
    const raw = await AsyncStorage.getItem(KEYS.SQUAD);
    if (!raw) {
      const fresh = createInitialSquad();
      await AsyncStorage.setItem(KEYS.SQUAD, JSON.stringify(fresh));
      return fresh;
    }
    const parsed = safeJsonParse<Partial<SquadInfo>>(raw, {});
    if (!Array.isArray(parsed.members) || !parsed.members.some((m) => m.isCurrentUser)) {
      const fresh = createInitialSquad();
      await AsyncStorage.setItem(KEYS.SQUAD, JSON.stringify(fresh));
      return fresh;
    }
    return {
      ...createInitialSquad(),
      ...parsed,
      members: parsed.members,
    };
  },

  async saveSquad(squad: SquadInfo): Promise<void> {
    await AsyncStorage.setItem(KEYS.SQUAD, JSON.stringify(squad));
  },

  async resetAll(): Promise<void> {
    await AsyncStorage.multiRemove(Object.values(KEYS));
  },
};
