import React, { useCallback, useState } from 'react';
import {
  Alert,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { StorageService } from '../../src/services/storage';
import { SrsService, ReviewRating } from '../../src/services/srs';
import { SpeechService } from '../../src/services/speech';
import { lookupDictionary } from '../../src/data/dictionary';
import { AudioBar } from '../../src/components/AudioBar';
import { ReviewCard } from '../../src/types';

export default function ReviewScreen() {
  const [tab, setTab] = useState<'due' | 'all'>('due');
  const [allCards, setAllCards] = useState<ReviewCard[]>([]);
  const [dueCards, setDueCards] = useState<ReviewCard[]>([]);
  const [practiceAhead, setPracticeAhead] = useState(false);
  const [flipped, setFlipped] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [banner, setBanner] = useState<string | null>(null);

  // 新增单词卡弹窗状态
  const [addOpen, setAddOpen] = useState(false);
  const [newFront, setNewFront] = useState('');
  const [newPhonetic, setNewPhonetic] = useState('');
  const [newBack, setNewBack] = useState('');
  const [newExample, setNewExample] = useState('');

  const loadCards = useCallback(async () => {
    const cards = await StorageService.getReviewCards();
    setAllCards(cards);
    const due = SrsService.getDueCards(cards);
    setDueCards(due);
    setFlipped(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      setPracticeAhead(false);
      loadCards();
    }, [loadCards])
  );

  const activeQueue =
    dueCards.length > 0
      ? dueCards
      : practiceAhead
        ? [...allCards].sort((a, b) => a.nextReviewAt - b.nextReviewAt)
        : [];

  const current = activeQueue[0];

  const handleRate = async (rating: ReviewRating) => {
    if (!current) return;
    const updatedCard = SrsService.calculateNextReview(current, rating);
    const nextAll = allCards.map((c) => (c.id === updatedCard.id ? updatedCard : c));
    await StorageService.saveReviewCards(nextAll);
    await StorageService.recordPractice(1, 10);

    setAllCards(nextAll);
    if (dueCards.length > 0) {
      setDueCards(SrsService.getDueCards(nextAll));
    } else if (practiceAhead) {
      // 提前巩固模式下把刚刷过的卡片移出本轮队列
      const remaining = activeQueue.slice(1);
      if (remaining.length === 0) {
        setPracticeAhead(false);
      } else {
        setDueCards(remaining);
      }
    }
    setFlipped(false);
  };

  const handleAutoLookup = () => {
    if (!newFront.trim()) return;
    const { entry } = lookupDictionary(newFront);
    if (entry) {
      setNewPhonetic(entry.phonetic);
      setNewBack(`${entry.pos} ${entry.meaning}`);
      setNewExample(entry.example);
    }
  };

  const handleSaveNewCard = async () => {
    if (!newFront.trim() || !newBack.trim()) return;
    const { cards, isDuplicate } = await StorageService.upsertReviewCard({
      front: newFront,
      phonetic: newPhonetic,
      back: newBack,
      example: newExample,
    });
    setAllCards(cards);
    setDueCards(SrsService.getDueCards(cards));
    setNewFront('');
    setNewPhonetic('');
    setNewBack('');
    setNewExample('');
    setAddOpen(false);
    setBanner(isDuplicate ? '已更新生词本中的同名单词卡！' : '已成功添加新单词卡！');
  };

  const handleDeleteCard = async (card: ReviewCard) => {
    const confirmMsg = `确定要删除单词卡「${card.front}」吗？`;
    const runDelete = async () => {
      const next = await StorageService.deleteReviewCard(card.id);
      setAllCards(next);
      setDueCards(SrsService.getDueCards(next));
      setFlipped(false);
      setBanner(`已删除卡片「${card.front}」`);
    };

    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      if (window.confirm(confirmMsg)) {
        await runDelete();
      }
      return;
    }
    Alert.alert('删除卡片', confirmMsg, [
      { text: '取消', style: 'cancel' },
      { text: '删除', style: 'destructive', onPress: runDelete },
    ]);
  };

  const filteredAllCards = allCards.filter((c) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return c.front.toLowerCase().includes(q) || c.back.toLowerCase().includes(q);
  });

  return (
    <View style={styles.container}>
      {/* 顶部模式切换与新增按钮 */}
      <View style={styles.topBar}>
        <View style={styles.tabGroup}>
          <Pressable
            style={[styles.tabBtn, tab === 'due' && styles.tabBtnActive]}
            onPress={() => setTab('due')}
          >
            <Text style={[styles.tabText, tab === 'due' && styles.tabTextActive]}>
              记忆复习 ({dueCards.length})
            </Text>
          </Pressable>
          <Pressable
            style={[styles.tabBtn, tab === 'all' && styles.tabBtnActive]}
            onPress={() => setTab('all')}
          >
            <Text style={[styles.tabText, tab === 'all' && styles.tabTextActive]}>
              全部卡片 ({allCards.length})
            </Text>
          </Pressable>
        </View>

        <Pressable style={styles.addBtn} onPress={() => setAddOpen(true)}>
          <Ionicons name="add" size={18} color="#FFFFFF" />
          <Text style={styles.addBtnText}>新增卡片</Text>
        </Pressable>
      </View>

      {banner && (
        <View style={styles.banner}>
          <Text style={styles.bannerText}>{banner}</Text>
          <Pressable onPress={() => setBanner(null)}>
            <Ionicons name="close" size={16} color="#166534" />
          </Pressable>
        </View>
      )}

      {tab === 'due' ? (
        !current ? (
          <View style={styles.emptyWrap}>
            <Text style={styles.emptyEmoji}>🎉</Text>
            <Text style={styles.emptyTitle}>今日记忆复习已全部清空！</Text>
            <Text style={styles.emptySub}>
              SM-2 遗忘曲线已自动安排下次复习时间，去课程里继续收集新地道句型吧。
            </Text>
            {allCards.length > 0 && (
              <Pressable
                style={styles.practiceAheadBtn}
                onPress={() => setPracticeAhead(true)}
              >
                <Ionicons name="refresh" size={18} color="#FFFFFF" />
                <Text style={styles.practiceAheadText}>
                  提前巩固全部 {allCards.length} 张卡片
                </Text>
              </Pressable>
            )}
          </View>
        ) : (
          <ScrollView contentContainerStyle={styles.reviewScroll}>
            <View style={styles.queueHeader}>
              <Text style={styles.counter}>
                {practiceAhead ? '提前巩固模式 · ' : '待复习队列 · '}剩余 {activeQueue.length} 张
              </Text>
              <Pressable onPress={() => handleDeleteCard(current)}>
                <Text style={styles.deleteLink}>删除此卡</Text>
              </Pressable>
            </View>

            <Pressable style={styles.card} onPress={() => setFlipped(!flipped)}>
              <Text style={styles.cardLabel}>{flipped ? '中文释义 & 语境' : '英文表达式'}</Text>
              <Text style={styles.cardFront}>{current.front}</Text>
              {current.phonetic && <Text style={styles.phonetic}>{current.phonetic}</Text>}

              <View style={styles.quickSpeechRow}>
                <Pressable
                  style={styles.audioChip}
                  onPress={() => SpeechService.speak(current.front)}
                >
                  <Ionicons name="volume-high" size={18} color="#FF6B35" />
                  <Text style={styles.audioChipText}>常速朗读</Text>
                </Pressable>
                <Pressable
                  style={styles.audioChip}
                  onPress={() => SpeechService.speak(current.front, 0.65)}
                >
                  <Ionicons name="speedometer-outline" size={18} color="#475569" />
                  <Text style={styles.audioChipText}>慢速精听</Text>
                </Pressable>
              </View>

              {flipped ? (
                <View style={styles.backBox}>
                  <Text style={styles.cardBack}>{current.back}</Text>
                  {current.example && (
                    <View style={styles.exampleBox}>
                      <Text style={styles.exampleEn}>{current.example}</Text>
                      {current.exampleZh && (
                        <Text style={styles.exampleZh}>{current.exampleZh}</Text>
                      )}
                    </View>
                  )}
                  <AudioBar text={current.front} />
                </View>
              ) : (
                <Text style={styles.tapHint}>点击卡片翻转查看释义与跟读评分 ↻</Text>
              )}
            </Pressable>

            {flipped && (
              <View style={styles.rateRow}>
                <Pressable
                  style={[styles.rateBtn, styles.rateAgain]}
                  onPress={() => handleRate('again')}
                >
                  <Text style={styles.rateTitle}>生疏</Text>
                  <Text style={styles.rateSub}>1 天后重练</Text>
                </Pressable>

                <Pressable
                  style={[styles.rateBtn, styles.rateGood]}
                  onPress={() => handleRate('good')}
                >
                  <Text style={styles.rateTitle}>模糊</Text>
                  <Text style={styles.rateSub}>按曲线延后</Text>
                </Pressable>

                <Pressable
                  style={[styles.rateBtn, styles.rateEasy]}
                  onPress={() => handleRate('easy')}
                >
                  <Text style={styles.rateTitle}>脱口而出</Text>
                  <Text style={styles.rateSub}>长间隔巩固</Text>
                </Pressable>
              </View>
            )}
          </ScrollView>
        )
      ) : (
        <View style={{ flex: 1 }}>
          <View style={styles.searchBar}>
            <Ionicons name="search" size={18} color="#94A3B8" />
            <TextInput
              style={styles.searchInput}
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="搜索英文单词、句型或中文释义..."
            />
            {searchQuery.length > 0 && (
              <Pressable onPress={() => setSearchQuery('')}>
                <Ionicons name="close-circle" size={18} color="#94A3B8" />
              </Pressable>
            )}
          </View>

          <ScrollView contentContainerStyle={styles.listContent}>
            {filteredAllCards.length === 0 ? (
              <Text style={styles.noMatchText}>未找到匹配的单词卡，点击右上角「新增卡片」添加吧。</Text>
            ) : (
              filteredAllCards.map((item) => (
                <View key={item.id} style={styles.listItem}>
                  <View style={{ flex: 1 }}>
                    <View style={styles.listItemTop}>
                      <Text style={styles.listFront}>{item.front}</Text>
                      {item.phonetic && (
                        <Text style={styles.listPhonetic}>{item.phonetic}</Text>
                      )}
                    </View>
                    <Text style={styles.listBack}>{item.back}</Text>
                    <Text style={styles.listMeta}>
                      已复习 {item.repetitions} 次 · 间隔 {item.interval} 天
                    </Text>
                  </View>

                  <View style={styles.listActions}>
                    <Pressable
                      style={styles.iconAction}
                      onPress={() => SpeechService.speak(item.front)}
                    >
                      <Ionicons name="volume-high" size={18} color="#FF6B35" />
                    </Pressable>
                    <Pressable
                      style={styles.iconAction}
                      onPress={() => SpeechService.speak(item.front, 0.65)}
                    >
                      <Ionicons name="speedometer-outline" size={18} color="#475569" />
                    </Pressable>
                    <Pressable
                      style={[styles.iconAction, { backgroundColor: '#FEF2F2' }]}
                      onPress={() => handleDeleteCard(item)}
                    >
                      <Ionicons name="trash-outline" size={18} color="#DC2626" />
                    </Pressable>
                  </View>
                </View>
              ))
            )}
          </ScrollView>
        </View>
      )}

      {/* 新增单词卡弹窗 */}
      <Modal
        visible={addOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setAddOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>✨ 添加自定义单词 / 句型卡</Text>
              <Pressable onPress={() => setAddOpen(false)}>
                <Ionicons name="close-circle" size={26} color="#94A3B8" />
              </Pressable>
            </View>

            <View style={styles.lookupRow}>
              <TextInput
                style={[styles.modalInput, { flex: 1 }]}
                value={newFront}
                onChangeText={setNewFront}
                placeholder="英文单词或短语（如 bottleneck）"
                autoCapitalize="none"
              />
              <Pressable style={styles.lookupBtn} onPress={handleAutoLookup}>
                <Text style={styles.lookupBtnText}>词典自动填充</Text>
              </Pressable>
            </View>

            <TextInput
              style={styles.modalInput}
              value={newPhonetic}
              onChangeText={setNewPhonetic}
              placeholder="音标（可选，如 /ˈbɑːtlnek/）"
            />
            <TextInput
              style={styles.modalInput}
              value={newBack}
              onChangeText={setNewBack}
              placeholder="中文释义（必填，如 瓶颈；阻碍点）"
            />
            <TextInput
              style={[styles.modalInput, { minHeight: 64 }]}
              multiline
              value={newExample}
              onChangeText={setNewExample}
              placeholder="双语例句（可选）"
            />

            <Pressable
              style={[
                styles.saveCardBtn,
                (!newFront.trim() || !newBack.trim()) && { opacity: 0.45 },
              ]}
              disabled={!newFront.trim() || !newBack.trim()}
              onPress={handleSaveNewCard}
            >
              <Text style={styles.saveCardBtnText}>保存到生词本</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    gap: 8,
  },
  tabGroup: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 12,
    padding: 3,
  },
  tabBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 9,
  },
  tabBtnActive: {
    backgroundColor: '#FFFFFF',
  },
  tabText: { fontSize: 13, fontWeight: '600', color: '#64748B' },
  tabTextActive: { color: '#0F172A', fontWeight: '800' },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FF6B35',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    gap: 4,
  },
  addBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  banner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#DCFCE7',
    marginHorizontal: 16,
    marginTop: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
  },
  bannerText: { fontSize: 13, fontWeight: '700', color: '#166534' },
  emptyWrap: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 28 },
  emptyEmoji: { fontSize: 52, marginBottom: 12 },
  emptyTitle: { fontSize: 20, fontWeight: '800', color: '#0F172A' },
  emptySub: { fontSize: 14, color: '#64748B', textAlign: 'center', marginTop: 8, lineHeight: 20 },
  practiceAheadBtn: {
    marginTop: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#1E293B',
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 14,
  },
  practiceAheadText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  reviewScroll: { padding: 18, paddingBottom: 32 },
  queueHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  counter: { fontSize: 13, fontWeight: '700', color: '#64748B' },
  deleteLink: { fontSize: 13, fontWeight: '700', color: '#DC2626' },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 22,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    minHeight: 260,
  },
  cardLabel: { fontSize: 12, fontWeight: '800', color: '#FF6B35', marginBottom: 10 },
  cardFront: { fontSize: 23, fontWeight: '800', color: '#0F172A', lineHeight: 31 },
  phonetic: { fontSize: 14, color: '#64748B', marginTop: 6 },
  quickSpeechRow: { flexDirection: 'row', gap: 10, marginTop: 14 },
  audioChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF5F0',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    gap: 6,
  },
  audioChipText: { color: '#2D3748', fontWeight: '700', fontSize: 13 },
  tapHint: { marginTop: 32, fontSize: 13, color: '#94A3B8', textAlign: 'center' },
  backBox: { marginTop: 18, paddingTop: 16, borderTopWidth: 1, borderTopColor: '#F1F5F9' },
  cardBack: { fontSize: 18, fontWeight: '700', color: '#1E293B' },
  exampleBox: {
    marginTop: 10,
    backgroundColor: '#F8FAFC',
    padding: 12,
    borderRadius: 12,
  },
  exampleEn: { fontSize: 13, fontWeight: '600', color: '#334155', lineHeight: 19 },
  exampleZh: { fontSize: 12, color: '#64748B', marginTop: 4 },
  rateRow: { flexDirection: 'row', gap: 10, marginTop: 18 },
  rateBtn: { flex: 1, paddingVertical: 14, borderRadius: 16, alignItems: 'center' },
  rateAgain: { backgroundColor: '#FEE2E2' },
  rateGood: { backgroundColor: '#FEF3C7' },
  rateEasy: { backgroundColor: '#DCFCE7' },
  rateTitle: { fontSize: 15, fontWeight: '800', color: '#0F172A' },
  rateSub: { fontSize: 11, color: '#475569', marginTop: 3 },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    margin: 14,
    marginBottom: 6,
    paddingHorizontal: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 8,
  },
  searchInput: { flex: 1, paddingVertical: 10, fontSize: 14 },
  listContent: { padding: 14, paddingBottom: 32, gap: 10 },
  noMatchText: { textAlign: 'center', color: '#94A3B8', marginTop: 32, fontSize: 14 },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 10,
  },
  listItemTop: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 },
  listFront: { fontSize: 16, fontWeight: '800', color: '#0F172A' },
  listPhonetic: { fontSize: 12, color: '#64748B' },
  listBack: { fontSize: 14, color: '#334155', marginTop: 4 },
  listMeta: { fontSize: 11, color: '#94A3B8', marginTop: 4 },
  listActions: { flexDirection: 'row', gap: 6 },
  iconAction: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#FFF5F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    gap: 10,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  modalTitle: { fontSize: 17, fontWeight: '800', color: '#0F172A' },
  lookupRow: { flexDirection: 'row', gap: 8 },
  lookupBtn: {
    backgroundColor: '#FFF5F0',
    borderWidth: 1,
    borderColor: '#FF6B35',
    borderRadius: 12,
    paddingHorizontal: 12,
    justifyContent: 'center',
  },
  lookupBtnText: { fontSize: 12, fontWeight: '700', color: '#FF6B35' },
  modalInput: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  saveCardBtn: {
    marginTop: 6,
    backgroundColor: '#FF6B35',
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
  },
  saveCardBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
});
