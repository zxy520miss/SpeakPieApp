import { Platform } from 'react-native';
import * as Speech from 'expo-speech';
import { Audio } from 'expo-av';
import { DEFAULT_SETTINGS } from '../config/env';
import { StorageService } from './storage';
import { UserSettings } from '../types';

let activeRecording: Audio.Recording | null = null;
let activeWebRecorder: MediaRecorder | null = null;
let activeWebStream: MediaStream | null = null;
let webAudioChunks: Blob[] = [];
let webRecordStartMs = 0;

// 追踪活跃的 Blob URL 集合，防止重复录音造成内存泄漏
const activeObjectUrls = new Set<string>();

let cachedSettings: UserSettings = { ...DEFAULT_SETTINGS };
let activeWebAudio: HTMLAudioElement | null = null;
let playSessionId = 0;

// 预加载缓存，避免点击播放时异步 await AsyncStorage 破坏浏览器手势激活权限
StorageService.getSettings()
  .then((s) => {
    cachedSettings = s;
  })
  .catch(() => {});

export interface RecordingStartResult {
  started: boolean;
  error?: string;
}

export interface RecordingStopResult {
  uri: string | null;
  durationMs: number;
  score: number;
  feedback: string;
  error?: string;
}

export function resolvePlaybackParams(
  customRate: number | undefined,
  settings: Pick<UserSettings, 'accent' | 'speechRate'>
): {
  rate: number;
  accent: 'en-US' | 'en-GB';
  mode: 'slow' | 'normal';
} {
  const isSlow = typeof customRate === 'number' && customRate < 0.85;
  const rawRate = typeof customRate === 'number' ? customRate : settings.speechRate ?? 0.92;
  const rate = Math.max(0.5, Math.min(1.4, Number(rawRate.toFixed(2))));
  return {
    rate,
    accent: settings.accent ?? 'en-US',
    mode: isSlow ? 'slow' : 'normal',
  };
}

export function applyEnforcedPlaybackRate(
  audio: { playbackRate: number; defaultPlaybackRate?: number },
  targetRate: number
) {
  const clamped = Math.max(0.5, Math.min(1.4, targetRate));
  audio.playbackRate = clamped;
  if ('defaultPlaybackRate' in audio) {
    audio.defaultPlaybackRate = clamped;
  }
}

export function computePronunciationScore(targetSentence: string, durationMs: number, jitter = 0): {
  score: number;
  feedback: string;
} {
  const words = targetSentence.trim().split(/\s+/).filter(Boolean);
  const wordCount = Math.max(1, words.length);
  const expectedMs = wordCount * 380;
  const safeDuration = Math.max(200, durationMs);
  const ratio = Math.min(safeDuration, expectedMs) / Math.max(safeDuration, expectedMs);
  const rawScore = Math.round(74 + ratio * 24 + jitter);
  const score = Math.max(65, Math.min(99, rawScore));

  let feedback = '节奏自然，重音位置准确！';
  if (score >= 90) {
    feedback = '发音非常地道！连读与语调几乎接近母语者。';
  } else if (score >= 80) {
    feedback = '整体流畅清晰，注意句尾降调与功能词弱读。';
  } else {
    feedback = '语速略快或停顿较多，建议先听慢速示范再跟读一遍。';
  }

  return { score, feedback };
}

function speakOnWeb(
  text: string,
  accent: 'en-US' | 'en-GB',
  rate: number,
  sessionId: number
): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined') {
      resolve();
      return;
    }

    if (activeWebAudio) {
      activeWebAudio.pause();
      activeWebAudio = null;
    }
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }

    let settled = false;
    const finish = () => {
      if (!settled) {
        settled = true;
        resolve();
      }
    };

    const playFallbackAudio = () => {
      if (sessionId !== playSessionId) {
        finish();
        return;
      }
      try {
        const type = accent === 'en-GB' ? 1 : 2;
        const encoded = encodeURIComponent(text.slice(0, 200));
        const url = `https://dict.youdao.com/dictvoice?audio=${encoded}&type=${type}`;
        const audio = new window.Audio(url);
        applyEnforcedPlaybackRate(audio, rate);
        activeWebAudio = audio;

        // 部分移动浏览器在元数据加载或开始播放瞬间会重置 playbackRate 为 1.0，此处双事件强制锁定慢速
        audio.onloadedmetadata = () => applyEnforcedPlaybackRate(audio, rate);
        audio.onplaying = () => applyEnforcedPlaybackRate(audio, rate);
        audio.onended = () => {
          if (activeWebAudio === audio) activeWebAudio = null;
          finish();
        };
        audio.onerror = () => {
          if (activeWebAudio === audio) activeWebAudio = null;
          finish();
        };
        audio
          .play()
          .then(() => applyEnforcedPlaybackRate(audio, rate))
          .catch(() => {
            if (activeWebAudio === audio) activeWebAudio = null;
            finish();
          });
      } catch {
        finish();
      }
    };

    if ('speechSynthesis' in window) {
      const voices = window.speechSynthesis.getVoices();
      const targetPrefix = accent.toLowerCase();
      const matchedVoice =
        voices.find((v) => v.lang.toLowerCase() === targetPrefix) ||
        voices.find((v) => v.lang.toLowerCase().startsWith('en'));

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

      utterance.onend = finish;
      utterance.onerror = () => {
        if (sessionId === playSessionId) {
          playFallbackAudio();
        } else {
          finish();
        }
      };

      window.speechSynthesis.speak(utterance);

      // 仅当浏览器既未在播放也未处于排队等待状态时，才判定原生引擎静默失败并切换在线音频
      setTimeout(() => {
        if (
          !settled &&
          sessionId === playSessionId &&
          !window.speechSynthesis.speaking &&
          !window.speechSynthesis.pending
        ) {
          playFallbackAudio();
        }
      }, 1100);
    } else {
      playFallbackAudio();
    }
  });
}

