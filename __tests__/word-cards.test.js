const test = require('node:test');
const assert = require('node:assert/strict');

const SAMPLE_DICT = {
  grab: { word: 'grab', meaning: '快速拿取' },
  appetizer: { word: 'appetizer', meaning: '开胃菜' },
  prioritize: { word: 'prioritize', meaning: '排定优先级' },
};

function cleanWordToken(rawWord) {
  return rawWord
    .trim()
    .replace(/['’]s$/i, '')
    .replace(/^[^a-zA-Z0-9-]+|[^a-zA-Z0-9-]+$/g, '')
    .toLowerCase();
}

function lookupDictionary(rawWord) {
  const cleaned = cleanWordToken(rawWord);
  if (!cleaned) return { cleaned: '', entry: null };
  if (SAMPLE_DICT[cleaned]) return { cleaned, entry: SAMPLE_DICT[cleaned] };

  const candidates = [];
  if (cleaned.endsWith('s') && cleaned.length > 3) candidates.push(cleaned.slice(0, -1));
  if (cleaned.endsWith('ed') && cleaned.length > 4) candidates.push(cleaned.slice(0, -2), cleaned.slice(0, -1));
  if (cleaned.endsWith('ing') && cleaned.length > 5) {
    const stem = cleaned.slice(0, -3);
    candidates.push(stem, `${stem}e`);
    if (stem.length >= 2 && stem[stem.length - 1] === stem[stem.length - 2]) {
      candidates.push(stem.slice(0, -1));
    }
  }
  for (const cand of candidates) {
    if (SAMPLE_DICT[cand]) return { cleaned, entry: SAMPLE_DICT[cand] };
  }
  return { cleaned, entry: null };
}

test('TC-WC-01: lookupDictionary cleans punctuation/possessives and lemmatizes inflected forms', () => {
  assert.equal(lookupDictionary('appetizers,').entry.word, 'appetizer');
  assert.equal(lookupDictionary('grabbing').entry.word, 'grab');
  assert.equal(lookupDictionary('prioritized').entry.word, 'prioritize');
  assert.deepEqual(lookupDictionary('tomorrow’s'), { cleaned: 'tomorrow', entry: null });
});

test('TC-WC-02 & TC-WC-03: card upsert deduplicates by normalized front and delete removes card', () => {
  let cards = [{ id: 'c1', front: 'bottleneck', back: '瓶颈', nextReviewAt: 100 }];

  const upsert = (front, back) => {
    const norm = front.trim().toLowerCase();
    const idx = cards.findIndex((c) => c.front.trim().toLowerCase() === norm);
    if (idx >= 0) {
      cards[idx] = { ...cards[idx], back };
      return true;
    }
    cards.push({ id: `c-${cards.length + 1}`, front: front.trim(), back, nextReviewAt: 100 });
    return false;
  };

  assert.equal(upsert('  Bottleneck ', '卡点'), true);
  assert.equal(cards.length, 1);
  assert.equal(cards[0].back, '卡点');

  assert.equal(upsert('align', '对齐'), false);
  assert.equal(cards.length, 2);

  cards = cards.filter((c) => c.id !== 'c1');
  assert.equal(cards.length, 1);
  assert.equal(cards[0].front, 'align');
});
