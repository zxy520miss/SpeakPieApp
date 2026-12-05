import React, { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { SquadService } from '../../src/services/squad';
import { SquadInfo } from '../../src/types';

export default function SquadScreen() {
  const [squad, setSquad] = useState<SquadInfo | null>(null);
  const [inviteCode, setInviteCode] = useState('');

  const load = useCallback(async () => {
    const data = await SquadService.getSquad();
    setSquad(data);
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const handleJoin = async () => {
    if (!inviteCode.trim()) return;
    const updated = await SquadService.joinOrCreateSquad(inviteCode);
    setSquad(updated);
    setInviteCode('');
  };

  if (!squad) return null;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.banner}>
        <Text style={styles.squadName}>{squad.name}</Text>
        <Text style={styles.squadCode}>小队邀请码：{squad.code}</Text>
      </View>

      <View style={styles.joinRow}>
        <TextInput
          style={styles.codeInput}
          placeholder="输入好友小队码切换/加入"
          value={inviteCode}
          onChangeText={setInviteCode}
          autoCapitalize="characters"
        />
        <Pressable style={styles.joinBtn} onPress={handleJoin}>
          <Text style={styles.joinBtnText}>加入</Text>
        </Pressable>
      </View>

      <Text style={styles.rankTitle}>本周 XP 排行榜</Text>
      {squad.members.map((member, index) => (
        <View
          key={member.id}
          style={[styles.memberCard, member.isMe && styles.memberCardMe]}
        >
          <Text style={styles.rankNum}>#{index + 1}</Text>
          <Text style={styles.avatar}>{member.avatar}</Text>
          <View style={styles.memberInfo}>
            <Text style={styles.memberName}>{member.name}</Text>
            <Text style={styles.memberMeta}>
              今日 {member.todayMinutes} 分钟 · 连续 {member.streak} 天
            </Text>
          </View>
          <Text style={styles.xpText}>{member.weeklyXp} XP</Text>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  content: { padding: 16, paddingBottom: 32 },
  banner: {
    backgroundColor: '#FF6B35',
    borderRadius: 20,
    padding: 20,
    marginBottom: 14,
  },
  squadName: { fontSize: 20, fontWeight: '800', color: '#FFFFFF' },
  squadCode: { fontSize: 13, color: '#FFF5F0', marginTop: 6, fontWeight: '600' },
  joinRow: { flexDirection: 'row', gap: 10, marginBottom: 18 },
  codeInput: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
  },
  joinBtn: {
    backgroundColor: '#1E293B',
    paddingHorizontal: 20,
    borderRadius: 12,
    justifyContent: 'center',
  },
  joinBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
  rankTitle: { fontSize: 15, fontWeight: '800', color: '#0F172A', marginBottom: 10 },
  memberCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  memberCardMe: {
    borderColor: '#FF6B35',
    backgroundColor: '#FFF5F0',
  },
  rankNum: { width: 28, fontSize: 15, fontWeight: '800', color: '#64748B' },
  avatar: { fontSize: 26, marginRight: 10 },
  memberInfo: { flex: 1 },
  memberName: { fontSize: 15, fontWeight: '700', color: '#0F172A' },
  memberMeta: { fontSize: 12, color: '#64748B', marginTop: 2 },
  xpText: { fontSize: 15, fontWeight: '800', color: '#FF6B35' },
});
