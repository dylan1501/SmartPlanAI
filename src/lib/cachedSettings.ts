import { DEFAULT_DATA, type AppData } from '../types';

/** Đọc cài đặt AI mà app chính đã lưu cho một tài khoản, không kéo theo hook/Firebase/pdfjs. */
export const readCachedSettings = (uid?: string | null): AppData['settings'] => {
  if (typeof window === 'undefined') return DEFAULT_DATA.settings;
  try {
    const raw = window.localStorage.getItem(uid ? `smart_lesson_plan_data:${uid}` : 'smart_lesson_plan_data');
    if (!raw) return DEFAULT_DATA.settings;
    const parsed = JSON.parse(raw) as { settings?: Partial<AppData['settings']> };
    const settings = { ...DEFAULT_DATA.settings, ...(parsed.settings || {}) };
    return settings.selectedProvider === 'vilao' && !settings.vilaoApiKey
      ? { ...settings, selectedProvider: DEFAULT_DATA.settings.selectedProvider }
      : settings;
  } catch {
    return DEFAULT_DATA.settings;
  }
};
