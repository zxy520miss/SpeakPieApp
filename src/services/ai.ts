import { StorageService } from './storage';
import { SentenceAnalysis, SentenceAnalyzer } from './sentence-analyzer';

export interface ChatTurn {
  role: 'user' | 'assistant';
  text: string;
}

export interface AiChatReply {
  replyEn: string;
  replyZh: string;
  polishTip?: string;
  nativeUpgrade?: string;
  analysis?: SentenceAnalysis;
}

export interface SessionDebrief {
  turnCount: number;
  userWordCount: number;
  fluencyScore: number;
  highlights: string[];
  upgrades: { original: string; upgraded: string; reason: string }[];
  nextStepAdvice: string;
}

export const SCENARIOS = [
  { id: 'daily', label: '☕ 日常闲聊', starterEn: "Hey! How's your week going so far? Anything exciting coming up?", starterZh: '嗨！这周过得怎么样？最近有什么有趣安排吗？' },
  { id: 'work', label: '💼 职场站会', starterEn: "Morning! What's on your plate today, and are you hitting any blockers?", starterZh: '早安！你今天手头有哪些任务，有遇到什么卡点吗？' },
  { id: 'interview', label: '🎯 外企面试', starterEn: 'Walk me through a technical trade-off you had to make recently.', starterZh: '给我讲讲你最近做过的一个技术权衡吧。' },
  { id: 'travel', label: '✈️ 出国出行', starterEn: 'Welcome aboard! Is this your first time flying into Seoul?', starterZh: '欢迎登机！这是你第一次飞来首尔吗？' },
] as const;

