import { SquadInfo } from '../types';
import { StorageService } from './storage';

export const SquadService = {
  async getSquad(): Promise<SquadInfo> {
    const squad = await StorageService.getSquad();
    const progress = await StorageService.getProgress();
    const members = squad.members
      .map((m) =>
        m.isMe
          ? { ...m, todayMinutes: progress.todayMinutes, streak: progress.streak, weeklyXp: progress.xp }
          : m
      )
      .sort((a, b) => b.weeklyXp - a.weeklyXp);
    return { ...squad, members };
  },

  async joinOrCreateSquad(code: string, name?: string): Promise<SquadInfo> {
    const current = await this.getSquad();
    const updated: SquadInfo = {
      ...current,
      code: code.trim().toUpperCase() || 'PIE888',
      name: name?.trim() || `口语冲刺小队 #${code.trim().toUpperCase()}`,
    };
    await StorageService.saveSquad(updated);
    return updated;
  },
};
