import React, { useEffect, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ALL_LESSONS } from '../../src/data/lessons';
import { lookupDictionary } from '../../src/data/dictionary';
import { DictEntry } from '../../src/types';
import { AudioBar } from '../../src/components/AudioBar';
import { SpeechService } from '../../src/services/speech';
import { StorageService } from '../../src/services/storage';

export default function LessonDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const lesson = ALL_LESSONS.find((l) => l.id === id) || ALL_LESSONS[0];

  const [selectedWord, setSelectedWord] = useState<DictEntry | null>(null);
  const [customMeaning, setCustomMeaning] = useState('');
  const [alreadyInDeck, setAlreadyInDeck] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [lineScores, setLineScores] = useState<Record<string, number>>({});
  const [completedBanner, setCompletedBanner] = useState(false);

  useEffect(() => {
    return () => {
      SpeechService.stopSpeaking();
    };
  }, []);

  const handleWordPress = async (rawWord: string) => {
    const { cleaned, entry } = lookupDictionary(rawWord);
    const wordKey = cleaned || rawWord.replace(/[^a-zA-Z-]/g, '');
    if (!wordKey) return;

    const cards = await StorageService.getReviewCards();
    const exists = cards.some(
      (c) => c.front.trim().toLowerCase() === (entry?.word || wordKey).toLowerCase()
    );
    setAlreadyInDeck(exists);
    setSavedNotice(false);

    if (entry) {
      setSelectedWord(entry);
      setCustomMeaning(entry.meaning);
    } else {
      setSelectedWord({
        word: wordKey,
        phonetic: '点击下方喇叭听原声示范',
        pos: 'vocab.',
        meaning: '可在下方补充自定义中文释义后加入生词本',
        example: rawWord,
        exampleZh: '',
      });
      setCustomMeaning('');
    }
    SpeechService.speak(entry?.word || wordKey);
  };

  const handleAddToReview = async () => {
    if (!selectedWord) return;
    await StorageService.upsertReviewCard({
      front: selectedWord.word,
      phonetic: selectedWord.phonetic.startsWith('/') ? selectedWord.phonetic : undefined,
      back: `${selectedWord.pos} ${customMeaning.trim() || selectedWord.meaning}`,
      example: selectedWord.example,
      exampleZh: selectedWord.exampleZh,
    });
    setAlreadyInDeck(true);
    setSavedNotice(true);
  };

  const handleCompleteLesson = async () => {
    const scores = Object.values(lineScores);
    const bestScore = scores.length > 0 ? Math.max(...scores) : 85;
    await StorageService.recordPractice(lesson.durationMin, lesson.xp, lesson.id, bestScore);
    setCompletedBanner(true);
    setTimeout(() => {
      router.back();
    }, 900);
  };

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.headerCard}>
          <Text style={styles.badge}>
            {lesson.level} · 约 {lesson.durationMin} 分钟 · +{lesson.xp} XP
          </Text>
          <Text style={styles.title}>{lesson.title}</Text>
          <Text style={styles.subtitle}>{lesson.subtitle}</Text>
          <Text style={styles.hint}>💡 点击句子中的任意单词可查看音标、慢速发音并加入生词本</Text>
        </View>

        {completedBanner && (
          <View style={styles.doneBanner}>
            <Ionicons name="trophy" size={20} color="#15803D" />
            <Text style={styles.doneBannerText}>
              恭喜完成课程！已记录学习时长并获得 +{lesson.xp} XP
            </Text>
          </View>
        )}

        {lesson.lines.map((line, index) => (
          <View key={line.id} style={styles.lineCard}>
            <View style={styles.speakerRow}>
              <Text style={styles.speaker}>
                {index + 1}. {line.speaker}
              </Text>
              {lineScores[line.id] !== undefined && (
                <Text style={styles.scoreTag}>最高跟读 {lineScores[line.id]} 分</Text>
              )}
            </View>

            <View style={styles.tokensWrap}>
              {line.tokens.map((tok, idx) => (
                <Pressable
                  key={`${line.id}-${idx}`}
                  onPress={() => handleWordPress(tok.word)}
                  style={[styles.wordBtn, tok.stress && styles.stressWordBtn]}
                >
                  <Text style={[styles.wordText, tok.stress && styles.stressWordText]}>
                    {tok.word}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Text style={styles.zhText}>{line.zh}</Text>

            {line.phoneticTip && (
              <View style={styles.tipBox}>
                <Ionicons name="musical-notes-outline" size={15} color="#FF6B35" />
                <Text style={styles.tipText}>{line.phoneticTip}</Text>
              </View>
            )}

            <AudioBar
              text={line.en}
              onScoreRecorded={(score) =>
                setLineScores((prev) => ({
                  ...prev,
                  [line.id]: Math.max(prev[line.id] || 0, score),
                }))
              }
            />
          </View>
        ))}

        <Pressable style={styles.completeBtn} onPress={handleCompleteLesson}>
          <Ionicons name="checkmark-circle" size={22} color="#FFFFFF" />
          <Text style={styles.completeBtnText}>完成本课练习并领取 +{lesson.xp} XP</Text>
        </Pressable>
      </ScrollView>

      {/* 交互单词卡弹窗 */}
      <Modal
        visible={!!selectedWord}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedWord(null)}
      >
        <Pressable style={styles.modalBackdrop} onPress={() => setSelectedWord(null)}>
          <Pressable style={styles.modalCard} onPress={() => {}}>
            {selectedWord && (
              <>
                <View style={styles.modalTop}>
                  <View>
                    <Text style={styles.modalWord}>{selectedWord.word}</Text>
                    <Text style={styles.modalPhonetic}>
                      {selectedWord.pos} {selectedWord.phonetic}
                    </Text>
                  </View>
                  <View style={styles.modalAudioBtns}>
                    <Pressable
                      style={styles.speakCircle}
                      onPress={() => SpeechService.speak(selectedWord.word)}
                    >
                      <Ionicons name="volume-high" size={20} color="#FF6B35" />
                    </Pressable>
                    <Pressable
                      style={[styles.speakCircle, { backgroundColor: '#F1F5F9' }]}
                      onPress={() => SpeechService.speak(selectedWord.word, 0.65)}
                    >
                      <Ionicons name="speedometer-outline" size={20} color="#475569" />
                    </Pressable>
                  </View>
                </View>

                <Text style={styles.modalMeaning}>{selectedWord.meaning}</Text>

                {selectedWord.pos === 'vocab.' && (
                  <TextInput
                    style={styles.customInput}
                    value={customMeaning}
                    onChangeText={setCustomMeaning}
                    placeholder="输入自定义中文释义..."
                  />
                )}

                {selectedWord.exampleZh ? (
                  <View style={styles.exampleBox}>
                    <Text style={styles.exampleEn}>{selectedWord.example}</Text>
                    <Text style={styles.exampleZh}>{selectedWord.exampleZh}</Text>
                  </View>
                ) : null}

                <Pressable
                  style={[
                    styles.addCardBtn,
                    (savedNotice || alreadyInDeck) && styles.addCardBtnDone,
                  ]}
                  onPress={handleAddToReview}
                >
                  <Ionicons
                    name={savedNotice || alreadyInDeck ? 'checkmark' : 'bookmark-outline'}
                    size={18}
                    color="#FFFFFF"
                  />
                  <Text style={styles.addCardText}>
                    {savedNotice
                      ? '已加入 SRS 生词本 ✓'
                      : alreadyInDeck
                        ? '已在生词本中（点击更新）'
                        : '加入 SRS 记忆复习本'}
                  </Text>
                </Pressable>
              </>
            )}
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F8FAFC' },
  content: { padding: 16, paddingBottom: 40 },
  headerCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  badge: { fontSize: 12, fontWeight: '700', color: '#FF6B35', marginBottom: 4 },
  title: { fontSize: 20, fontWeight: '800', color: '#0F172A' },
  subtitle: { fontSize: 13, color: '#64748B', marginTop: 4 },
  hint: { fontSize: 12, color: '#94A3B8', marginTop: 10 },
  doneBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#DCFCE7',
    padding: 12,
    borderRadius: 14,
    marginBottom: 12,
  },
  doneBannerText: { fontSize: 13, fontWeight: '700', color: '#166534' },
  lineCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  speakerRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  speaker: { fontSize: 12, fontWeight: '700', color: '#64748B' },
  scoreTag: { fontSize: 12, fontWeight: '700', color: '#FF6B35' },
  tokensWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginBottom: 8 },
  wordBtn: { paddingHorizontal: 4, paddingVertical: 2, borderRadius: 6 },
  stressWordBtn: { backgroundColor: '#FFF5F0' },
  wordText: { fontSize: 18, fontWeight: '600', color: '#1E293B' },
  stressWordText: { color: '#D9480F', fontWeight: '800' },
  zhText: { fontSize: 14, color: '#475569', marginTop: 4 },
  tipBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#F8FAFC',
    padding: 10,
    borderRadius: 10,
    marginTop: 10,
  },
  tipText: { flex: 1, fontSize: 12, color: '#475569' },
  completeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#16A34A',
    paddingVertical: 15,
    borderRadius: 16,
    gap: 8,
    marginTop: 8,
  },
  completeBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'center',
    padding: 24,
  },
  modalCard: { backgroundColor: '#FFFFFF', borderRadius: 20, padding: 20 },
  modalTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  modalWord: { fontSize: 22, fontWeight: '800', color: '#0F172A' },
  modalPhonetic: { fontSize: 13, color: '#64748B', marginTop: 2 },
  modalAudioBtns: { flexDirection: 'row', gap: 8 },
  speakCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFF5F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalMeaning: { fontSize: 15, fontWeight: '600', color: '#1E293B', marginBottom: 10 },
  customInput: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13,
    marginBottom: 10,
  },
  exampleBox: { backgroundColor: '#F8FAFC', padding: 12, borderRadius: 12, marginBottom: 14 },
  exampleEn: { fontSize: 13, fontWeight: '600', color: '#334155' },
  exampleZh: { fontSize: 12, color: '#64748B', marginTop: 4 },
  addCardBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FF6B35',
    paddingVertical: 12,
    borderRadius: 12,
    gap: 6,
  },
  addCardBtnDone: { backgroundColor: '#16A34A' },
  addCardText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
});
