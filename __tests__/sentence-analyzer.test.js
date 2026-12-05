const test = require('node:test');
const assert = require('node:assert/strict');

const WEAK_WORDS = new Set(['to', 'for', 'of', 'the', 'a', 'an', 'in', 'on', 'at', 'and', 'can', 'you']);

function analyzeSentence(sentence) {
  const trimmed = sentence.trim();
  const words = trimmed.split(/\s+/).filter(Boolean);
  const chunks = [];
  for (let i = 0; i < words.length; i += 3) {
    chunks.push(words.slice(i, i + 3).join(' '));
  }

  const linkingTips = [];
  for (let i = 0; i < words.length - 1; i++) {
    const w1 = words[i].replace(/[^a-zA-Z]/g, '');
    const w2 = words[i + 1].replace(/[^a-zA-Z]/g, '');
    if (w1 && w2 && /[^aeiouAEIOU]$/.test(w1) && /^[aeiouAEIOU]/.test(w2)) {
      linkingTips.push(`「${w1} ${w2}」存在辅元连读，可平滑拼读为一个音节流。`);
    }
  }

  const foundWeak = words
    .map((w) => w.toLowerCase().replace(/[^a-z]/g, ''))
    .filter((w) => WEAK_WORDS.has(w));
  if (foundWeak.length > 0) {
    linkingTips.push(`功能词（${Array.from(new Set(foundWeak)).slice(0, 4).join(' / ')}）建议轻读弱化，突出实词重音。`);
  }

  let nativeUpgrade = trimmed;
  if (/very busy/i.test(trimmed)) {
    nativeUpgrade = trimmed.replace(/very busy/gi, 'completely swamped');
  }
  return { original: trimmed, chunks, linkingTips, nativeUpgrade };
}

test('SentenceAnalyzer: splits thought groups and detects consonant-vowel linking', () => {
  const res = analyzeSentence('Could I grab an iced oat latte');
  assert.deepEqual(res.chunks, ['Could I grab', 'an iced oat', 'latte']);
  assert.ok(res.linkingTips.some((t) => t.includes('Could I')));
  assert.ok(res.linkingTips.some((t) => t.includes('grab an')));
});

test('SentenceAnalyzer: upgrades "very busy" to "completely swamped"', () => {
  const res = analyzeSentence('I am very busy today');
  assert.equal(res.nativeUpgrade, 'I am completely swamped today');
});
