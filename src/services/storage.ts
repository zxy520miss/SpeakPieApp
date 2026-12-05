import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_SETTINGS } from '../config/env';
import { ReviewCard, SquadInfo, UserProgress, UserSettings } from '../types';

const KEYS = {
  PROGRESS: 'speakpie:progress',
  SETTINGS: 'speakpie:settings',
  REVIEW_CARDS: 'speakpie:review_cards',
  SQUAD: 'speakpie:squad',
};

const TODAY_STR = () => new Date().toISOString().slice(0, 10);

const INITIAL_PROGRESS: UserProgress = {
  xp: 240,
  streak: 5,
  todayMinutes: 8,
  lastStudyDate: TODAY_STR(),
  completedLessonIds: ['daily-coffee-run'],
  lineScores: {},
};

const INITIAL_CARDS: ReviewCard[] = [
  {
    id: 'card-swamped',
    front: 'swamped',
    phonetic: '/swɑːmpt/',
    back: 'adj. 忙得不可开交的；被工作淹没的',
    context: "Honestly, I'm completely swamped today.",
    easeFactor: 2.5,
    interval: 1,
    repetitions: 1,
    nextReviewAt: Date.now() - 1000,
  },
  {
    id: 'card-raincheck',
    front: 'take a raincheck',
    phonetic: '/ˈreɪntʃek/',
    back: 'v. phr. 改天再约；推迟邀请',
    context: 'Can I take a raincheck on dinner tonight?',
    easeFactor: 2.5,
    interval: 1,
    repetitions: 0,
    nextReviewAt: Date.now() - 1000,
  },
  {
    id: 'card-bandwidth',
    front: 'bandwidth',
    phonetic: '/ˈbændwɪdθ/',
    back: 'n. （喻指）时间余量、精力上限',
    context: "I'm a bit low on bandwidth right now.",
    easeFactor: 2.5,
    interval: 1,
    repetitions: 0,
    nextReviewAt: Date.now() - 1000,
  },
];

const INITIAL_SQUAD: SquadInfo = {
  code: 'PIE888',
  name: '早八口语冲刺派',
  goalMinutes: 15,
  members: [
    { id: 'm-1', name: 'Chloe_Lin', avatar: '🦊', streak: 14, todayMinutes: 20, weeklyXp: 680 },
    { id: 'm-me', name: '你 (Me)', avatar: '🥧', streak: 5, todayMinutes: 8, weeklyXp: 420, isMe: true },
    { id: 'm-2', name: 'Marcus_Dev', avatar: '🐼', streak: 9, todayMinutes: 15, weeklyXp: 510 },
    { id: 'm-3', name: 'Hannah_K', avatar: '🐨', streak: 3, todayMinutes: 0, weeklyXp: 230 },
  ],
};

export const StorageService = {
  async getProgress(): Promise<UserProgress> {
    const raw = await AsyncStorage.getItem(KEYS.PROGRESS);
    if (!raw) {
      await AsyncStorage.setItem(KEYS.PROGRESS, JSON.stringify(INITIAL_PROGRESS));
      return INITIAL_PROGRESS;
    }
    const parsed: UserProgress = JSON.parse(raw);
    const today = TODAY_STR();
    if (parsed.lastStudyDate !== today) {
      parsed.todayMinutes = 0;
      parsed.lastStudyDate = today;
      await AsyncStorage.setItem(KEYS.PROGRESS, JSON.stringify(parsed));
    }
    return parsed;
  },

  async saveProgress(progress: UserProgress): Promise<void> {
    await AsyncStorage.setItem(KEYS.PROGRESS, JSON.stringify(progress));
  },

  async recordPractice(minutesDelta: number, xpDelta: number, lessonId?: string): Promise<UserProgress> {
    const current = await this.getProgress();
    const updated: UserProgress = {
      ...current,
      xp: current.xp + xpDelta,
      todayMinutes: current.todayMinutes + minutesDelta,
      lastStudyDate: TODAY_STR(),
      completedLessonIds:
        lessonId && !current.completedLessonIds.includes(lessonId)
          ? [...current.completedLessonIds, lessonId]
          : current.completedLessonIds,
    };
    await this.saveProgress(updated);
    return updated;
  },

  async getSettings(): Promise<UserSettings> {
    const raw = await AsyncStorage.getItem(KEYS.SETTINGS);
    return raw ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } : DEFAULT_SETTINGS;
  },

  async saveSettings(settings: UserSettings): Promise<void> {
    await AsyncStorage.setItem(KEYS.SETTINGS, JSON.stringify(settings));
  },

  async getReviewCards(): Promise<ReviewCard[]> {
    const raw = await AsyncStorage.getItem(KEYS.REVIEW_CARDS);
    if (!raw) {
      await AsyncStorage.setItem(KEYS.REVIEW_CARDS, JSON.stringify(INITIAL_CARDS));
      return INITIAL_CARDS;
    }
    return JSON.parse(raw);
  },

  async saveReviewCards(cards: ReviewCard[]): Promise<void> {
    await AsyncStorage.setItem(KEYS.REVIEW_CARDS, JSON.stringify(cards));
  },

  async addReviewCard(card: Omit<ReviewCard, 'id' | 'easeFactor' | 'interval' | 'repetitions' | 'nextReviewAt'>): Promise<void> {
    const cards = await this.getReviewCards();
    const exists = cards.some((c) => c.front.toLowerCase() === card.front.toLowerCase());
    if (exists) return;
    const newCard: ReviewCard = {
      ...card,
      id: `card-${Date.now()}`,
      easeFactor: 2.5,
      interval: 1,
      repetitions: 0,
      nextReviewAt: Date.now(),
    };
    await this.saveReviewCards([newCard, ...cards]);
  },

  async getSquad(): Promise<SquadInfo> {
    const raw = await AsyncStorage.getItem(KEYS.SQUAD);
    if (!raw) {
      await AsyncStorage.setItem(KEYS.SQUAD, JSON.stringify(INITIAL_SQUAD));
      return INITIAL_SQUAD;
    }
    return JSON.parse(raw);
  },

  async saveSquad(squad: SquadInfo): Promise<void> {
    await AsyncStorage.setItem(KEYS.SQUAD, JSON.stringify(squad));
  },

  async resetAll(): Promise<void> {
    await AsyncStorage.multiRemove(Object.values(KEYS));
  },
};
