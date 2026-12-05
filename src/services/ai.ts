import { StorageService } from './storage';

export interface AiChatReply {
  replyEn: string;
  replyZh: string;
  polishTip?: string;
}

export const AiService = {
  async chat(userMessage: string, scenario = 'Daily Conversation'): Promise<AiChatReply> {
    const settings = await StorageService.getSettings();

    // 若用户在设置页配置了云端 HTTP 接口（原 cloudfunctions/aiTutor），优先请求远端
    if (settings.apiEndpoint) {
      try {
        const res = await fetch(`${settings.apiEndpoint.replace(/\/$/, '')}/aiTutor`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: userMessage, scenario }),
        });
        if (res.ok) {
          return await res.json();
        }
      } catch {
        // 网络不可用时无缝降级至本地智能教练
      }
    }

    const lower = userMessage.toLowerCase();
    if (lower.includes('coffee') || lower.includes('latte')) {
      return {
        replyEn: 'Nice choice! Do you usually prefer oat milk or regular whole milk in your latte?',
        replyZh: '很棒的选择！你喝拿铁平时更喜欢燕麦奶还是全脂牛奶？',
        polishTip: '点单时加上 "Could I grab..." 会比直接说 "I want..." 更地道自然。',
      };
    }
    if (lower.includes('meeting') || lower.includes('project') || lower.includes('deadline')) {
      return {
        replyEn: "Got it. What's the biggest bottleneck your team is running into right now?",
        replyZh: '明白了。你们团队目前遇到的最大瓶颈是什么？',
        polishTip: '职场同步进度时，可用 "running into a blocker" 描述遇到阻碍。',
      };
    }
    return {
      replyEn: `That makes a lot of sense! How would you explain "${userMessage}" to a native friend in one sentence?`,
      replyZh: `很有道理！如果用一句话向母语朋友解释 "${userMessage}"，你会怎么说？`,
      polishTip: '试着用短句连接词（like, honestly, actually）让口语听起来更有呼吸感。',
    };
  },
};
