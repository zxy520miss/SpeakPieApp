import React, { useCallback, useState } from 'react';
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { StorageService } from '../../src/services/storage';
import { SpeechService } from '../../src/services/speech';
import { UserSettings } from '../../src/types';

export default function SettingsScreen() {
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const [isResetting, setIsResetting] = useState(false);

  useFocusEffect(
    useCallback(() => {
      StorageService.getSettings().then(setSettings);
    }, [])
  );

  const update = async (patch: Partial<UserSettings>) => {
    if (!settings) return;
    const next = { ...settings, ...patch };
    setSettings(next);
    SpeechService.updateSettingsCache(next);
    await StorageService.saveSettings(next);
  };

  const executeReset = async () => {
    if (isResetting) return;
    setIsResetting(true);
    try {
      await StorageService.resetAll();
      const freshSettings = await StorageService.getSettings();
      await StorageService.getProgress();
      await StorageService.getReviewCards();
      await StorageService.getSquad();
      setSettings(freshSettings);
      SpeechService.updateSettingsCache(freshSettings);
      setStatusBanner('已成功重置所有本地学习进度、XP、复习卡片与小队成员！');
    } finally {
      setIsResetting(false);
    }
  };

  const handleReset = () => {
    setStatusBanner(null);
    const title = '重置学习数据';
    const message = '确定要清空所有打卡进度、XP、自定义复习卡片与测试小队成员，恢复初始状态吗？';

    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      const confirmed = window.confirm(`${title}\n\n${message}`);
      if (confirmed) {
        executeReset();
      }
      return;
    }

    Alert.alert(title, message, [
      { text: '取消', style: 'cancel' },
      {
        text: '确定重置',
        style: 'destructive',
        onPress: executeReset,
      },
    ]);
  };

  if (!settings) return null;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {statusBanner && (
        <View style={styles.bannerSuccess}>
          <Ionicons name="checkmark-circle" size={18} color="#15803D" />
          <Text style={styles.bannerSuccessText}>{statusBanner}</Text>
        </View>
      )}

      <View style={styles.card}>
        <Text style={styles.label}>每日口语练习目标（分钟）</Text>
        <View style={styles.chipRow}>
          {[10, 15, 20, 30].map((min) => (
            <Pressable
              key={min}
              style={[styles.chip, settings.dailyGoalMinutes === min && styles.chipActive]}
              onPress={() => update({ dailyGoalMinutes: min })}
            >
              <Text
                style={[
                  styles.chipText,
                  settings.dailyGoalMinutes === min && styles.chipTextActive,
                ]}
              >
                {min} 分钟
              </Text>
            </Pressable>
          ))}
        </View>

        <Text style={[styles.label, { marginTop: 18 }]}>TTS 朗读口音偏好</Text>
        <View style={styles.chipRow}>
          {[
            { code: 'en-US' as const, name: '🇺🇸 美式英语' },
            { code: 'en-GB' as const, name: '🇬🇧 英式英语' },
          ].map((item) => (
            <Pressable
              key={item.code}
              style={[styles.chip, settings.accent === item.code && styles.chipActive]}
              onPress={() => update({ accent: item.code })}
            >
              <Text
                style={[
                  styles.chipText,
                  settings.accent === item.code && styles.chipTextActive,
                ]}
              >
                {item.name}
              </Text>
            </Pressable>
          ))}
        </View>

        <Text style={[styles.label, { marginTop: 18 }]}>默认常速朗读语速</Text>
        <View style={styles.chipRow}>
          {[
            { rate: 0.8, label: '0.8x 偏慢' },
            { rate: 0.92, label: '0.92x 标准' },
            { rate: 1.05, label: '1.05x 自然' },
            { rate: 1.2, label: '1.2x 进阶' },
          ].map((item) => (
            <Pressable
              key={item.rate}
              style={[
                styles.chip,
                Math.abs((settings.speechRate || 0.92) - item.rate) < 0.02 && styles.chipActive,
              ]}
              onPress={() => update({ speechRate: item.rate })}
            >
              <Text
                style={[
                  styles.chipText,
                  Math.abs((settings.speechRate || 0.92) - item.rate) < 0.02 &&
                    styles.chipTextActive,
                ]}
              >
                {item.label}
              </Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.switchRow}>
          <Text style={styles.label}>跟读高分后自动跳转下一句</Text>
          <Switch
            value={settings.autoPlayNext}
            onValueChange={(v) => update({ autoPlayNext: v })}
            trackColor={{ true: '#FF6B35' }}
          />
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.label}>云端 AI 接口地址（可选）</Text>
        <Text style={styles.helper}>
          留空则使用内置本地口语教练；填写 CloudBase HTTP 触发器 URL 可对接云端大模型。
        </Text>
        <TextInput
          style={styles.input}
          value={settings.apiEndpoint}
          onChangeText={(text) => update({ apiEndpoint: text })}
          placeholder="https://your-cloud-api.example.com"
          autoCapitalize="none"
        />
      </View>

      <Pressable
        style={[styles.resetBtn, isResetting && styles.resetBtnDisabled]}
        onPress={handleReset}
        disabled={isResetting}
      >
        <Text style={styles.resetBtnText}>
          {isResetting ? '正在重置数据...' : '重置本地学习记录'}
        </Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  content: { padding: 16, paddingBottom: 32 },
  bannerSuccess: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#DCFCE7',
    borderColor: '#86EFAC',
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    marginBottom: 14,
  },
  bannerSuccessText: {
    flex: 1,
    color: '#166534',
    fontSize: 13,
    fontWeight: '700',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  label: { fontSize: 15, fontWeight: '700', color: '#0F172A' },
  helper: { fontSize: 12, color: '#64748B', marginTop: 4, marginBottom: 10 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  chip: {
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
  },
  chipActive: { backgroundColor: '#FF6B35' },
  chipText: { fontSize: 13, fontWeight: '600', color: '#475569' },
  chipTextActive: { color: '#FFFFFF', fontWeight: '700' },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 20,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  input: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    padding: 12,
    fontSize: 14,
  },
  resetBtn: {
    marginTop: 8,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: '#FEE2E2',
    alignItems: 'center',
  },
  resetBtnDisabled: {
    opacity: 0.6,
  },
  resetBtnText: { color: '#DC2626', fontWeight: '700', fontSize: 14 },
});
