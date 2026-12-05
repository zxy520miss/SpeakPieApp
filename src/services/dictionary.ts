import { DICTIONARY_DATA } from '../data/dictionary';
import { DictEntry } from '../types';
import { StorageService } from './storage';

export const DictionaryService = {
  lookup(rawWord: string): DictEntry {
    const cleaned = rawWord.replace(/[^a-zA-Z'-]/g, '').toLowerCase();
    if (DICTIONARY_DATA[cleaned]) {
      return DICTIONARY_DATA[cleaned];
    }
    return {
      word: cleaned || rawWord,
      phonetic: '/ˈstʌdi/',
      pos: 'word',
      meaning: '点击“加入生词本”以在 SRS 复习卡片中巩固该词',
      example: `Practice "${cleaned || rawWord}" in context for better retention.`,
      exampleZh: `在语境中练习 "${cleaned || rawWord}" 以加深记忆。`,
    };
  },

  async saveWordToDeck(entry: DictEntry, contextSentence?: string): Promise<void> {
    await StorageService.addReviewCard({
      front: entry.word,
      phonetic: entry.phonetic,
      back: `${entry.pos} ${entry.meaning}`,
      context: contextSentence || entry.example,
    });
  },
};
