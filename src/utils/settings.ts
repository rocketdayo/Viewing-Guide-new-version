import { useSyncExternalStore } from 'react';

export type TimeFormat = '24h' | '12h';
export type FontSize = 'small' | 'medium' | 'large';
export type ThemeMode = 'light' | 'dark' | 'system';
export type MotionMode = 'full' | 'reduced';
export type ContrastMode = 'normal' | 'high';

export interface AppSettings {
  timeFormat: TimeFormat;
  fontSize: FontSize;
  theme: ThemeMode;
  motion: MotionMode;
  furigana: boolean;
  contrast: ContrastMode;
}

export const DEFAULT_SETTINGS: AppSettings = {
  timeFormat: '24h',
  fontSize: 'medium',
  theme: 'light',
  motion: 'full',
  furigana: false,
  contrast: 'normal',
};

const STORAGE_KEY = 'seikyo_fes_settings_v1';

const listeners = new Set<() => void>();

const parseSettings = (raw: string | null): AppSettings => {
  if (!raw) return { ...DEFAULT_SETTINGS };
  try {
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      timeFormat: parsed.timeFormat === '12h' ? '12h' : '24h',
      fontSize: parsed.fontSize === 'small' || parsed.fontSize === 'large' ? parsed.fontSize : 'medium',
      theme: parsed.theme === 'dark' || parsed.theme === 'system' ? parsed.theme : 'light',
      motion: parsed.motion === 'reduced' ? 'reduced' : 'full',
      furigana: parsed.furigana === true,
      contrast: parsed.contrast === 'high' ? 'high' : 'normal',
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
};

const hasWindow = typeof window !== 'undefined';

let currentSettings: AppSettings = hasWindow ? parseSettings(window.localStorage.getItem(STORAGE_KEY)) : { ...DEFAULT_SETTINGS };

const darkQuery = hasWindow && typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-color-scheme: dark)') : null;

export const resolveTheme = (settings: AppSettings): 'light' | 'dark' => {
  if (settings.theme === 'system') return darkQuery?.matches ? 'dark' : 'light';
  return settings.theme;
};

export const applySettings = (settings: AppSettings): void => {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const theme = resolveTheme(settings);
  root.dataset.theme = theme;
  root.dataset.fontSize = settings.fontSize;
  root.dataset.motion = settings.motion;
  root.dataset.furigana = settings.furigana ? 'on' : 'off';
  root.dataset.contrast = settings.contrast;
  root.style.colorScheme = theme;
};

const persist = (next: AppSettings): void => {
  currentSettings = next;
  applySettings(next);
  if (hasWindow) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch (e) {
      console.error(e);
    }
  }
  listeners.forEach((listener) => listener());
};

export const getSettings = (): AppSettings => currentSettings;

export const updateSettings = (patch: Partial<AppSettings>): void => {
  persist({ ...currentSettings, ...patch });
};

export const resetSettings = (): void => {
  persist({ ...DEFAULT_SETTINGS });
};

const subscribe = (listener: () => void): (() => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const useSettings = (): AppSettings => useSyncExternalStore(subscribe, getSettings, getSettings);

export const formatClockTime = (date: Date, timeFormat: TimeFormat, locale: string): string =>
  date.toLocaleTimeString(locale, {
    hour: timeFormat === '12h' ? 'numeric' : '2-digit',
    minute: '2-digit',
    hour12: timeFormat === '12h',
  });

export const formatClockTimeWithSeconds = (date: Date, timeFormat: TimeFormat, locale: string): string =>
  date.toLocaleTimeString(locale, {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: timeFormat === '12h',
  });

export const formatTimeText = (value: string, timeFormat: TimeFormat, locale: string): string => {
  if (timeFormat !== '12h') return value;
  const match = value.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return value;
  const hours = Number(match[1]);
  const minutes = match[2];
  if (!Number.isFinite(hours)) return value;
  const isPm = hours >= 12;
  const displayHour = hours % 12 === 0 ? 12 : hours % 12;
  const prefix = locale.startsWith('ja') ? (isPm ? '午後' : '午前') : '';
  const suffix = locale.startsWith('ja') ? '' : isPm ? ' PM' : ' AM';
  return `${prefix}${displayHour}:${minutes}${suffix}`;
};

applySettings(currentSettings);

if (darkQuery) {
  const handleSystemThemeChange = () => {
    if (currentSettings.theme === 'system') applySettings(currentSettings);
  };
  if (typeof darkQuery.addEventListener === 'function') {
    darkQuery.addEventListener('change', handleSystemThemeChange);
  } else if (typeof darkQuery.addListener === 'function') {
    darkQuery.addListener(handleSystemThemeChange);
  }
}