export const AiService = {
  async chat(
    userMessage: string,
    scenario = 'daily',
    history: ChatTurn[] = []
  ): Promise<AiChatReply> {
    const settings = await StorageService.getSettings();
    const analysis = SentenceAnalyzer.analyze(userMessage);

    // 若用户在设置页配置了云端 HTTP 接口（原 cloudfunctions/aiTutor），优先请求远端并附带上下文历史
    if (settings.apiEndpoint) {
      try {
        const res = await fetch(`${settings.apiEndpoint.replace(/\/$/, '')}/aiTutor`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: userMessage, scenario, history }),
        });
        if (res.ok) {
          const data = await res.json();
          return {
            ...data,
            analysis,
            nativeUpgrade:
              data.nativeUpgrade ||
              (analysis.nativeUpgrade !== userMessage.trim() ? analysis.nativeUpgrade : undefined),
          };
        }
      } catch {
        // 网络不可用时无缝降级至本地多轮上下文口语教练
      }
    }

    const lower = userMessage.toLowerCase();
    const turnNumber = history.filter((h) => h.role === 'user').length;
    const upgraded =
      analysis.nativeUpgrade !== userMessage.trim() ? analysis.nativeUpgrade : undefined;

    if (scenario === 'work') {
      if (turnNumber === 0) {
        return {
          replyEn: "Got it. How are you prioritizing that against your other deliverables this sprint?",
          replyZh: '明白了。在本迭代的其他交付物中，你是怎么给这件事排优先级的？',
          polishTip: '同步工作优先级时，常用 "prioritize X over Y" 清晰表达取舍。',
          nativeUpgrade: upgraded,
          analysis,
        };
      }
      if (lower.includes('blocker') || lower.includes('delay') || lower.includes('bottleneck') || lower.includes('busy')) {
        return {
          replyEn: "Makes sense. Who do we need to align with first to unblock that before Friday?",
          replyZh: '很有道理。为了在周五前打通这个卡点，我们最需要先和谁对齐？',
          polishTip: '可用 "unblock" 表示解除阻碍，比 "solve the problem" 更地道。',
          nativeUpgrade: upgraded,
          analysis,
        };
      }
      return {
        replyEn: "Sounds solid! Let's circle back tomorrow morning once you have an update.",
        replyZh: '听起来很稳妥！等你明天早上有新进展后我们再回头同步。',
        polishTip: '结束职场沟通时用 "Sounds solid" 或 "Keep me posted" 非常自然。',
        nativeUpgrade: upgraded,
        analysis,
      };
    }

    if (scenario === 'interview') {
      if (turnNumber === 0) {
        return {
          replyEn: "Interesting approach. What was the biggest bottleneck or pushback you faced during that migration?",
          replyZh: '很有意思的方案。在迁移过程中你遇到的最大瓶颈或反对意见是什么？',
          polishTip: '面试回答建议采用 STAR 法则，突出你在关键决策中的 ownership。',
          nativeUpgrade: upgraded,
          analysis,
        };
      }
      return {
        replyEn: 'And how did you measure the real impact on users after shipping it?',
        replyZh: '上线之后，你们是如何量化评估它对用户的真实业务影响的？',
        polishTip: '多用可量化词汇，如 "cut latency by 40%" 或 "measurable impact"。',
        nativeUpgrade: upgraded,
        analysis,
      };
    }

    if (scenario === 'travel') {
      if (lower.includes('aisle') || lower.includes('seat') || lower.includes('bag') || lower.includes('layover')) {
        return {
          replyEn: 'No problem at all! Just make sure your carry-on fits in the overhead bin. Need anything else?',
          replyZh: '完全没问题！只要确保你的随身包能放进头顶行李舱就行。还需要其他帮助吗？',
          polishTip: '机舱内询问空乘可用 "Would it be possible to..." 显得礼貌从容。',
          nativeUpgrade: upgraded,
          analysis,
        };
      }
      return {
        replyEn: "Awesome! If you're grabbing food nearby, do you have any dietary restrictions or allergies?",
        replyZh: '太棒了！如果打算在附近吃点东西，你有什么忌口或食物过敏吗？',
        polishTip: '表达过敏直接用 "I am allergic to..." 即可。',
        nativeUpgrade: upgraded,
        analysis,
      };
    }

    // 默认日常闲聊场景（支持多轮递进追问）
    if (lower.includes('coffee') || lower.includes('latte')) {
      return {
        replyEn: 'Nice choice! Do you usually grab an iced oat latte, or switch it up depending on the weather?',
        replyZh: '好品味！你平时固定喝冰燕麦拿铁，还是会看天气换口味？',
        polishTip: '"switch it up" 是母语者常用的“换换口味/换个花样”。',
        nativeUpgrade: upgraded,
        analysis,
      };
    }
    if (turnNumber === 0) {
      return {
        replyEn: "Oh nice! What's been taking up most of your bandwidth lately?",
        replyZh: '听起来不错！最近是什么事情占用了你最多精力？',
        polishTip: '试着用 "Honestly," 或 "To be fair," 作为口语开场白缓冲语气。',
        nativeUpgrade: upgraded,
        analysis,
      };
    }
    if (turnNumber === 1) {
      return {
        replyEn: 'Totally fair! How do you usually unwind when your schedule gets that packed?',
        replyZh: '完全理解！日程排得这么满的时候，你平时一般怎么放松？',
        polishTip: '"unwind" 是比 "relax" 更地道的“下班后放松身心”。',
        nativeUpgrade: upgraded,
        analysis,
      };
    }
    return {
      replyEn: 'Love that! If we were to wrap up this topic in one takeaway, what would you say?',
      replyZh: '太赞了！如果用一句话总结我们刚才聊的重点，你会怎么表达？',
      polishTip: '连续多轮对话后可以点击右上角「整段复盘」查看本轮完整表达诊断。',
      nativeUpgrade: upgraded,
      analysis,
    };
  },

  generateDebrief(messages: { role: 'user' | 'assistant'; text: string; nativeUpgrade?: string; upgradeNote?: string }[]): SessionDebrief {
    const userMsgs = messages.filter((m) => m.role === 'user');
    const turnCount = userMsgs.length;
    const totalWords = userMsgs.reduce(
      (sum, m) => sum + m.text.trim().split(/\s+/).filter(Boolean).length,
      0
    );
    const avgWords = turnCount > 0 ? totalWords / turnCount : 0;

    const upgrades: { original: string; upgraded: string; reason: string }[] = [];
    userMsgs.forEach((m) => {
      const analysis = SentenceAnalyzer.analyze(m.text);
      if (analysis.nativeUpgrade !== m.text.trim()) {
        upgrades.push({
          original: m.text.trim(),
          upgraded: analysis.nativeUpgrade,
          reason: analysis.upgradeNote,
        });
      }
    });

    const fluencyScore = Math.min(
      98,
      Math.max(72, Math.round(76 + Math.min(12, turnCount * 3) + Math.min(10, avgWords * 0.9)))
    );

    const highlights: string[] = [];
    if (turnCount >= 3) {
      highlights.push(`完成了 ${turnCount} 轮连续英文问答，具备良好的上下文话题延展能力。`);
    } else {
      highlights.push(`完成了 ${turnCount} 轮口语输出，平均每句长度 ${avgWords.toFixed(1)} 词。`);
    }
    if (avgWords >= 8) {
      highlights.push('句式信息量充足，能够使用完整从句或连接词展开细节。');
    } else {
      highlights.push('表达简洁直接；建议后续尝试加上 because / so that 扩展原因。');
    }

    const nextStepAdvice =
      upgrades.length > 0
        ? '建议点击上方升级后的地道句型进行「跟读录音」，并将生词加入 SRS 复习卡片。'
        : '整体表达自然清晰！可以切换「职场站会」或「外企面试」场景挑战更高阶词汇。';

    return {
      turnCount,
      userWordCount: totalWords,
      fluencyScore,
      highlights,
      upgrades,
      nextStepAdvice,
    };
  },
};
