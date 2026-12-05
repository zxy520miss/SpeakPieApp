const test = require('node:test');
const assert = require('node:assert/strict');

function resolvePlaybackParams(customRate, settings) {
  const isSlow = typeof customRate === 'number' && customRate < 0.85;
  const rawRate = typeof customRate === 'number' ? customRate : settings.speechRate ?? 0.92;
  const rate = Math.max(0.5, Math.min(1.4, Number(rawRate.toFixed(2))));
  return {
    rate,
    accent: settings.accent ?? 'en-US',
    mode: isSlow ? 'slow' : 'normal',
  };
}

function applyEnforcedPlaybackRate(audio, targetRate) {
  const clamped = Math.max(0.5, Math.min(1.4, targetRate));
  audio.playbackRate = clamped;
  audio.defaultPlaybackRate = clamped;
}

test('TC-SP-01: resolvePlaybackParams distinguishes slow mode and clamps extreme bounds', () => {
  const slow = resolvePlaybackParams(0.65, { accent: 'en-GB', speechRate: 0.92 });
  assert.deepEqual(slow, { rate: 0.65, accent: 'en-GB', mode: 'slow' });

  const normal = resolvePlaybackParams(undefined, { accent: 'en-US', speechRate: 1.05 });
  assert.deepEqual(normal, { rate: 1.05, accent: 'en-US', mode: 'normal' });

  const clamped = resolvePlaybackParams(0.1, { accent: 'en-US', speechRate: 0.92 });
  assert.equal(clamped.rate, 0.5);
});

test('TC-SP-02: applyEnforcedPlaybackRate locks slow speed against browser 1.0x reset', () => {
  const mockAudio = { playbackRate: 1.0, defaultPlaybackRate: 1.0 };
  applyEnforcedPlaybackRate(mockAudio, 0.65);
  assert.equal(mockAudio.playbackRate, 0.65);
  assert.equal(mockAudio.defaultPlaybackRate, 0.65);
});
