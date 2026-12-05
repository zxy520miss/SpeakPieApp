import React, { useCallback, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ALL_LESSONS } from '../../src/data/lessons';
import { StorageService } from '../../src/services/storage';
import { UserProgress } from '../../src/types';

export default function HomeScreen() {
  const router = useRouter();
  const [progress, setProgress] = useState<UserProgress | null>(null);
  const [category, setCategory] = useState<'all' | 'daily' | 'workplace'>('all');
  const [levelFilter, setLevelFilter] = useState<'ALL' | 'A2' | 'B1' | 'B2' | 'C1'>('ALL');
  const [searchText, setSearchText] = useState('');

  useFocusEffect(
    useCallback(() => {
      StorageService.getProgress()
        .then(setProgress)
        .catch(() => {
          setProgress({
            streakDays: 1,
            todayMinutes: 0,
            totalMinutes: 0,
            xp: 0,
            completedLessons: [],
            lessonScores: {},
            lastActiveDate: new Date().toISOString().slice(0, 10),
          });
        });
    }, [])
  );

  const filteredLessons = ALL_LESSONS.filter((lesson) => {
    if (category !== 'all' && lesson.category !== category) return false;
    if (levelFilter !== 'ALL' && lesson.level !== levelFilter) return false;
    if (searchText.trim()) {
      const q = searchText.trim().toLowerCase();
      return (
        lesson.title.toLowerCase().includes(q) ||
        lesson.subtitle.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const todayMinutes = progress?.todayMinutes ?? 0;
  const streakDays = progress?.streakDays ?? 1;
  const xp = progress?.xp ?? 0;
  const completedLessons = Array.isArray(progress?.completedLessons)
    ? progress!.completedLessons
    : [];
  const lessonScores = progress?.lessonScores || {};

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* 学习概览卡片 */}
      <View style={styles.heroCard}>
        <View style={styles.heroHeader}>
          <View>
            <Text style={styles.heroGreeting}>Keep Speaking Daily</Text>
            <Text style={styles.heroTitle}>今日已开口 {todayMinutes} 分钟</Text>
          </View>
          <View style={styles.streakBadge}>
            <Ionicons name="flame" size={18} color="#FF6B35" />
            <Text style={styles.streakText}>{streakDays} 天连胜</Text>
          </View>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={styles.statVal}>{xp}</Text>
            <Text style={styles.statLabel}>总经验 XP</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statVal}>{completedLessons.length}</Text>
            <Text style={styles.statLabel}>已完成课程</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statVal}>{ALL_LESSONS.length}</Text>
            <Text style={styles.statLabel}>全部情景课</Text>
          </View>
        </View>
      </View>

      {/* 搜索栏 */}
      <View style={styles.searchBar}>
        <Ionicons name="search" size={18} color="#94A3B8" />
        <TextInput
          style={styles.searchInput}
          value={searchText}
          onChangeText={setSearchText}
          placeholder="搜索场景标题或关键词（如 咖啡、面试、站会）..."
          placeholderTextColor="#94A3B8"
        />
        {searchText.length > 0 && (
          <Pressable onPress={() => setSearchText('')}>
            <Ionicons name="close-circle" size={18} color="#94A3B8" />
          </Pressable>
        )}
      </View>

      {/* 赛道分类切换 */}
      <View style={styles.filterRow}>
        {[
          { key: 'all' as const, label: '全部赛道' },
          { key: 'daily' as const, label: '☕ 日常高频' },
          { key: 'workplace' as const, label: '💼 职场商务' },
        ].map((item) => (
          <Pressable
            key={item.key}
            style={[styles.filterChip, category === item.key && styles.filterChipActive]}
            onPress={() => setCategory(item.key)}
          >
            <Text
              style={[
                styles.filterText,
                category === item.key && styles.filterTextActive,
              ]}
            >
              {item.label}
            </Text>
          </Pressable>
        ))}
      </View>

      {/* 难度过滤 */}
      <View style={styles.levelRow}>
        {(['ALL', 'A2', 'B1', 'B2', 'C1'] as const).map((lvl) => (
          <Pressable
            key={lvl}
            style={[styles.levelChip, levelFilter === lvl && styles.levelChipActive]}
            onPress={() => setLevelFilter(lvl)}
          >
            <Text
              style={[
                styles.levelText,
                levelFilter === lvl && styles.levelTextActive,
              ]}
            >
              {lvl === 'ALL' ? '全部等级' : lvl}
            </Text>
          </Pressable>
        ))}
      </View>

      {/* 课程列表 */}
      {filteredLessons.length === 0 ? (
        <View style={styles.emptyBox}>
          <Text style={styles.emptyText}>没有找到匹配的课程，试试切换筛选条件吧</Text>
        </View>
      ) : (
        filteredLessons.map((lesson) => {
          const isDone = completedLessons.includes(lesson.id);
          const bestScore = lessonScores[lesson.id];

          return (
            <Pressable
              key={lesson.id}
              style={styles.lessonCard}
              onPress={() => router.push(`/lesson/${lesson.id}`)}
            >
              <View style={styles.lessonTop}>
                <View style={styles.badgesLeft}>
                  <View style={styles.levelBadge}>
                    <Text style={styles.levelBadgeText}>{lesson.level}</Text>
                  </View>
                  <Text style={styles.metaText}>
                    {lesson.durationMin} 分钟 · +{lesson.xp} XP
                  </Text>
                </View>

                <View style={styles.badgesRight}>
                  {typeof bestScore === 'number' && (
                    <View style={styles.scoreBadge}>
                      <Text style={styles.scoreBadgeText}>最高 {bestScore} 分</Text>
                    </View>
                  )}
                  {isDone && (
                    <View style={styles.doneBadge}>
                      <Ionicons name="checkmark-circle" size={14} color="#16A34A" />
                      <Text style={styles.doneText}>已完成</Text>
                    </View>
                  )}
                </View>
              </View>

              <Text style={styles.lessonTitle}>{lesson.title}</Text>
              <Text style={styles.lessonSubtitle}>{lesson.subtitle}</Text>

              <View style={styles.lessonFooter}>
                <Text style={styles.lineCount}>{lesson.lines.length} 句情景对练</Text>
                <View style={styles.startPill}>
                  <Text style={styles.startText}>{isDone ? '再次精练' : '开始开口'}</Text>
                  <Ionicons name="chevron-forward" size={15} color="#FF6B35" />
                </View>
              </View>
            </Pressable>
          );
        })
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  content: { padding: 16, paddingBottom: 36 },
  heroCard: {
    backgroundColor: '#1E293B',
    borderRadius: 22,
    padding: 18,
    marginBottom: 14,
  },
  heroHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  heroGreeting: { color: '#94A3B8', fontSize: 12, fontWeight: '700' },
  heroTitle: { color: '#FFFFFF', fontSize: 21, fontWeight: '800', marginTop: 4 },
  streakBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 107, 53, 0.16)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    gap: 4,
  },
  streakText: { color: '#FF6B35', fontSize: 12, fontWeight: '800' },
  statsRow: {
    flexDirection: 'row',
    marginTop: 18,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: '#334155',
  },
  statItem: { flex: 1, alignItems: 'center' },
  statVal: { color: '#FFFFFF', fontSize: 18, fontWeight: '800' },
  statLabel: { color: '#94A3B8', fontSize: 11, marginTop: 2 },
  statDivider: { width: 1, backgroundColor: '#334155' },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 12,
    marginBottom: 12,
    gap: 8,
  },
  searchInput: { flex: 1, paddingVertical: 10, fontSize: 14, color: '#0F172A' },
  filterRow: { flexDirection: 'row', gap: 8, marginBottom: 10 },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  filterChipActive: { backgroundColor: '#FF6B35', borderColor: '#FF6B35' },
  filterText: { fontSize: 13, fontWeight: '700', color: '#475569' },
  filterTextActive: { color: '#FFFFFF' },
  levelRow: { flexDirection: 'row', gap: 6, marginBottom: 14 },
  levelChip: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 9,
    backgroundColor: '#E2E8F0',
  },
  levelChipActive: { backgroundColor: '#1E293B' },
  levelText: { fontSize: 12, fontWeight: '700', color: '#475569' },
  levelTextActive: { color: '#FFFFFF' },
  emptyBox: { padding: 32, alignItems: 'center' },
  emptyText: { color: '#94A3B8', fontSize: 14 },
  lessonCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  lessonTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  badgesLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  levelBadge: {
    backgroundColor: '#FFF5F0',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  levelBadgeText: { fontSize: 11, fontWeight: '800', color: '#FF6B35' },
  metaText: { fontSize: 12, color: '#64748B', fontWeight: '600' },
  badgesRight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  scoreBadge: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  scoreBadgeText: { fontSize: 11, fontWeight: '700', color: '#2563EB' },
  doneBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  doneText: { fontSize: 11, fontWeight: '700', color: '#16A34A' },
  lessonTitle: { fontSize: 17, fontWeight: '800', color: '#0F172A' },
  lessonSubtitle: { fontSize: 13, color: '#64748B', marginTop: 4, lineHeight: 18 },
  lessonFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  lineCount: { fontSize: 12, color: '#94A3B8', fontWeight: '600' },
  startPill: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  startText: { fontSize: 13, fontWeight: '800', color: '#FF6B35' },
});
