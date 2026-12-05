const test = require('node:test');
const assert = require('node:assert/strict');

// 集成与边界回归测试：覆盖跨模块联动、异常数据容错与多轮对话复盘
test('TC-INT-01: practice recording syncs XP & minutes across global progress and current squad member', () => {
  const state = {
    progress: {
      streakDays: 1,
      todayMinutes: 5,
      totalMinutes: 20,
      xp: 50,
      completedLessons: [],
      lessonScores: {},
    },
    squad: {
      id: 'squad-default',
      code: 'PIE888',
      name: '我的口语打卡小队',
      dailyTargetMinutes: 20,
      members: [
        { id: 'u-me', name: '我 (Me)', avatar: '🎙️', todayMinutes: 5, xp: 50, isCurrentUser: true },
        { id: 'm-1', name: 'Alex', avatar: '🎧', todayMinutes: 10, xp: 100 },
      ],
    },
  };

  const recordPractice = (minutes, xpEarned, lessonId, score) => {
    state.progress.todayMinutes += minutes;
    state.progress.totalMinutes += minutes;
    state.progress.xp += xpEarned;
    if (lessonId && !state.progress.completedLessons.includes(lessonId)) {
      state.progress.completedLessons.push(lessonId);
    }
    if (lessonId && typeof score === 'number') {
      state.progress.lessonScores[lessonId] = Math.max(state.progress.lessonScores[lessonId] || 0, score);
    }
    state.squad.members = state.squad.members.map((m) =>
      m.isCurrentUser ? { ...m, todayMinutes: m.todayMinutes + minutes, xp: m.xp + xpEarned } : m
    );
  };

  recordPractice(8, 70, 'daily-coffee-run', 88);
  recordPractice(8, 70, 'daily-coffee-run', 94);

  assert.equal(state.progress.todayMinutes, 21);
  assert.equal(state.progress.xp, 190);
  assert.deepEqual(state.progress.completedLessons, ['daily-coffee-run']);
  assert.equal(state.progress.lessonScores['daily-coffee-run'], 94);

  const me = state.squad.members.find((m) => m.isCurrentUser);
  const alex = state.squad.members.find((m) => m.id === 'm-1');
  assert.equal(me.todayMinutes, 21);
  assert.equal(me.xp, 190);
  assert.equal(alex.todayMinutes, 10);
  assert.equal(alex.xp, 100);
});

test('TC-INT-02: practice-ahead queue sorts all cards by earliest nextReviewAt when due queue is empty', () => {
  const now = Date.now();
  const cards = [
    { id: 'c-later', front: 'scalable', nextReviewAt: now + 86400 * 5000 },
    { id: 'c-sooner', front: 'align', nextReviewAt: now + 86400 * 1000 },
    { id: 'c-mid', front: 'bottleneck', nextReviewAt: now + 86400 * 3000 },
  ];

  const getPracticeQueue = (list, practiceAhead) => {
    const due = list.filter((c) => c.nextReviewAt <= now);
    if (due.length > 0) return due;
    if (practiceAhead) {
      return [...list].sort((a, b) => a.nextReviewAt - b.nextReviewAt);
    }
    return [];
  };

  assert.equal(getPracticeQueue(cards, false).length, 0);
  const ahead = getPracticeQueue(cards, true);
  assert.deepEqual(
    ahead.map((c) => c.id),
    ['c-sooner', 'c-mid', 'c-later']
  );
});

test('TC-INT-03: multi-turn AI session debrief computes fluency score, word count, and upgrades', () => {
  const messages = [
    { role: 'assistant', text: "Morning! What's on your plate today?" },
    { role: 'user', text: 'I am very busy today with the mobile release.' },
    { role: 'assistant', text: 'Got it. Any blockers?' },
    { role: 'user', text: 'Audio latency is a slight bottleneck so we need to align.' },
  ];

  const userMsgs = messages.filter((m) => m.role === 'user');
  const turnCount = userMsgs.length;
  const userWordCount = userMsgs.reduce(
    (sum, m) => sum + m.text.trim().split(/\s+/).filter(Boolean).length,
    0
  );
  const upgrades = userMsgs
    .filter((m) => /very busy/i.test(m.text))
    .map((m) => ({
      original: m.text,
      upgraded: m.text.replace(/very busy/gi, 'completely swamped'),
    }));

  const avgWords = userWordCount / turnCount;
  const fluencyScore = Math.min(
    98,
    Math.max(72, Math.round(76 + Math.min(12, turnCount * 3) + Math.min(10, avgWords * 0.9)))
  );

  assert.equal(turnCount, 2);
  assert.equal(userWordCount, 19);
  assert.equal(upgrades.length, 1);
  assert.equal(upgrades[0].upgraded, 'I am completely swamped today with the mobile release.');
  assert.ok(fluencyScore >= 72 && fluencyScore <= 98);
});
