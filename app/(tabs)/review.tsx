import React, { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ReviewRating, SrsService } from '../../src/services/srs';
import { SpeechService } from '../../src/services/speech';
import { StorageService } from '../../src/services/storage';
import { ReviewCard } from '../../src/types';

export default function ReviewScreen() {
  const [dueCards, setDueCards] = useState<ReviewCard[]>([]);
  const [revealed, setRevealed] = useState(false);

  const loadDue = useCallback(async () => {
    const cards = await SrsService.getDueCards();
    setDueCards(cards);
    setRevealed(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadDue();
    }, [loadDue])
  );

  const currentCard = dueCards[0];

  const handleRate = async (rating: ReviewRating) => {
    if (!currentCard) return;
    await SrsService.submitReview(currentCard.id, rating);
    await StorageService.recordPractice(1, 10);
    await loadDue();
  };

  if (!currentCard) {
    return (
      <View style={styles.emptyContainer}>
        <Ionicons name="checkmark-done-circle" size={64} color="#38A169" />
        <Text style={styles.emptyTitle}>今日 SRS 复习卡片已全部清空！</Text>
        <Text style={styles.emptySub}>在课程中点击任意英文单词即可添加新的记忆卡片</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.counter}>待复习卡片：剩余 {dueCards.length} 张</Text>

      <View style={styles.flashcard}>
        <Pressable
          style={styles.audioBtn}
          onPress={() => SpeechService.speak(currentCard.front, 0.88)}
        >
          <Ionicons name="volume-high" size={24} color="#FF6B35" />
        </Pressable>

        <Text style={styles.frontText}>{currentCard.front}</Text>
        {currentCard.phonetic && <Text style={styles.phonetic}>{currentCard.phonetic}</Text>}

        {revealed ? (
          <View style={styles.answerBox}>
            <Text style={styles.backText}>{currentCard.back}</Text>
            {currentCard.context && (
              <Text style={styles.contextText}>“{currentCard.context}”</Text>
            )}
          </View>
        ) : (
          <Pressable style={styles.revealBtn} onPress={() => setRevealed(true)}>
            <Text style={styles.revealBtnText}>点击显示释义与原句</Text>
          </Pressable>
        )}
      </View>

      {revealed && (
        <View style={styles.ratingRow}>
          <Pressable style={[styles.rateBtn, styles.rateAgain]} onPress={() => handleRate('again')}>
            <Text style={styles.rateTitle}>生疏</Text>
            <Text style={styles.rateSub}>1 天后重练</Text>
          </Pressable>
          <Pressable style={[styles.rateBtn, styles.rateGood]} onPress={() => handleRate('good')}>
            <Text style={styles.rateTitle}>模糊/记起</Text>
            <Text style={styles.rateSub}>按曲线延后</Text>
          </Pressable>
          <Pressable style={[styles.rateBtn, styles.rateEasy]} onPress={() => handleRate('easy')}>
            <Text style={styles.rateTitle}>脱口而出</Text>
            <Text style={styles.rateSub}>延长间隔</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: '#F8FAFC' },
  counter: { fontSize: 13, fontWeight: '700', color: '#64748B', marginBottom: 12 },
  flashcard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 24,
    minHeight: 300,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  audioBtn: {
    position: 'absolute',
    top: 18,
    right: 18,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFF5F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  frontText: { fontSize: 28, fontWeight: '800', color: '#0F172A', textAlign: 'center' },
  phonetic: { fontSize: 15, color: '#64748B', marginTop: 6 },
  revealBtn: {
    marginTop: 28,
    backgroundColor: '#FFF5F0',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 14,
  },
  revealBtnText: { color: '#FF6B35', fontWeight: '700', fontSize: 14 },
  answerBox: {
    marginTop: 24,
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    alignItems: 'center',
    width: '100%',
  },
  backText: { fontSize: 17, fontWeight: '700', color: '#1E293B', textAlign: 'center' },
  contextText: {
    fontSize: 14,
    color: '#64748B',
    fontStyle: 'italic',
    marginTop: 10,
    textAlign: 'center',
  },
  ratingRow: { flexDirection: 'row', gap: 10, marginTop: 18 },
  rateBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
  },
  rateAgain: { backgroundColor: '#FEE2E2' },
  rateGood: { backgroundColor: '#FEF3C7' },
  rateEasy: { backgroundColor: '#DCFCE7' },
  rateTitle: { fontSize: 14, fontWeight: '800', color: '#1E293B' },
  rateSub: { fontSize: 11, color: '#475569', marginTop: 2 },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#F8FAFC',
  },
  emptyTitle: { fontSize: 18, fontWeight: '800', color: '#0F172A', marginTop: 14 },
  emptySub: { fontSize: 13, color: '#64748B', marginTop: 6, textAlign: 'center' },
});
