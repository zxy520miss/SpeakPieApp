import { UserSettings } from '../types';

export const ENV = {
  APP_NAME: 'SpeakPie',
  APP_VERSION: '1.0.0',
  DEFAULT_API_BASE_URL: process.env.EXPO_PUBLIC_API_BASE_URL || '',
};

export const DEFAULT_SETTINGS: UserSettings = {
  dailyGoalMinutes: 15,
  speechRate: 0.92,
  accent: 'en-US',
  autoPlayNext: true,
  apiEndpoint: ENV.DEFAULT_API_BASE_URL,
};
