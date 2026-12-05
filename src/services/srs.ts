import { ReviewCard } from '../types';
import { StorageService } from './storage';

export type ReviewRating = 'again' | 'good' | 'easy';

/**
 * SM-2 间隔重复算法实现（与原小程序 services/srs.ts 逻辑保持一致）
 */
export function calculateNextReview(card: ReviewCard, rating: ReviewRating): ReviewCard {
  const quality = rating === 'again' ? 1 : rating === 'good' ? 4 : 5;
  let { easeFactor, interval, repetitions } = card;

  if (quality < 3) {
    repetitions = 0;
    interval = 1;
  } else {
    if (repetitions === 0) {
      interval = 1;
    } else if (repetitions === 1) {
      interval = 3;
    } else {
      interval = Math.round(interval * easeFactor);
    }
    repetitions += 1;
  }

  easeFactor = Math.max(1.3, easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02)));
  const dayMs = 24 * 60 * 60 * 1000;

  return {
    ...card,
    easeFactor: Number(easeFactor.toFixed(2)),
    interval,
    repetitions,
    nextReviewAt: Date.now() + interval * dayMs,
  };
}

export const SrsService = {
  async getDueCards(): Promise<ReviewCard[]> {
    const all = await StorageService.getReviewCards();
    const now = Date.now();
    return all.filter((c) => c.nextReviewAt <= now);
  },

  async submitReview(cardId: string, rating: ReviewRating): Promise<ReviewCard[]> {
    const all = await StorageService.getReviewCards();
    const updated = all.map((c) => (c.id === cardId ? calculateNextReview(c, rating) : c));
    await StorageService.saveReviewCards(updated);
    return updated;
  },
};
