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
import { SquadService } from '../../src/services/squad';
import { SquadInfo, SquadMember } from '../../src/types';

export default function SquadScreen() {
  const [squad, setSquad] = useState<SquadInfo | null>(null);
  const [inviteInput, setInviteInput] = useState('');
  const [partnerInput, setPartnerInput] = useState('');
  const [banner, setBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [myNameInput, setMyNameInput] = useState('');
  const [myAvatarInput, setMyAvatarInput] = useState('🎙️');

  const load = useCallback(() => {
    StorageService.getSquad().then((data) => {
      setSquad(data);
      const me = data.members.find((m) => m.isCurrentUser);
      if (me) {
        setMyNameInput(me.name);
        setMyAvatarInput(me.avatar || '🎙️');
      }
    });
  }, []);

  useFocusEffect(load);

  const showResult = (res: { ok: boolean; squad: SquadInfo; error?: string; message?: string }) => {
    setSquad({ ...res.squad });
    if (res.ok && res.message) {
      setBanner({ type: 'ok', text: res.message });
    } else if (!res.ok && res.error) {
      setBanner({ type: 'err', text: res.error });
    }
  };

  const handleJoinSquad = async () => {
    const res = await SquadService.joinOrCreateSquad(inviteInput);
    showResult(res);
    if (res.ok) setInviteInput('');
  };

  const handleCreateSquad = async () => {
    const res = await SquadService.createFreshSquad();
    showResult(res);
  };

  const handleAddPartner = async () => {
    const res = await SquadService.addMember(partnerInput);
    showResult(res);
    if (res.ok) setPartnerInput('');
  };

  const handleAddDemoPartners = async () => {
    const res = await SquadService.addDemoMembers();
    showResult(res);
  };

  const handleRemoveMember = async (member: SquadMember) => {
    const confirmMsg = `确定要将成员「${member.name}」移出当前小队吗？`;
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      if (!window.confirm(confirmMsg)) return;
      const res = await SquadService.removeMember(member.id);
      showResult(res);
      return;
    }
    Alert.alert('移除成员', confirmMsg, [
      { text: '取消', style: 'cancel' },
      {
        text: '移除',
        style: 'destructive',
        onPress: async () => {
          const res = await SquadService.removeMember(member.id);
          showResult(res);
        },
      },
    ]);
  };

  const handleClearOtherMembers = async () => {
    const confirmMsg = '确定要一键清空所有测试/其他成员，仅保留你自己吗？';
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      if (!window.confirm(confirmMsg)) return;
      const res = await SquadService.clearOtherMembers();
      showResult(res);
      return;
    }
    Alert.alert('清理成员', confirmMsg, [
      { text: '取消', style: 'cancel' },
      {
        text: '确定清空',
        style: 'destructive',
        onPress: async () => {
          const res = await SquadService.clearOtherMembers();
          showResult(res);
        },
      },
    ]);
  };

  const handleLeaveSquad = async () => {
    const confirmMsg = '确定退出当前小队并返回个人默认小队吗？';
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      if (!window.confirm(confirmMsg)) return;
      const res = await SquadService.leaveSquad();
      showResult(res);
      return;
    }
    Alert.alert('退出小队', confirmMsg, [
      { text: '取消', style: 'cancel' },
      {
        text: '确定退出',
        style: 'destructive',
        onPress: async () => {
          const res = await SquadService.leaveSquad();
          showResult(res);
        },
      },
    ]);
  };

  const handleSaveMyProfile = async () => {
    const res = await SquadService.updateMyProfile(myNameInput, myAvatarInput);
    showResult(res);
    if (res.ok) setEditProfileOpen(false);
  };

  if (!squad) return null;

  const totalMinutes = squad.members.reduce((sum, m) => sum + m.todayMinutes, 0);
  const goalTotal = squad.dailyTargetMinutes * Math.max(1, squad.members.length);
  const progressPct = Math.min(100, Math.round((totalMinutes / goalTotal) * 100));
  const hasOtherMembers = squad.members.some((m) => !m.isCurrentUser);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {banner && (
        <View style={[styles.banner, banner.type === 'ok' ? styles.bannerOk : styles.bannerErr]}>
          <Ionicons
            name={banner.type === 'ok' ? 'checkmark-circle' : 'alert-circle'}
            size={18}
            color={banner.type === 'ok' ? '#15803D' : '#DC2626'}
          />
          <Text
            style={[
              styles.bannerText,
              banner.type === 'ok' ? styles.bannerTextOk : styles.bannerTextErr,
            ]}
          >
            {banner.text}
          </Text>
        </View>
      )}

      {/* 小队总览卡片 */}
      <View style={styles.heroCard}>
        <View style={styles.heroTopRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.squadName}>{squad.name}</Text>
            <Text style={styles.codeLabel}>邀请码：{squad.code} · {squad.members.length} 人在队</Text>
          </View>
          {squad.code !== 'PIE888' && (
            <Pressable style={styles.leaveBtn} onPress={handleLeaveSquad}>
              <Text style={styles.leaveBtnText}>退出小队</Text>
            </Pressable>
          )}
        </View>

        <View style={styles.progressBarBg}>
          <View style={[styles.progressBarFill, { width: `${progressPct}%` }]} />
        </View>
        <Text style={styles.progressDesc}>
          今日小队累计练习 {totalMinutes} / {goalTotal} 分钟（达成 {progressPct}%）
        </Text>
      </View>

      {/* 加入 / 创建小队 */}
      <View style={styles.card}>
        <View style={styles.cardHeaderRow}>
          <Text style={styles.sectionTitle}>加入或创建口语小队</Text>
          <Pressable style={styles.newSquadBtn} onPress={handleCreateSquad}>
            <Ionicons name="add-circle-outline" size={16} color="#FF6B35" />
            <Text style={styles.newSquadBtnText}>新建随机小队</Text>
          </Pressable>
        </View>
        <View style={styles.joinRow}>
          <TextInput
            style={styles.input}
            value={inviteInput}
            onChangeText={setInviteInput}
            placeholder="输入 4~10 位小队邀请码（如 TEAM2026）"
            autoCapitalize="characters"
          />
          <Pressable style={styles.joinBtn} onPress={handleJoinSquad}>
            <Text style={styles.joinBtnText}>加入/切换</Text>
          </Pressable>
        </View>
      </View>

      {/* 成员管理与实时榜单 */}
      <View style={styles.card}>
        <View style={styles.cardHeaderRow}>
          <Text style={styles.sectionTitle}>小队成员与今日进度</Text>
          <View style={styles.memberToolbar}>
            {hasOtherMembers ? (
              <Pressable style={styles.clearBtn} onPress={handleClearOtherMembers}>
                <Text style={styles.clearBtnText}>清空其他成员</Text>
              </Pressable>
            ) : (
              <Pressable style={styles.demoBtn} onPress={handleAddDemoPartners}>
                <Text style={styles.demoBtnText}>+ 添加练习搭档</Text>
              </Pressable>
            )}
          </View>
        </View>

        {/* 手动邀请添加队友 */}
        <View style={[styles.joinRow, { marginBottom: 12 }]}>
          <TextInput
            style={styles.input}
            value={partnerInput}
            onChangeText={setPartnerInput}
            placeholder="输入队友昵称直接加入本队..."
          />
          <Pressable style={styles.addMemberBtn} onPress={handleAddPartner}>
            <Text style={styles.addMemberBtnText}>添加队友</Text>
          </Pressable>
        </View>

        {[...squad.members]
          .sort((a, b) => b.todayMinutes - a.todayMinutes || b.xp - a.xp)
          .map((m, idx) => (
            <View key={m.id} style={styles.memberRow}>
              <Text style={styles.rank}>#{idx + 1}</Text>
              <Text style={styles.avatar}>{m.avatar}</Text>
              <View style={styles.memberInfo}>
                <View style={styles.nameRow}>
                  <Text style={styles.memberName}>{m.name}</Text>
                  {m.isCurrentUser && (
                    <View style={styles.meBadge}>
                      <Text style={styles.meBadgeText}>本人</Text>
                    </View>
                  )}
                </View>
                <Text style={styles.memberXp}>
                  累计 {m.xp} XP · 今日 {m.todayMinutes} 分钟
                </Text>
              </View>

              {m.isCurrentUser ? (
                <Pressable
                  style={styles.editMeBtn}
                  onPress={() => setEditProfileOpen(true)}
                >
                  <Ionicons name="create-outline" size={16} color="#475569" />
                  <Text style={styles.editMeText}>改名</Text>
                </Pressable>
              ) : (
                <Pressable
                  style={styles.removeBtn}
                  onPress={() => handleRemoveMember(m)}
                >
                  <Ionicons name="trash-outline" size={16} color="#DC2626" />
                  <Text style={styles.removeBtnText}>移除</Text>
                </Pressable>
              )}
            </View>
          ))}
      </View>

      {/* 修改本人小队资料弹窗 */}
      <Modal
        visible={editProfileOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setEditProfileOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>修改我的小队名片</Text>
            <View style={styles.avatarPickerRow}>
              {['🎙️', '🦊', '🚀', '🎧', '🌟', '🦉'].map((emo) => (
                <Pressable
                  key={emo}
                  style={[
                    styles.avatarChoice,
                    myAvatarInput === emo && styles.avatarChoiceActive,
                  ]}
                  onPress={() => setMyAvatarInput(emo)}
                >
                  <Text style={{ fontSize: 22 }}>{emo}</Text>
                </Pressable>
              ))}
            </View>
            <TextInput
              style={[styles.input, { marginTop: 12 }]}
              value={myNameInput}
              onChangeText={setMyNameInput}
              placeholder="输入你的小队昵称"
            />
            <View style={styles.modalActions}>
              <Pressable
                style={styles.modalCancelBtn}
                onPress={() => setEditProfileOpen(false)}
              >
                <Text style={styles.modalCancelText}>取消</Text>
              </Pressable>
              <Pressable style={styles.modalSaveBtn} onPress={handleSaveMyProfile}>
                <Text style={styles.modalSaveText}>保存名片</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  content: { padding: 16, paddingBottom: 32 },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 14,
    marginBottom: 12,
    borderWidth: 1,
  },
  bannerOk: { backgroundColor: '#DCFCE7', borderColor: '#86EFAC' },
  bannerErr: { backgroundColor: '#FEE2E2', borderColor: '#FECACA' },
  bannerText: { flex: 1, fontSize: 13, fontWeight: '700' },
  bannerTextOk: { color: '#166534' },
  bannerTextErr: { color: '#991B1B' },
  heroCard: {
    backgroundColor: '#1E293B',
    borderRadius: 20,
    padding: 18,
    marginBottom: 14,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  squadName: { color: '#FFFFFF', fontSize: 19, fontWeight: '800' },
  codeLabel: { color: '#FF6B35', fontSize: 13, fontWeight: '700', marginTop: 4 },
  leaveBtn: {
    backgroundColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  leaveBtnText: { color: '#FCA5A5', fontSize: 12, fontWeight: '700' },
  progressBarBg: {
    height: 10,
    backgroundColor: '#334155',
    borderRadius: 5,
    marginTop: 16,
    overflow: 'hidden',
  },
  progressBarFill: { height: '100%', backgroundColor: '#FF6B35' },
  progressDesc: { color: '#CBD5E1', fontSize: 12, marginTop: 8 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: '#0F172A' },
  newSquadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFF5F0',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  newSquadBtnText: { fontSize: 12, fontWeight: '700', color: '#FF6B35' },
  memberToolbar: { flexDirection: 'row', gap: 8 },
  clearBtn: {
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  clearBtnText: { fontSize: 12, fontWeight: '700', color: '#DC2626' },
  demoBtn: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  demoBtnText: { fontSize: 12, fontWeight: '700', color: '#475569' },
  joinRow: { flexDirection: 'row', gap: 8 },
  input: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  joinBtn: {
    backgroundColor: '#FF6B35',
    paddingHorizontal: 16,
    borderRadius: 12,
    justifyContent: 'center',
  },
  joinBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  addMemberBtn: {
    backgroundColor: '#1E293B',
    paddingHorizontal: 14,
    borderRadius: 12,
    justifyContent: 'center',
  },
  addMemberBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  rank: { width: 28, fontSize: 13, fontWeight: '800', color: '#94A3B8' },
  avatar: { fontSize: 22, marginRight: 10 },
  memberInfo: { flex: 1 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  memberName: { fontSize: 14, fontWeight: '700', color: '#1E293B' },
  meBadge: {
    backgroundColor: '#FFF5F0',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  meBadgeText: { fontSize: 10, fontWeight: '800', color: '#FF6B35' },
  memberXp: { fontSize: 12, color: '#64748B', marginTop: 2 },
  editMeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 8,
  },
  editMeText: { fontSize: 12, fontWeight: '600', color: '#475569' },
  removeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#FEF2F2',
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 8,
  },
  removeBtnText: { fontSize: 12, fontWeight: '700', color: '#DC2626' },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
  },
  modalTitle: { fontSize: 17, fontWeight: '800', color: '#0F172A', marginBottom: 14 },
  avatarPickerRow: { flexDirection: 'row', justifyContent: 'space-between' },
  avatarChoice: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarChoiceActive: {
    backgroundColor: '#FFF5F0',
    borderWidth: 2,
    borderColor: '#FF6B35',
  },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 16 },
  modalCancelBtn: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
  },
  modalCancelText: { fontSize: 13, fontWeight: '600', color: '#475569' },
  modalSaveBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#FF6B35',
  },
  modalSaveText: { fontSize: 13, fontWeight: '700', color: '#FFFFFF' },
});
