import type { AppData } from '../types';

/**
 * Khoá Google AI Studio mặc định cho bản test, lấy từ biến môi trường phía client.
 * Chỉ module frontend được import file này — `src/types.ts` dùng chung với API nên không đọc `import.meta.env`.
 */
const envKey = typeof import.meta !== 'undefined'
  ? ((import.meta as ImportMeta & { env?: Record<string, string | undefined> }).env?.VITE_GEMINI_API_KEY || '').trim()
  : '';

export const withDefaultGeminiKey = (settings: AppData['settings']): AppData['settings'] =>
  envKey && !settings.geminiApiKey ? { ...settings, geminiApiKey: envKey } : settings;
