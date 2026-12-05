import React, { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SentenceAnalysis, SentenceAnalyzer } from '../../src/services/sentence-analyzer';
import { AiChatReply, AiService } from '../../src/services/ai';
import { SpeechService } from '../../src/services/speech';
import { StorageService } from '../../src/services/storage';
import { AudioBar } from '../../src/components/AudioBar';

const SAMPLE_PROMPTS = [
  'I am very busy today so I want to meet next week.',
  'Could we circle back on the mobile release after lunch?',
  'I think we need to align on the Q3 roadmap first.',
];

export default function LabScreen() {
  const [input, setInput] = useState(SAMPLE_PROMPTS[0]);
  const [analysis, setAnalysis] = useState<SentenceAnalysis | null>(null);
  const [aiReply, setAiReply] = useState<AiChatReply | null>(null);
  const [loading, setLoading] = useState(false);
  const [speaking, setSpeaking] = useState(false);

  const handleSpeakInput = async () => {
    if (!input.trim() || speaking) return;
    setSpeaking(true);
    try {
      await SpeechService.speak(input);
    } finally {
      setSpeaking(false);
    }
  };

  const handleAnalyzeAndChat = async () => {
    if (!input.trim()) return;
    setLoading(true);
    try {
      const res = SentenceAnalyzer.analyze(input);
      setAnalysis(res);
      const chatRes = await AiService.chat(input);
      setAiReply(chatRes);
      await StorageService.recordPractice(2, 15);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.card}>
        <View style={styles.headerRow}>
          <Text style={styles.sectionTitle}>输入你想表达的英语句子</Text>
          {input.length > 0 && (
            <Pressable onPress={() => setInput('')}>
              <Text style={styles.clearText}>清空</Text>
            </Pressable>
          )}
        </View>

        <TextInput
          style={styles.input}
          multiline
          value={input}
          onChangeText={setInput}
          placeholder="例如：Could we circle back on this tomorrow?"
        />

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.samplesRow}
        >
          {SAMPLE_PROMPTS.map((sample, idx) => (
            <Pressable
              key={idx}
              style={styles.sampleChip}
              onPress={() => setInput(sample)}
            >
              <Text style={styles.sampleChipText} numberOfLines={1}>
                示例 {idx + 1}：{sample}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        <View style={styles.btnRow}>
          <Pressable style={styles.speakBtn} onPress={handleSpeakInput}>
            {speaking ? (
              <ActivityIndicator size="small" color="#FF6B35" />
            ) : (
              <Ionicons name="volume-high" size={18} color="#FF6B35" />
            )}
            <Text style={styles.speakBtnText}>{speaking ? '朗读中...' : '朗读句型'}</Text>
          </Pressable>

          <Pressable style={styles.primaryBtn} onPress={handleAnalyzeAndChat} disabled={loading}>
            <Ionicons name="sparkles" size={18} color="#FFFFFF" />
            <Text style={styles.primaryBtnText}>
              {loading ? '分析中...' : '意群拆解 & AI 陪练'}
            </Text>
          </Pressable>
        </View>
      </View>

      {analysis && (
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>1. 意群切分与连读节奏</Text>
          <View style={styles.chunksWrap}>
            {analysis.chunks.map((chunk, idx) => (
              <View key={idx} style={styles.chunkBadge}>
                <Text style={styles.chunkText}>{chunk}</Text>
              </View>
            ))}
          </View>

          {analysis.linkingTips.map((tip, idx) => (
            <Text key={idx} style={styles.tipText}>
              • {tip}
            </Text>
          ))}

          <View style={styles.upgradeBox}>
            <Text style={styles.upgradeLabel}>✨ 母语地道升级建议</Text>
            <Text style={styles.upgradeEn}>{analysis.nativeUpgrade}</Text>
            <Text style={styles.upgradeNote}>{analysis.upgradeNote}</Text>
            <AudioBar text={analysis.nativeUpgrade} />
          </View>
        </View>
      )}

      {aiReply && (
        <View style={styles.card}>
          <View style={styles.aiHeader}>
            <Text style={styles.sectionTitle}>2. AI 口语外教追问</Text>
            <Pressable onPress={() => SpeechService.speak(aiReply.replyEn)}>
              <Ionicons name="volume-medium" size={22} color="#FF6B35" />
            </Pressable>
          </View>
          <Text style={styles.aiEn}>{aiReply.replyEn}</Text>
          <Text style={styles.aiZh}>{aiReply.replyZh}</Text>
          {aiReply.polishTip && (
            <Text style={styles.polishTip}>💡 {aiReply.polishTip}</Text>
          )}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  content: { padding: 16, paddingBottom: 32 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: '#0F172A' },
  clearText: { fontSize: 13, fontWeight: '600', color: '#94A3B8' },
  input: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    padding: 12,
    fontSize: 15,
    color: '#1E293B',
    minHeight: 84,
    textAlignVertical: 'top',
  },
  samplesRow: {
    gap: 8,
    paddingTop: 10,
  },
  sampleChip: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    maxWidth: 230,
  },
  sampleChipText: {
    fontSize: 12,
    color: '#475569',
  },
  btnRow: { flexDirection: 'row', gap: 10, marginTop: 12 },
  speakBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF5F0',
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 12,
    gap: 5,
  },
  speakBtnText: { fontSize: 13, fontWeight: '700', color: '#FF6B35' },
  primaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FF6B35',
    paddingVertical: 11,
    borderRadius: 12,
    gap: 6,
  },
  primaryBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  chunksWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10 },
  chunkBadge: {
    backgroundColor: '#EDF2F7',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  chunkText: { fontSize: 14, fontWeight: '700', color: '#2D3748' },
  tipText: { fontSize: 13, color: '#475569', lineHeight: 20, marginBottom: 4 },
  upgradeBox: {
    marginTop: 10,
    backgroundColor: '#FFF5F0',
    borderRadius: 12,
    padding: 12,
  },
  upgradeLabel: { fontSize: 12, fontWeight: '800', color: '#FF6B35', marginBottom: 4 },
  upgradeEn: { fontSize: 15, fontWeight: '700', color: '#1E293B' },
  upgradeNote: { fontSize: 12, color: '#64748B', marginTop: 4 },
  aiHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  aiEn: { fontSize: 15, fontWeight: '700', color: '#0F172A', lineHeight: 22 },
  aiZh: { fontSize: 13, color: '#64748B', marginTop: 6 },
  polishTip: {
    marginTop: 10,
    fontSize: 12,
    color: '#0369A1',
    backgroundColor: '#F0F9FF',
    padding: 10,
    borderRadius: 10,
  },
});
