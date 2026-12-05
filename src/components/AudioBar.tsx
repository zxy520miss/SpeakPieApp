import React, { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SpeechService } from '../services/speech';

interface AudioBarProps {
  text: string;
  onScoreRecorded?: (score: number, feedback: string) => void;
}

export function AudioBar({ text, onScoreRecorded }: AudioBarProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [lastUri, setLastUri] = useState<string | null>(null);
  const [result, setResult] = useState<{ score: number; feedback: string } | null>(null);

  const handlePlay = async (rate?: number) => {
    setIsPlaying(true);
    await SpeechService.speak(text, rate);
    setIsPlaying(false);
  };

  const handleToggleRecord = async () => {
    if (!isRecording) {
      const started = await SpeechService.startRecording();
      if (started) {
        setIsRecording(true);
        setResult(null);
      }
    } else {
      setIsRecording(false);
      const res = await SpeechService.stopRecordingAndScore(text);
      setLastUri(res.uri);
      setResult({ score: res.score, feedback: res.feedback });
      onScoreRecorded?.(res.score, res.feedback);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.controlsRow}>
        <Pressable style={styles.btnSecondary} onPress={() => handlePlay()}>
          {isPlaying ? (
            <ActivityIndicator size="small" color="#FF6B35" />
          ) : (
            <Ionicons name="volume-high" size={20} color="#FF6B35" />
          )}
          <Text style={styles.btnSecondaryText}>常速原声</Text>
        </Pressable>

        <Pressable style={styles.btnSecondary} onPress={() => handlePlay(0.68)}>
          <Ionicons name="speedometer-outline" size={20} color="#4A5568" />
          <Text style={styles.btnSecondaryText}>慢速精听</Text>
        </Pressable>

        <Pressable
          style={[styles.btnRecord, isRecording && styles.btnRecordActive]}
          onPress={handleToggleRecord}
        >
          <Ionicons name={isRecording ? 'stop' : 'mic'} size={20} color="#FFFFFF" />
          <Text style={styles.btnRecordText}>{isRecording ? '停止并评分' : '按住/点击跟读'}</Text>
        </Pressable>
      </View>

      {result && (
        <View style={styles.scoreCard}>
          <View style={styles.scoreHeader}>
            <Text style={styles.scoreBadge}>{result.score} 分</Text>
            {lastUri && (
              <Pressable
                style={styles.replayBtn}
                onPress={() => SpeechService.playRecordedUri(lastUri)}
              >
                <Ionicons name="play-circle-outline" size={18} color="#FF6B35" />
                <Text style={styles.replayText}>回放我的录音</Text>
              </Pressable>
            )}
          </View>
          <Text style={styles.feedbackText}>{result.feedback}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: 14,
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  btnSecondary: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF5F0',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    gap: 4,
  },
  btnSecondaryText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#2D3748',
  },
  btnRecord: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FF6B35',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 12,
    gap: 6,
  },
  btnRecordActive: {
    backgroundColor: '#E53E3E',
  },
  btnRecordText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  scoreCard: {
    marginTop: 12,
    backgroundColor: '#F7FAFC',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  scoreHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  scoreBadge: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FF6B35',
  },
  replayBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  replayText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FF6B35',
  },
  feedbackText: {
    fontSize: 13,
    color: '#4A5568',
    lineHeight: 19,
  },
});
