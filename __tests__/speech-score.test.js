const test = require('node:test');
const assert = require('node:assert/strict');

function computePronunciationScore(targetSentence, durationMs, jitter = 0) {
  const words = targetSentence.trim().split(/\s+/).filter(Boolean);
  const wordCount = Math.max(1, words.length);
  const expectedMs = wordCount * 380;
  const safeDuration = Math.max(200, durationMs);
  const ratio = Math.min(safeDuration, expectedMs) / Math.max(safeDuration, expectedMs);
  const rawScore = Math.round(74 + ratio * 24 + jitter);
  const score = Math.max(65, Math.min(99, rawScore));

  let feedback = '节奏自然，重音位置准确！';
  if (score >= 90) {
    feedback = '发音非常地道！连读与语调几乎接近母语者。';
  } else if (score >= 80) {
    feedback = '整体流畅清晰，注意句尾降调与功能词弱读。';
  } else {
    feedback = '语速略快或停顿较多，建议先听慢速示范再跟读一遍。';
  }
  return { score, feedback };
}

test('Speech scoring: gives high score when duration matches natural speaking pace', () => {
  const res = computePronunciationScore('Could I grab an iced oat latte', 2660, 0);
  assert.equal(res.score, 98);
  assert.ok(res.feedback.includes('地道'));
});

test('Speech scoring: clamps score within [65, 99] for extreme durations', () => {
  const tooFast = computePronunciationScore('Could I grab an iced oat latte', 100, 0);
  assert.ok(tooFast.score >= 65 && tooFast.score <= 99);

  const tooSlow = computePronunciationScore('Hi', 20000, 0);
  assert.ok(tooSlow.score >= 65 && tooSlow.score <= 99);
});
