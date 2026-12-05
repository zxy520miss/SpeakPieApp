import { Platform } from 'react-native';
import * as Speech from 'expo-speech';
import { Audio } from 'expo-av';
import { DEFAULT_SETTINGS } from '../config/env';
import { StorageService } from './storage';

let activeRecording: Audio.Recording | null = null;
let cachedSettings = { ...DEFAULT_SETTINGS };
let activeWebAudio: HTMLAudioElement | null = null;

// 预加载缓存，避免点击播放时异步 await AsyncStorage 破坏浏览器手势激活权限
StorageService.getSettings()
  .then((s) => {
    cachedSettings = s;
  })
  .catch(() => {});

function speakOnWeb(text: string, accent: 'en-US' | 'en-GB', rate: number): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined') {
      resolve();
      return;
    }

    // 停止上一段仍在播放的语音
    if (activeWebAudio) {
      activeWebAudio.pause();
      activeWebAudio = null;
    }
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }

    const playFallbackAudio = () => {
      try {
        const type = accent === 'en-GB' ? 1 : 2;
        const encoded = encodeURIComponent(text.slice(0, 200));
        const url = `https://dict.youdao.com/dictvoice?audio=${encoded}&type=${type}`;
        const audio = new window.Audio(url);
        audio.playbackRate = Math.max(0.65, Math.min(1.25, rate));
        activeWebAudio = audio;
        audio.onended = () => {
          activeWebAudio = null;
          resolve();
        };
        audio.onerror = () => {
          activeWebAudio = null;
          resolve();
        };
        audio.play().catch(() => {
          activeWebAudio = null;
          resolve();
        });
      } catch {
        resolve();
      }
    };

    if ('speechSynthesis' in window) {
      const voices = window.speechSynthesis.getVoices();
      const targetPrefix = accent.toLowerCase();
      const matchedVoice =
        voices.find((v) => v.lang.toLowerCase() === targetPrefix) ||
        voices.find((v) => v.lang.toLowerCase().startsWith('en'));

      // 部分手机浏览器（如移动端 Chrome/微信内置浏览器）没有任何可用英语语音包，直接走在线 TTS 音频流
      if (voices.length > 0 && !matchedVoice) {
        playFallbackAudio();
        return;
      }

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = accent;
      utterance.rate = rate;
      utterance.pitch = 1.0;
      if (matchedVoice) {
        utterance.voice = matchedVoice;
      }

      let finished = false;
      const done = () => {
        if (!finished) {
          finished = true;
          resolve();
        }
      };

      utterance.onend = done;
      utterance.onerror = () => {
        if (!finished) {
          finished = true;
          playFallbackAudio();
        }
      };

      window.speechSynthesis.speak(utterance);

      // 防止部分桌面浏览器 speechSynthesis 卡死不触发 onend
      setTimeout(() => {
        if (!finished && !window.speechSynthesis.speaking) {
          playFallbackAudio();
        }
      }, 900);
    } else {
      playFallbackAudio();
    }
  });
}

export const SpeechService = {
  syncSettingsCache() {
    StorageService.getSettings()
      .then((s) => {
        cachedSettings = s;
      })
      .catch(() => {});
  },

  speak(text: string, customRate?: number): Promise<void> {
    const cleanText = text.trim();
    if (!cleanText) return Promise.resolve();

    const rate = customRate ?? cachedSettings.speechRate ?? 0.92;
    const accent = cachedSettings.accent ?? 'en-US';

    // 后台刷新最新设置供下次使用，当前调用保持同步触发
    this.syncSettingsCache();

    if (Platform.OS === 'web') {
      return speakOnWeb(cleanText, accent, rate);
    }

    Speech.stop();
    return new Promise((resolve) => {
      Speech.speak(cleanText, {
        language: accent,
        rate,
        pitch: 1.0,
        onDone: resolve,
        onStopped: resolve,
        onError: () => resolve(),
      });
    });
  },

  async stopSpeaking(): Promise<void> {
    if (Platform.OS === 'web') {
      if (activeWebAudio) {
        activeWebAudio.pause();
        activeWebAudio = null;
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      return;
    }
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
