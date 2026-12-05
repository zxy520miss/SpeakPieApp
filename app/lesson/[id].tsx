import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { getLessonById } from '../../src/data/lessons';
import { AudioBar } from '../../src/components/AudioBar';
import { WordPopup } from '../../src/components/WordPopup';
import { DictionaryService } from '../../src/services/dictionary';
import { StorageService } from '../../src/services/storage';
import { DictEntry } from '../../src/types';

export default function LessonDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const lesson = getLessonById(id || '');

  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedWord, setSelectedWord] = useState<DictEntry | null>(null);
  const [scores, setScores] = useState<Record<string, number>>({});

  if (!lesson) {
    return (
      <View style={styles.center}>
        <Text>未找到对应课程</Text>
      </View>
    );
  }

  const line = lesson.lines[currentIndex];
  const isLast = currentIndex === lesson.lines.length - 1;

  const handleWordTap = (wordText: string) => {
    const entry = DictionaryService.lookup(wordText);
    setSelectedWord(entry);
  };

  const handleCompleteLesson = async () => {
    await StorageService.recordPractice(lesson.durationMin, lesson.xp, lesson.id);
    router.back();
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* 顶部进度指示器 */}
      <View style={styles.progressHeader}>
        <Text style={styles.lessonHeaderTitle}>{lesson.title}</Text>
        <Text style={styles.stepText}>
          {currentIndex + 1} / {lesson.lines.length}
        </Text>
      </View>
      <View style={styles.barTrack}>
        <View
          style={[
            styles.barFill,
            { width: `${((currentIndex + 1) / lesson.lines.length) * 100}%` },
          ]}
        />
      </View>

      {/* 核心句子交互卡片 */}
      <View style={styles.sentenceCard}>
        <View style={styles.speakerRow}>
          <Text style={styles.speakerBadge}>{line.speaker}</Text>
          {scores[line.id] !== undefined && (
            <Text style={styles.lineScore}>最高得分：{scores[line.id]}</Text>
          )}
        </View>

        <Text style={styles.tapHint}>点击下方任意单词可查看音标释义并加入生词本</Text>

        <View style={styles.tokensWrap}>
          {line.tokens.map((token, idx) => (
            <Pressable
              key={idx}
              onPress={() => handleWordTap(token.word)}
              style={[styles.tokenBtn, token.stress && styles.tokenStress]}
            >
              <Text style={[styles.tokenText, token.stress && styles.tokenTextStress]}>
                {token.word}
              </Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.zhText}>{line.zh}</Text>

        {line.phoneticTip && (
          <View style={styles.tipBox}>
            <Ionicons name="bulb-outline" size={16} color="#D97706" />
            <Text style={styles.tipText}>{line.phoneticTip}</Text>
          </View>
        )}

        <AudioBar
          key={line.id}
          text={line.en}
          onScoreRecorded={(score) =>
            setScores((prev) => ({
              ...prev,
              [line.id]: Math.max(prev[line.id] || 0, score),
            }))
          }
        />
      </View>

      {/* 句间导航按钮 */}
      <View style={styles.navRow}>
        <Pressable
          style={[styles.navBtn, currentIndex === 0 && styles.navBtnDisabled]}
          disabled={currentIndex === 0}
          onPress={() => setCurrentIndex((i) => Math.max(0, i - 1))}
        >
          <Text style={styles.navBtnText}>上一句</Text>
        </Pressable>

        {isLast ? (
          <Pressable style={styles.finishBtn} onPress={handleCompleteLesson}>
            <Text style={styles.finishBtnText}>完成课程 (+{lesson.xp} XP)</Text>
          </Pressable>
        ) : (
          <Pressable
            style={styles.nextBtn}
            onPress={() => setCurrentIndex((i) => Math.min(lesson.lines.length - 1, i + 1))}
          >
            <Text style={styles.finishBtnText}>下一句</Text>
          </Pressable>
        )}
      </View>

      <WordPopup
        entry={selectedWord}
        contextSentence={line.en}
        onClose={() => setSelectedWord(null)}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  content: { padding: 16, paddingBottom: 36 },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  lessonHeaderTitle: { fontSize: 15, fontWeight: '700', color: '#334155', flex: 1 },
  stepText: { fontSize: 13, fontWeight: '800', color: '#FF6B35' },
  barTrack: {
    height: 6,
    backgroundColor: '#E2E8F0',
    borderRadius: 3,
    marginBottom: 16,
    overflow: 'hidden',
  },
  barFill: { height: '100%', backgroundColor: '#FF6B35' },
  sentenceCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  speakerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  speakerBadge: {
    backgroundColor: '#1E293B',
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    overflow: 'hidden',
  },
  lineScore: { fontSize: 13, fontWeight: '800', color: '#38A169' },
  tapHint: { fontSize: 11, color: '#94A3B8', marginTop: 10 },
  tokensWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 10,
  },
  tokenBtn: {
    paddingHorizontal: 6,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: '#F8FAFC',
  },
  tokenStress: {
    backgroundColor: '#FFF5F0',
  },
  tokenText: { fontSize: 20, fontWeight: '600', color: '#1E293B' },
  tokenTextStress: { color: '#FF6B35', fontWeight: '800' },
  zhText: { fontSize: 15, color: '#475569', marginTop: 14, lineHeight: 22 },
  tipBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    backgroundColor: '#FFFBEB',
    padding: 10,
    borderRadius: 10,
    marginTop: 12,
  },
  tipText: { flex: 1, fontSize: 12, color: '#92400E', lineHeight: 18 },
  navRow: { flexDirection: 'row', gap: 12, marginTop: 18 },
  navBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: '#E2E8F0',
    alignItems: 'center',
  },
  navBtnDisabled: { opacity: 0.45 },
  navBtnText: { fontSize: 15, fontWeight: '700', color: '#334155' },
  nextBtn: {
    flex: 2,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: '#1E293B',
    alignItems: 'center',
  },
  finishBtn: {
    flex: 2,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: '#FF6B35',
    alignItems: 'center',
  },
  finishBtnText: { fontSize: 15, fontWeight: '800', color: '#FFFFFF' },
});
