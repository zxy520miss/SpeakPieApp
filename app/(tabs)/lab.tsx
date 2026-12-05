import React, { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SentenceAnalysis } from '../../src/services/sentence-analyzer';
import { AiService, ChatTurn, SCENARIOS, SessionDebrief } from '../../src/services/ai';
import { SpeechService } from '../../src/services/speech';
import { StorageService } from '../../src/services/storage';
import { AudioBar } from '../../src/components/AudioBar';

interface ChatBubble {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  zh?: string;
  polishTip?: string;
  nativeUpgrade?: string;
  analysis?: SentenceAnalysis;
}

export default function LabScreen() {
  const scrollRef = useRef<ScrollView>(null);
  const [scenarioId, setScenarioId] = useState<string>(SCENARIOS[0].id);
  const [messages, setMessages] = useState<ChatBubble[]>([
    {
      id: 'welcome-0',
      role: 'assistant',
      text: SCENARIOS[0].starterEn,
      zh: SCENARIOS[0].starterZh,
      polishTip: '直接用英文回复开启连续对话，每轮都会自动拆解意群与地道度。',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [expandedBubbleId, setExpandedBubbleId] = useState<string | null>(null);
  const [debrief, setDebrief] = useState<SessionDebrief | null>(null);

  const handleSelectScenario = (id: string) => {
    const found = SCENARIOS.find((s) => s.id === id) || SCENARIOS[0];
    setScenarioId(found.id);
    setExpandedBubbleId(null);
    setDebrief(null);
    setMessages([
      {
        id: `starter-${Date.now()}`,
        role: 'assistant',
        text: found.starterEn,
        zh: found.starterZh,
        polishTip: '已切换情景外教，请用英文接话继续多轮练习。',
      },
    ]);
  };

  const handleSend = async () => {
    const trimmed = input.trim();
    if (!trimmed || loading) return;

    const userBubbleId = `u-${Date.now()}`;
    const userBubble: ChatBubble = {
      id: userBubbleId,
      role: 'user',
      text: trimmed,
    };

    const nextHistory: ChatTurn[] = [
      ...messages.map((m) => ({ role: m.role, text: m.text })),
      { role: 'user', text: trimmed },
    ];

    setMessages((prev) => [...prev, userBubble]);
    setInput('');
    setLoading(true);
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 80);

    try {
      const reply = await AiService.chat(trimmed, scenarioId, nextHistory);
      const aiBubble: ChatBubble = {
        id: `a-${Date.now() + 1}`,
        role: 'assistant',
        text: reply.replyEn,
        zh: reply.replyZh,
        polishTip: reply.polishTip,
      };

      setMessages((prev) =>
        prev
          .map((m) =>
            m.id === userBubbleId
              ? {
                  ...m,
                  analysis: reply.analysis,
                  nativeUpgrade: reply.nativeUpgrade,
                }
              : m
          )
          .concat(aiBubble)
      );
      setExpandedBubbleId(userBubbleId);
      await StorageService.recordPractice(1, 12);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 120);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenDebrief = () => {
    const report = AiService.generateDebrief(messages);
    setDebrief(report);
  };

  const userTurnCount = messages.filter((m) => m.role === 'user').length;

  return (
    <View style={styles.screen}>
      {/* 顶部情景切换与整段复盘按钮 */}
      <View style={styles.topBar}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.scenarioScroll}
        >
          {SCENARIOS.map((sc) => {
            const active = sc.id === scenarioId;
            return (
              <Pressable
                key={sc.id}
                style={[styles.scenarioChip, active && styles.scenarioChipActive]}
                onPress={() => handleSelectScenario(sc.id)}
              >
                <Text style={[styles.scenarioText, active && styles.scenarioTextActive]}>
                  {sc.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <Pressable
          style={[styles.debriefBtn, userTurnCount === 0 && styles.debriefBtnDisabled]}
          disabled={userTurnCount === 0}
          onPress={handleOpenDebrief}
        >
          <Ionicons name="analytics-outline" size={16} color="#FFFFFF" />
          <Text style={styles.debriefBtnText}>整段复盘</Text>
        </Pressable>
      </View>

      {/* 多轮气泡聊天记录 */}
      <ScrollView
        ref={scrollRef}
        style={styles.chatArea}
        contentContainerStyle={styles.chatContent}
      >
        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          const isExpanded = expandedBubbleId === msg.id;

          return (
            <View
              key={msg.id}
              style={[styles.bubbleRow, isUser ? styles.bubbleRowUser : styles.bubbleRowAi]}
            >
              {!isUser && (
                <View style={styles.avatarAi}>
                  <Text style={styles.avatarText}>AI</Text>
                </View>
              )}

              <View style={[styles.bubbleCard, isUser ? styles.bubbleUser : styles.bubbleAi]}>
                <View style={styles.bubbleHeader}>
                  <Text style={[styles.bubbleText, isUser && styles.bubbleTextUser]}>
                    {msg.text}
                  </Text>
                  <Pressable
                    style={styles.miniAudioBtn}
                    onPress={() => SpeechService.speak(msg.text)}
                  >
                    <Ionicons
                      name="volume-high"
                      size={18}
                      color={isUser ? '#FFE4D6' : '#FF6B35'}
                    />
                  </Pressable>
                </View>

                {msg.zh && <Text style={styles.bubbleZh}>{msg.zh}</Text>}

                {msg.polishTip && (
                  <View style={styles.tipPill}>
                    <Text style={styles.tipPillText}>💡 {msg.polishTip}</Text>
                  </View>
                )}

                {/* 用户气泡内嵌意群与地道升级折叠卡片 */}
                {isUser && msg.analysis && (
                  <View style={styles.userAnalysisWrapper}>
                    <Pressable
                      style={styles.analysisToggle}
                      onPress={() => setExpandedBubbleId(isExpanded ? null : msg.id)}
                    >
                      <Text style={styles.analysisToggleText}>
                        {msg.nativeUpgrade ? '✨ 含地道表达升级 · ' : ''}
                        {isExpanded ? '收起意群拆解 ▲' : '查看意群与跟读 ▼'}
                      </Text>
                    </Pressable>

                    {isExpanded && (
                      <View style={styles.analysisDrawer}>
                        <View style={styles.chunksWrap}>
                          {msg.analysis.chunks.map((c, idx) => (
                            <View key={idx} style={styles.chunkTag}>
                              <Text style={styles.chunkTagText}>{c}</Text>
                            </View>
                          ))}
                        </View>
                        {msg.analysis.linkingTips.map((t, idx) => (
                          <Text key={idx} style={styles.drawerTip}>
                            • {t}
                          </Text>
                        ))}
                        {msg.nativeUpgrade && (
                          <View style={styles.upgradeBox}>
                            <Text style={styles.upgradeTitle}>母语地道替换：</Text>
                            <Text style={styles.upgradeSentence}>{msg.nativeUpgrade}</Text>
                            <Text style={styles.upgradeReason}>{msg.analysis.upgradeNote}</Text>
                            <AudioBar text={msg.nativeUpgrade} />
                          </View>
                        )}
                      </View>
                    )}
                  </View>
                )}
              </View>
            </View>
          );
        })}

        {loading && (
          <View style={styles.loadingRow}>
            <ActivityIndicator size="small" color="#FF6B35" />
            <Text style={styles.loadingText}>AI 外教正在思考追问并诊断句型...</Text>
          </View>
        )}
      </ScrollView>

      {/* 底部输入栏 */}
      <View style={styles.inputBar}>
        <TextInput
          style={styles.textInput}
          value={input}
          onChangeText={setInput}
          placeholder="用英文回复外教，开启连续对话..."
          placeholderTextColor="#94A3B8"
          multiline
          onSubmitEditing={handleSend}
        />
        <Pressable
          style={[styles.sendBtn, (!input.trim() || loading) && styles.sendBtnDisabled]}
          onPress={handleSend}
          disabled={!input.trim() || loading}
        >
          <Ionicons name="send" size={18} color="#FFFFFF" />
        </Pressable>
      </View>

      {/* 整段复盘报告弹窗 */}
      <Modal
        visible={!!debrief}
        transparent
        animationType="slide"
        onRequestClose={() => setDebrief(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>📊 本轮口语对话整段复盘</Text>
              <Pressable onPress={() => setDebrief(null)}>
                <Ionicons name="close-circle" size={26} color="#94A3B8" />
              </Pressable>
            </View>

            {debrief && (
              <ScrollView style={styles.modalBody}>
                <View style={styles.scoreRow}>
                  <View style={styles.metricBox}>
                    <Text style={styles.metricVal}>{debrief.fluencyScore}</Text>
                    <Text style={styles.metricLabel}>流利度评分</Text>
                  </View>
                  <View style={styles.metricBox}>
                    <Text style={styles.metricVal}>{debrief.turnCount} 轮</Text>
                    <Text style={styles.metricLabel}>有效开口</Text>
                  </View>
                  <View style={styles.metricBox}>
                    <Text style={styles.metricVal}>{debrief.userWordCount} 词</Text>
                    <Text style={styles.metricLabel}>累计输出</Text>
                  </View>
                </View>

                <Text style={styles.subHeading}>表现亮点</Text>
                {debrief.highlights.map((item, idx) => (
                  <Text key={idx} style={styles.bulletLine}>
                    ✅ {item}
                  </Text>
                ))}

                <Text style={styles.subHeading}>表达地道度升级清单</Text>
                {debrief.upgrades.length === 0 ? (
                  <Text style={styles.bulletLine}>
                    🎉 本轮所有句子表达均已十分自然，未发现中式直译表达！
                  </Text>
                ) : (
                  debrief.upgrades.map((u, idx) => (
                    <View key={idx} style={styles.debriefUpgradeCard}>
                      <Text style={styles.oldSentence}>原句：{u.original}</Text>
                      <Text style={styles.newSentence}>升级：{u.upgraded}</Text>
                      <Text style={styles.reasonText}>{u.reason}</Text>
                      <Pressable
                        style={styles.playUpgradeBtn}
                        onPress={() => SpeechService.speak(u.upgraded)}
                      >
                        <Ionicons name="volume-high" size={16} color="#FF6B35" />
                        <Text style={styles.playUpgradeText}>朗读升级句型</Text>
                      </Pressable>
                    </View>
                  ))
                )}

                <View style={styles.adviceBox}>
                  <Text style={styles.adviceText}>🚀 {debrief.nextStepAdvice}</Text>
                </View>
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F8FAFC' },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    gap: 8,
  },
  scenarioScroll: { gap: 6, paddingRight: 8 },
  scenarioChip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
  },
  scenarioChipActive: { backgroundColor: '#FFF5F0', borderWidth: 1, borderColor: '#FF6B35' },
  scenarioText: { fontSize: 12, fontWeight: '600', color: '#64748B' },
  scenarioTextActive: { color: '#FF6B35', fontWeight: '800' },
  debriefBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E293B',
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 14,
    gap: 4,
  },
  debriefBtnDisabled: { opacity: 0.45 },
  debriefBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  chatArea: { flex: 1 },
  chatContent: { padding: 14, paddingBottom: 24, gap: 14 },
  bubbleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  bubbleRowAi: { justifyContent: 'flex-start' },
  bubbleRowUser: { justifyContent: 'flex-end' },
  avatarAi: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FF6B35',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  avatarText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
  bubbleCard: {
    maxWidth: '84%',
    borderRadius: 18,
    padding: 13,
  },
  bubbleAi: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderTopLeftRadius: 4,
  },
  bubbleUser: {
    backgroundColor: '#FF6B35',
    borderTopRightRadius: 4,
  },
  bubbleHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  bubbleText: { flex: 1, fontSize: 15, fontWeight: '600', color: '#0F172A', lineHeight: 21 },
  bubbleTextUser: { color: '#FFFFFF' },
  miniAudioBtn: { padding: 2 },
  bubbleZh: { fontSize: 13, color: '#64748B', marginTop: 6, lineHeight: 18 },
  tipPill: {
    marginTop: 8,
    backgroundColor: '#F0F9FF',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  tipPillText: { fontSize: 12, color: '#0369A1', lineHeight: 17 },
  userAnalysisWrapper: { marginTop: 8 },
  analysisToggle: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  analysisToggleText: { color: '#FFFFFF', fontSize: 11, fontWeight: '700' },
  analysisDrawer: {
    marginTop: 8,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 10,
  },
  chunksWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 5, marginBottom: 6 },
  chunkTag: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  chunkTagText: { fontSize: 12, fontWeight: '700', color: '#334155' },
  drawerTip: { fontSize: 12, color: '#475569', lineHeight: 17, marginBottom: 2 },
  upgradeBox: {
    marginTop: 8,
    backgroundColor: '#FFF5F0',
    padding: 10,
    borderRadius: 10,
  },
  upgradeTitle: { fontSize: 11, fontWeight: '800', color: '#FF6B35' },
  upgradeSentence: { fontSize: 14, fontWeight: '700', color: '#1E293B', marginTop: 2 },
  upgradeReason: { fontSize: 11, color: '#64748B', marginTop: 3 },
  loadingRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 40 },
  loadingText: { fontSize: 12, color: '#64748B' },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    gap: 8,
  },
  textInput: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 9,
    fontSize: 14,
    color: '#0F172A',
    maxHeight: 96,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FF6B35',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: { opacity: 0.45 },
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
    maxHeight: '82%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  modalTitle: { fontSize: 18, fontWeight: '800', color: '#0F172A' },
  modalBody: { paddingBottom: 20 },
  scoreRow: {
    flexDirection: 'row',
    backgroundColor: '#1E293B',
    borderRadius: 16,
    padding: 14,
    marginBottom: 16,
  },
  metricBox: { flex: 1, alignItems: 'center' },
  metricVal: { fontSize: 20, fontWeight: '800', color: '#FF6B35' },
  metricLabel: { fontSize: 12, color: '#CBD5E1', marginTop: 2 },
  subHeading: { fontSize: 14, fontWeight: '800', color: '#0F172A', marginBottom: 8, marginTop: 6 },
  bulletLine: { fontSize: 13, color: '#334155', lineHeight: 20, marginBottom: 6 },
  debriefUpgradeCard: {
    backgroundColor: '#FFF5F0',
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
  },
  oldSentence: { fontSize: 12, color: '#64748B', textDecorationLine: 'line-through' },
  newSentence: { fontSize: 14, fontWeight: '700', color: '#1E293B', marginTop: 4 },
  reasonText: { fontSize: 12, color: '#475569', marginTop: 4 },
  playUpgradeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 8,
  },
  playUpgradeText: { fontSize: 12, fontWeight: '700', color: '#FF6B35' },
  adviceBox: {
    marginTop: 10,
    backgroundColor: '#F0F9FF',
    padding: 12,
    borderRadius: 12,
  },
  adviceText: { fontSize: 13, fontWeight: '600', color: '#0369A1', lineHeight: 19 },
});