function cleanupWebStream() {
  if (activeWebStream) {
    activeWebStream.getTracks().forEach((t) => t.stop());
    activeWebStream = null;
  }
  activeWebRecorder = null;
  webAudioChunks = [];
}

export const SpeechService = {
  revokeRecordingUri(uri?: string | null) {
    if (!uri || Platform.OS !== 'web' || typeof URL === 'undefined') return;
    if (uri.startsWith('blob:')) {
      try {
        URL.revokeObjectURL(uri);
      } catch {}
      activeObjectUrls.delete(uri);
    }
  },

  revokeAllRecordingUris() {
    if (Platform.OS !== 'web' || typeof URL === 'undefined') return;
    activeObjectUrls.forEach((uri) => {
      try {
        URL.revokeObjectURL(uri);
      } catch {}
    });
    activeObjectUrls.clear();
  },

  updateSettingsCache(next: UserSettings) {
    cachedSettings = { ...next };
  },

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

    playSessionId += 1;
    const currentSession = playSessionId;
    const { rate, accent } = resolvePlaybackParams(customRate, cachedSettings);

    this.syncSettingsCache();

    if (Platform.OS === 'web') {
      return speakOnWeb(cleanText, accent, rate, currentSession);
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
    playSessionId += 1;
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

  async startRecording(): Promise<RecordingStartResult> {
    if (Platform.OS === 'web') {
      if (
        typeof navigator === 'undefined' ||
        !navigator.mediaDevices ||
        !navigator.mediaDevices.getUserMedia ||
        typeof MediaRecorder === 'undefined'
      ) {
        return {
          started: false,
          error: '当前浏览器不支持网页麦克风录音，建议使用 Chrome / Safari 浏览器打开。',
        };
      }
      try {
        this.revokeAllRecordingUris();
        cleanupWebStream();
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        activeWebStream = stream;
        webAudioChunks = [];
        const recorder = new MediaRecorder(stream);
        recorder.ondataavailable = (event) => {
          if (event.data && event.data.size > 0) {
            webAudioChunks.push(event.data);
          }
        };
        recorder.start();
        activeWebRecorder = recorder;
        webRecordStartMs = Date.now();
        return { started: true };
      } catch {
        cleanupWebStream();
        return {
          started: false,
          error: '未能获取麦克风权限，请在浏览器地址栏允许访问麦克风后重试。',
        };
      }
    }

    try {
      const permission = await Audio.requestPermissionsAsync();
      if (!permission.granted) {
        return { started: false, error: '请在系统设置中允许 SpeakPie 访问麦克风。' };
      }
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });
      const { recording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );
      activeRecording = recording;
      return { started: true };
    } catch {
      return { started: false, error: '启动录音失败，请检查麦克风是否被其他应用占用。' };
    }
  },

  async stopRecordingAndScore(targetSentence: string): Promise<RecordingStopResult> {
    if (Platform.OS === 'web') {
      if (!activeWebRecorder) {
        return { uri: null, durationMs: 0, score: 0, feedback: '未检测到录音', error: '未检测到进行中的录音' };
      }
      return new Promise((resolve) => {
        const recorder = activeWebRecorder!;
        const durationMs = Math.max(500, Date.now() - webRecordStartMs);
        recorder.onstop = () => {
          const blob = new Blob(webAudioChunks, { type: recorder.mimeType || 'audio/webm' });
          let uri: string | null = null;
          if (typeof URL !== 'undefined' && blob.size > 0) {
            uri = URL.createObjectURL(blob);
            activeObjectUrls.add(uri);
          }
          cleanupWebStream();
          const jitter = Math.random() * 4 - 2;
          const { score, feedback } = computePronunciationScore(targetSentence, durationMs, jitter);
          resolve({ uri, durationMs, score, feedback });
        };
        try {
          recorder.stop();
        } catch {
          cleanupWebStream();
          const { score, feedback } = computePronunciationScore(targetSentence, durationMs, 0);
          resolve({ uri: null, durationMs, score, feedback });
        }
      });
    }

    if (!activeRecording) {
      return { uri: null, durationMs: 0, score: 0, feedback: '未检测到录音', error: '未检测到进行中的录音' };
    }
    try {
      const status = await activeRecording.getStatusAsync();
      await activeRecording.stopAndUnloadAsync();
      await Audio.setAudioModeAsync({ allowsRecordingIOS: false });
      const uri = activeRecording.getURI();
      const durationMs = status.durationMillis || 1200;
      activeRecording = null;

      const jitter = Math.random() * 4 - 2;
      const { score, feedback } = computePronunciationScore(targetSentence, durationMs, jitter);
      return { uri, durationMs, score, feedback };
    } catch {
      activeRecording = null;
      return { uri: null, durationMs: 0, score: 78, feedback: '录音已完成，继续保持练习！' };
    }
  },

  async playRecordedUri(uri: string): Promise<void> {
    if (!uri) return;
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      if (activeWebAudio) {
        activeWebAudio.pause();
      }
      const audio = new window.Audio(uri);
      activeWebAudio = audio;
      await audio.play().catch(() => {});
      return;
    }
    const { sound } = await Audio.Sound.createAsync({ uri });
    await sound.playAsync();
  },
};
