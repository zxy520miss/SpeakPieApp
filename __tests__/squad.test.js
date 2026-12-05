const test = require('node:test');
const assert = require('node:assert/strict');

// 镜像测试：小队初始化、加入/切换、成员增删与自我保护逻辑
function createInitialSquad() {
  return {
    id: 'squad-default',
    code: 'PIE888',
    name: '我的口语打卡小队',
    dailyTargetMinutes: 20,
    members: [
      { id: 'u-me', name: '我 (Me)', avatar: '🎙️', todayMinutes: 0, xp: 0, isCurrentUser: true },
    ],
  };
}

function joinOrCreateSquad(current, rawCode, customName) {
  const cleanCode = rawCode.trim().toUpperCase().replace(/[^A-Z0-9-_]/g, '');
  if (cleanCode.length < 4) {
    return { ok: false, squad: current, error: '邀请码至少4位' };
  }
  const me = current.members.find((m) => m.isCurrentUser);
  return {
    ok: true,
    squad: {
      id: `squad-${cleanCode}`,
      code: cleanCode,
      name: customName || `口语学习小队 #${cleanCode}`,
      dailyTargetMinutes: current.dailyTargetMinutes,
      members: [me],
    },
  };
}

function removeMember(current, memberId) {
  const target = current.members.find((m) => m.id === memberId);
  if (!target) return { ok: false, squad: current, error: '未找到成员' };
  if (target.isCurrentUser) return { ok: false, squad: current, error: '不能直接移除自己' };
  return {
    ok: true,
    squad: {
      ...current,
      members: current.members.filter((m) => m.id !== memberId),
    },
  };
}

test('TC-SQ-01: initial squad contains only current user and zero fictional test accounts', () => {
  const squad = createInitialSquad();
  assert.equal(squad.members.length, 1);
  assert.equal(squad.members[0].isCurrentUser, true);
  assert.equal(squad.members.some((m) => m.name === 'Chloe_Lin'), false);
});

test('TC-SQ-02: joinOrCreateSquad validates invite code and preserves current user stats', () => {
  const base = createInitialSquad();
  base.members[0].xp = 120;
  base.members[0].todayMinutes = 15;

  const invalid = joinOrCreateSquad(base, 'ab');
  assert.equal(invalid.ok, false);

  const joined = joinOrCreateSquad(base, '  team-2026  ');
  assert.equal(joined.ok, true);
  assert.equal(joined.squad.code, 'TEAM-2026');
  assert.equal(joined.squad.members.length, 1);
  assert.equal(joined.squad.members[0].xp, 120);
  assert.equal(joined.squad.members[0].todayMinutes, 15);
});

test('TC-SQ-03: removeMember deletes target teammate while protecting current user', () => {
  const squad = createInitialSquad();
  squad.members.push({ id: 'm-1', name: 'Alice', avatar: '🎧', todayMinutes: 10, xp: 50 });

  const selfAttempt = removeMember(squad, 'u-me');
  assert.equal(selfAttempt.ok, false);

  const removed = removeMember(squad, 'm-1');
  assert.equal(removed.ok, true);
  assert.equal(removed.squad.members.length, 1);
  assert.equal(removed.squad.members[0].id, 'u-me');
});
