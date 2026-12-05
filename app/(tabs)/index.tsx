import React, { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { getLessonsByCategory } from '../../src/data/lessons';
import { StorageService } from '../../src/services/storage';
import { TrackCategory, UserProgress, UserSettings } from '../../src/types';

export default function HomeScreen() {
  const router = useRouter();
  const [category, setCategory] = useState<TrackCategory>('daily');
  const [progress, setProgress] = useState<UserProgress | null>(null);
  const [settings, setSettings] = useState<UserSettings | null>(null);

  useFocusEffect(
    useCallback(() => {
      Promise.all([StorageService.getProgress(), StorageService.getSettings()]).then(
        ([prog, sett]) => {
          setProgress(prog);
          setSettings(sett);
        }
      );
    }, [])
  );

  const lessons = getLessonsByCategory(category);
  const goalMinutes = settings?.dailyGoalMinutes || 15;
  const todayMinutes = progress?.todayMinutes || 0;
  const pct = Math.min(100, Math.round((todayMinutes / goalMinutes) * 100));

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* 顶部学习看板 */}
      <View style={styles.heroCard}>
        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>🔥 {progress?.streak ?? 0} 天</Text>
            <Text style={styles.statLabel}>连续打卡</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.statItem}>
            <Text style={styles.statValue}>⚡ {progress?.xp ?? 0}</Text>
            <Text style={styles.statLabel}>累计 XP</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.statItem}>
            <Text style={styles.statValue}>
              {todayMinutes}/{goalMinutes}m
            </Text>
            <Text style={styles.statLabel}>今日目标</Text>
          </View>
        </View>

        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${pct}%` }]} />
        </View>
        <Text style={styles.progressHint}>
          {pct >= 100 ? '今日口语目标已达成！继续冲刺额外 XP' : `再开口练习 ${Math.max(1, goalMinutes - todayMinutes)} 分钟即可完成今日目标`}
        </Text>
      </View>

      {/* 双赛道切换 */}
      <View style={styles.segment}>
        <Pressable
          style={[styles.segmentBtn, category === 'daily' && styles.segmentBtnActive]}
          onPress={() => setCategory('daily')}
        >
          <Text style={[styles.segmentText, category === 'daily' && styles.segmentTextActive]}>
            ☕ 日常高频口语
          </Text>
        </Pressable>
        <Pressable
          style={[styles.segmentBtn, category === 'workplace' && styles.segmentBtnActive]}
          onPress={() => setCategory('workplace')}
        >
          <Text style={[styles.segmentText, category === 'workplace' && styles.segmentTextActive]}>
            💼 职场商务实战
          </Text>
        </Pressable>
      </View>

      {/* 课程卡片列表 */}
      {lessons.map((lesson) => {
        const isDone = progress?.completedLessonIds.includes(lesson.id);
        return (
          <Pressable
            key={lesson.id}
            style={styles.lessonCard}
            onPress={() => router.push(`/lesson/${lesson.id}`)}
          >
            <View style={styles.lessonTop}>
              <View style={styles.levelTag}>
                <Text style={styles.levelText}>{lesson.level}</Text>
              </View>
              <Text style={styles.metaText}>
                {lesson.durationMin} 分钟 · +{lesson.xp} XP
              </Text>
              {isDone && (
                <View style={styles.doneBadge}>
                  <Ionicons name="checkmark-circle" size={16} color="#38A169" />
                  <Text style={styles.doneText}>已完成</Text>
                </View>
              )}
            </View>

            <Text style={styles.lessonTitle}>{lesson.title}</Text>
            <Text style={styles.lessonSubtitle}>{lesson.subtitle}</Text>

            <View style={styles.lessonFooter}>
              <Text style={styles.lineCount}>{lesson.lines.length} 句核心对话</Text>
              <View style={styles.startPill}>
                <Text style={styles.startText}>{isDone ? '再次精练' : '开始跟读'}</Text>
                <Ionicons name="arrow-forward" size={14} color="#FFFFFF" />
              </View>
            </View>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  content: { padding: 16, paddingBottom: 32 },
  heroCard: {
    backgroundColor: '#1E293B',
    borderRadius: 20,
    padding: 18,
    marginBottom: 16,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statItem: { flex: 1, alignItems: 'center' },
  statValue: { fontSize: 18, fontWeight: '800', color: '#FFFFFF' },
  statLabel: { fontSize: 12, color: '#94A3B8', marginTop: 4 },
  divider: { width: 1, height: 28, backgroundColor: '#334155' },
  progressTrack: {
    height: 8,
    backgroundColor: '#334155',
    borderRadius: 4,
    marginTop: 16,
    overflow: 'hidden',
  },
  progressFill: { height: '100%', backgroundColor: '#FF6B35', borderRadius: 4 },
  progressHint: { fontSize: 12, color: '#CBD5E1', marginTop: 8 },
  segment: {
    flexDirection: 'row',
    backgroundColor: '#E2E8F0',
    borderRadius: 14,
    padding: 4,
    marginBottom: 16,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 11,
    alignItems: 'center',
  },
  segmentBtnActive: { backgroundColor: '#FFFFFF' },
  segmentText: { fontSize: 14, fontWeight: '600', color: '#64748B' },
  segmentTextActive: { color: '#1E293B', fontWeight: '700' },
  lessonCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  lessonTop: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  levelTag: {
    backgroundColor: '#FFF5F0',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  levelText: { fontSize: 12, fontWeight: '800', color: '#FF6B35' },
  metaText: { fontSize: 12, color: '#64748B', flex: 1 },
  doneBadge: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  doneText: { fontSize: 12, fontWeight: '600', color: '#38A169' },
  lessonTitle: { fontSize: 17, fontWeight: '800', color: '#0F172A' },
  lessonSubtitle: { fontSize: 13, color: '#64748B', marginTop: 4 },
  lessonFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  lineCount: { fontSize: 12, color: '#64748B', fontWeight: '500' },
  startPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FF6B35',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    gap: 4,
  },
  startText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
});
