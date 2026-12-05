# SpeakPieApp (Android & iOS)

**SpeakPie** 微信小程序的跨平台原生 App 复刻版本，基于 **React Native (Expo SDK 52 + Expo Router + TypeScript)** 构建，完整支持 **Android** 与 **iOS** 双端运行。

## 核心功能模块

1. **首页学习路径 (`app/(tabs)/index.tsx`)**
   - 每日打卡目标进度条、连续学习天数（Streak）与 XP 经验值统计
   - 「日常高频口语」与「职场商务实战」双赛道课程列表与完成度追踪
2. **沉浸式口语课程 (`app/lesson/[id].tsx`)**
   - 原声/TTS 慢速与常速双模式朗读（基于 `expo-speech` / `expo-av`）
   - 单词点按查词弹窗（音标、词性、释义、一键加入生词本）
   - 麦克风录音跟读与发音打分反馈
3. **自由口语实验室 (`app/(tabs)/lab.tsx`)**
   - 自定义英语句子即时拆解（意群切分、重音弱读提示、地道度优化建议）
   - AI 情景口语自由对话练习（支持接入自定义后端或本地智能模拟）
4. **SRS 间隔重复复习 (`app/(tabs)/review.tsx`)**
   - 基于 SM-2 算法的生词与句型记忆曲线复习卡片（生疏 / 模糊 / 掌握）
5. **学习小队 (`app/(tabs)/squad.tsx`)**
   - 组队打卡排行榜、邀请码加入/创建小队、每日学习动态激励
6. **学习偏好设置 (`app/(tabs)/settings.tsx`)**
   - 每日目标调节、TTS 语速与口音（美音/英音）切换、AI 接口配置与学习数据管理

## 本地运行指南

```bash
# 1. 安装依赖
npm install

# 2. 启动 Expo 开发服务器
npx expo start

# 3. 运行到模拟器或真机
npm run android   # Android 模拟器 / 真机
npm run ios       # iOS 模拟器（需 macOS + Xcode）
```

> 也可在手机上安装 **Expo Go** App，扫描终端二维码直接体验。
