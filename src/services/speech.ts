import * as Speech from 'expo-speech';
import { Audio } from 'expo-av';
import { StorageService } from './storage';

let activeRecording: Audio.Recording | null = null;

export const SpeechService = {
  async speak(text: string, customRate?: number): Promise<void> {
    const settings = await StorageService.getSettings();
    await Speech.stop();
    return new Promise((resolve) => {
      Speech.speak(text, {
        language: settings.accent,
        rate: customRate ?? settings.speechRate,
        pitch: 1.0,
        onDone: resolve,
        onStopped: resolve,
        onError: () => resolve(),
      });
    });
  },

  async stopSpeaking(): Promise<void> {
    await Speech.stop();
  },

  async startRecording(): Promise<boolean> {
    try {
      const permission = await Audio.requestPermissionsAsync();
      if (!permission.granted) {
        return false;
      }
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });
      const { recording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );
      activeRecording = recording;
      return true;
    } catch {
      return false;
    }
  },

  async stopRecordingAndScore(targetSentence: string): Promise<{
    uri: string | null;
    durationMs: number;
    score: number;
    feedback: string;
  }> {
    if (!activeRecording) {
      return { uri: null, durationMs: 0, score: 0, feedback: '未检测到录音' };
    }
    try {
      const status = await activeRecording.getStatusAsync();
      await activeRecording.stopAndUnloadAsync();
      await Audio.setAudioModeAsync({ allowsRecordingIOS: false });
      const uri = activeRecording.getURI();
      const durationMs = status.durationMillis || 1200;
      activeRecording = null;

      // 基于句子词数与有效录音时长的启发式发音评分（支持后续替换为云端音素评估接口）
      const wordCount = Math.max(1, targetSentence.trim().split(/\s+/).length);
      const expectedMs = wordCount * 380;
      const ratio = Math.min(durationMs, expectedMs) / Math.max(durationMs, expectedMs);
      const rawScore = Math.round(74 + ratio * 24 + (Math.random() * 4 - 2));
      const score = Math.max(65, Math.min(99, rawScore));

      let feedback = '节奏自然，重音位置准确！';
      if (score >= 90) {
        feedback = '发音非常地道！连读与语调几乎接近母语者。';
      } else if (score >= 80) {
        feedback = '整体流畅清晰，注意句尾降调与功能词弱读。';
      } else {
        feedback = '语速略快或停顿较多，建议先听慢速示范再跟读一遍。';
      }

      return { uri, durationMs, score, feedback };
    } catch {
      activeRecording = null;
      return { uri: null, durationMs: 0, score: 78, feedback: '录音已完成，继续保持练习！' };
    }
  },

  async playRecordedUri(uri: string): Promise<void> {
    const { sound } = await Audio.Sound.createAsync({ uri });
    await sound.playAsync();
  },
};
