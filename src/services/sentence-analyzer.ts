export interface SentenceAnalysis {
  original: string;
  chunks: string[];
  linkingTips: string[];
  nativeUpgrade: string;
  upgradeNote: string;
}

const WEAK_WORDS = new Set(['to', 'for', 'of', 'the', 'a', 'an', 'in', 'on', 'at', 'and', 'can', 'you']);

export const SentenceAnalyzer = {
  analyze(sentence: string): SentenceAnalysis {
    const trimmed = sentence.trim();
    const words = trimmed.split(/\s+/);

    // 按每 3-4 个词切分意群（Thought Groups）
    const chunks: string[] = [];
    for (let i = 0; i < words.length; i += 3) {
      chunks.push(words.slice(i, i + 3).join(' '));
    }

    // 识别辅音+元音连读与弱读现象
    const linkingTips: string[] = [];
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
    if (linkingTips.length === 0) {
      linkingTips.push('注意句子末尾的自然语调下降，保持每个意群之间的短暂停顿。');
    }

    // 地道表达升级建议
    let nativeUpgrade = trimmed;
    let upgradeNote = '表达清晰自然，符合日常英语交流习惯。';
    if (/very busy/i.test(trimmed)) {
      nativeUpgrade = trimmed.replace(/very busy/gi, 'completely swamped');
      upgradeNote = '用 "completely swamped" 替代 "very busy"，口语地道度显著提升。';
    } else if (/want to meet/i.test(trimmed)) {
      nativeUpgrade = trimmed.replace(/want to meet/gi, 'want to catch up');
      upgradeNote = '朋友或同事间约见面常用 "catch up" 替代较生硬的 "meet"。';
    } else if (/i think/i.test(trimmed)) {
      nativeUpgrade = trimmed.replace(/i think/gi, 'From my perspective,');
      upgradeNote = '职场讨论中可用 "From my perspective" 或 "The way I see it" 增强专业感。';
    }

    return {
      original: trimmed,
      chunks,
      linkingTips,
      nativeUpgrade,
      upgradeNote,
    };
  },
};
