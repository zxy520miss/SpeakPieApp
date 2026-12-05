import React, { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { DictEntry } from '../types';
import { SpeechService } from '../services/speech';
import { DictionaryService } from '../services/dictionary';

interface WordPopupProps {
  entry: DictEntry | null;
  contextSentence?: string;
  onClose: () => void;
}

export function WordPopup({ entry, contextSentence, onClose }: WordPopupProps) {
  const [saved, setSaved] = useState(false);

  if (!entry) return null;

  const handleSave = async () => {
    await DictionaryService.saveWordToDeck(entry, contextSentence);
    setSaved(true);
  };

  return (
    <Modal visible={!!entry} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={(e) => e.stopPropagation()}>
          <View style={styles.header}>
            <View>
              <Text style={styles.wordTitle}>{entry.word}</Text>
              <Text style={styles.phonetic}>
                {entry.phonetic}  ·  {entry.pos}
              </Text>
            </View>
            <Pressable
              style={styles.speakBtn}
              onPress={() => SpeechService.speak(entry.word, 0.85)}
            >
              <Ionicons name="volume-high" size={22} color="#FF6B35" />
            </Pressable>
          </View>

          <Text style={styles.meaning}>{entry.meaning}</Text>

          <View style={styles.exampleBox}>
            <Text style={styles.exampleEn}>{entry.example}</Text>
            <Text style={styles.exampleZh}>{entry.exampleZh}</Text>
          </View>

          <View style={styles.actions}>
            <Pressable
              style={[styles.saveBtn, saved && styles.savedBtn]}
              onPress={handleSave}
              disabled={saved}
            >
              <Ionicons
                name={saved ? 'checkmark-circle' : 'bookmark-outline'}
                size={18}
                color="#FFFFFF"
              />
              <Text style={styles.saveBtnText}>
                {saved ? '已加入 SRS 复习卡片' : '加入生词复习本'}
              </Text>
            </Pressable>
            <Pressable style={styles.closeBtn} onPress={onClose}>
              <Text style={styles.closeBtnText}>关闭</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 36,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  wordTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#1A202C',
  },
  phonetic: {
    fontSize: 14,
    color: '#718096',
    marginTop: 2,
  },
  speakBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFF5F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  meaning: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2D3748',
    marginTop: 14,
  },
  exampleBox: {
    marginTop: 14,
    backgroundColor: '#F7FAFC',
    borderRadius: 12,
    padding: 12,
  },
  exampleEn: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2D3748',
  },
  exampleZh: {
    fontSize: 13,
    color: '#718096',
    marginTop: 4,
  },
  actions: {
    flexDirection: 'row',
    marginTop: 20,
    gap: 10,
  },
  saveBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FF6B35',
    paddingVertical: 13,
    borderRadius: 14,
    gap: 6,
  },
  savedBtn: {
    backgroundColor: '#38A169',
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
  closeBtn: {
    paddingVertical: 13,
    paddingHorizontal: 18,
    borderRadius: 14,
    backgroundColor: '#EDF2F7',
    justifyContent: 'center',
  },
  closeBtnText: {
    color: '#4A5568',
    fontWeight: '600',
    fontSize: 14,
  },
});
