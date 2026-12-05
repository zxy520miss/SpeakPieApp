import { createInitialSquad, StorageService } from './storage';
import { SquadInfo, SquadMember } from '../types';

export interface SquadActionResult {
  ok: boolean;
  squad: SquadInfo;
  error?: string;
  message?: string;
}

const DEMO_PARTNERS: Omit<SquadMember, 'id'>[] = [
  { name: 'Chloe_Lin', avatar: '👩🏻‍💻', todayMinutes: 25, xp: 340 },
  { name: 'Marcus_Dev', avatar: '🧑🏾‍🚀', todayMinutes: 15, xp: 280 },
  { name: 'Hannah_K', avatar: '👩🏼‍🎨', todayMinutes: 20, xp: 310 },
];

export function generateInviteCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let result = '';
  for (let i = 0; i < 6; i++) {
    result += chars[Math.floor(Math.random() * chars.length)];
  }
  return result;
}

export const SquadService = {
  async joinOrCreateSquad(rawCode: string, customName?: string): Promise<SquadActionResult> {
    const current = await StorageService.getSquad();
    const cleanCode = rawCode.trim().toUpperCase().replace(/[^A-Z0-9-_]/g, '');

    if (cleanCode.length < 4) {
      return {
        ok: false,
        squad: current,
        error: '请输入至少 4 位有效邀请码（支持字母、数字或连字符）。',
      };
    }

    const me = current.members.find((m) => m.isCurrentUser) || {
      id: 'u-me',
      name: '我 (Me)',
      avatar: '🎙️',
      todayMinutes: 0,
      xp: 0,
      isCurrentUser: true,
    };

    const nextSquad: SquadInfo = {
      id: `squad-${cleanCode}`,
      code: cleanCode,
      name: customName?.trim() || `口语学习小队 #${cleanCode}`,
      dailyTargetMinutes: current.dailyTargetMinutes || 20,
      members: [me],
    };

    await StorageService.saveSquad(nextSquad);
    return {
      ok: true,
      squad: nextSquad,
      message: `已成功加入并切换至小队「${nextSquad.name}」(${cleanCode})`,
    };
  },

  async createFreshSquad(squadName?: string): Promise<SquadActionResult> {
    const code = generateInviteCode();
    return this.joinOrCreateSquad(code, squadName || `口语攻坚队 #${code}`);
  },

  async updateMyProfile(name: string, avatar?: string): Promise<SquadActionResult> {
    const current = await StorageService.getSquad();
    const cleanName = name.trim();
    if (!cleanName) {
      return { ok: false, squad: current, error: '昵称不能为空' };
    }
    current.members = current.members.map((m) =>
      m.isCurrentUser
        ? { ...m, name: cleanName, avatar: avatar || m.avatar }
        : m
    );
    await StorageService.saveSquad(current);
    return { ok: true, squad: current, message: '个人小队资料已更新' };
  },

  async addMember(memberName: string, avatar = '🎧'): Promise<SquadActionResult> {
    const current = await StorageService.getSquad();
    const cleanName = memberName.trim();
    if (!cleanName) {
      return { ok: false, squad: current, error: '请输入队友昵称' };
    }
    const newMember: SquadMember = {
      id: `member-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: cleanName,
      avatar,
      todayMinutes: 0,
      xp: 0,
    };
    current.members = [...current.members, newMember];
    await StorageService.saveSquad(current);
    return { ok: true, squad: current, message: `已添加队友「${cleanName}」` };
  },

  async addDemoMembers(): Promise<SquadActionResult> {
    const current = await StorageService.getSquad();
    const existingNames = new Set(current.members.map((m) => m.name));
    const toAdd = DEMO_PARTNERS.filter((p) => !existingNames.has(p.name)).map((p, idx) => ({
      ...p,
      id: `demo-${Date.now()}-${idx}`,
    }));
    current.members = [...current.members, ...toAdd];
    await StorageService.saveSquad(current);
    return {
      ok: true,
      squad: current,
      message: toAdd.length > 0 ? `已加入 ${toAdd.length} 名练习搭档（可随时点击移除）` : '练习搭档已在队中',
    };
  },

  async removeMember(memberId: string): Promise<SquadActionResult> {
    const current = await StorageService.getSquad();
    const target = current.members.find((m) => m.id === memberId);
    if (!target) {
      return { ok: false, squad: current, error: '未找到该小队成员' };
    }
    if (target.isCurrentUser) {
      return {
        ok: false,
        squad: current,
        error: '不能直接移除自己，如需离开请点击「退出当前小队」。',
      };
    }
    current.members = current.members.filter((m) => m.id !== memberId);
    await StorageService.saveSquad(current);
    return { ok: true, squad: current, message: `已将「${target.name}」移出小队` };
  },

  async clearOtherMembers(): Promise<SquadActionResult> {
    const current = await StorageService.getSquad();
    current.members = current.members.filter((m) => m.isCurrentUser);
    await StorageService.saveSquad(current);
    return { ok: true, squad: current, message: '已清空所有非本人队友记录' };
  },

  async leaveSquad(): Promise<SquadActionResult> {
    const current = await StorageService.getSquad();
    const me = current.members.find((m) => m.isCurrentUser);
    const fresh = createInitialSquad();
    if (me) {
      fresh.members[0] = { ...me };
    }
    await StorageService.saveSquad(fresh);
    return { ok: true, squad: fresh, message: '已退出原小队并返回个人默认小队' };
  },
};
