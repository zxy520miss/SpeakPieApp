const test = require('node:test');
const assert = require('node:assert/strict');

// 镜像验证 SM-2 间隔重复算法核心逻辑
function calculateNextReview(card, rating) {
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

test('SM-2: rating "again" resets repetitions and sets 1-day interval', () => {
  const card = { id: '1', front: 'swamped', back: '忙翻了', easeFactor: 2.5, interval: 6, repetitions: 3, nextReviewAt: 0 };
  const next = calculateNextReview(card, 'again');
  assert.equal(next.repetitions, 0);
  assert.equal(next.interval, 1);
  assert.equal(next.easeFactor, 1.96);
});

test('SM-2: rating "good" progresses interval 1 -> 3 -> round(3 * EF)', () => {
  let card = { id: '2', front: 'align', back: '对齐', easeFactor: 2.5, interval: 1, repetitions: 0, nextReviewAt: 0 };
  card = calculateNextReview(card, 'good');
  assert.equal(card.interval, 1);
  assert.equal(card.repetitions, 1);

  card = calculateNextReview(card, 'good');
  assert.equal(card.interval, 3);
  assert.equal(card.repetitions, 2);

  card = calculateNextReview(card, 'good');
  assert.equal(card.interval, 8);
  assert.equal(card.repetitions, 3);
});

test('SM-2: easeFactor never drops below 1.3 floor', () => {
  let card = { id: '3', front: 'bottleneck', back: '瓶颈', easeFactor: 1.35, interval: 1, repetitions: 1, nextReviewAt: 0 };
  card = calculateNextReview(card, 'again');
  assert.equal(card.easeFactor, 1.3);
});
