import { AppDataState } from '../types';
import { INITIAL_APP_DATA } from '../data/defaultData';

const STORAGE_KEY = 'seikyo_fes_2026_data_v16';
const BOOKMARKS_KEY = 'seikyo_fes_2026_bookmarks';

export function sanitizeAppData(parsed: any): AppDataState {
  if (!parsed || typeof parsed !== 'object') {
    return { ...INITIAL_APP_DATA };
  }

  let mergedProjects = Array.isArray(parsed.projects)
    ? parsed.projects.filter((p: any) => p && typeof p === 'object' && !p.id?.startsWith('alumni-'))
    : INITIAL_APP_DATA.projects;
  
  if (!Array.isArray(mergedProjects) || mergedProjects.length === 0) {
    mergedProjects = INITIAL_APP_DATA.projects;
  }

  let cleanAnnouncements = parsed.announcements;
  if (Array.isArray(cleanAnnouncements)) {
    cleanAnnouncements = cleanAnnouncements.filter((a: any) => a && typeof a === 'object');
  } else {
    cleanAnnouncements = INITIAL_APP_DATA.announcements;
  }

  const isOldCongestionUrl = !parsed.gasCongestionUrl || parsed.gasCongestionUrl.includes("2PACX-1vTBKmXAMNiZq6cWlBGWzq93VhPJNl6kK2A7G3jzjT9kOUXzX0REBwkC0ACBNHox4q1mQVW0zBMLPbBR");
  const isOldAnnouncementUrl = !parsed.gasAnnouncementUrl || parsed.gasAnnouncementUrl.includes("2PACX-1v") || parsed.gasAnnouncementUrl.includes("141285595");

  return {
    ...INITIAL_APP_DATA,
    ...parsed,
    festivalTitle: parsed.festivalTitle || INITIAL_APP_DATA.festivalTitle,
    festivalTheme: parsed.festivalTheme || INITIAL_APP_DATA.festivalTheme,
    dates: parsed.dates || INITIAL_APP_DATA.dates,
    gasCongestionUrl: isOldCongestionUrl ? INITIAL_APP_DATA.gasCongestionUrl : parsed.gasCongestionUrl,
    gasAnnouncementUrl: isOldAnnouncementUrl ? INITIAL_APP_DATA.gasAnnouncementUrl : parsed.gasAnnouncementUrl,
    projects: mergedProjects || INITIAL_APP_DATA.projects,
    greetings: Array.isArray(parsed.greetings) && parsed.greetings.length > 0 ? parsed.greetings : INITIAL_APP_DATA.greetings,
    schedules: Array.isArray(parsed.schedules) && parsed.schedules.length > 0 ? parsed.schedules : INITIAL_APP_DATA.schedules,
    announcements: Array.isArray(cleanAnnouncements) ? cleanAnnouncements : INITIAL_APP_DATA.announcements,
  };
}

export function loadAppData(): AppDataState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return sanitizeAppData(parsed);
    }
  } catch (e) {
    console.error('Failed to load local app data:', e);
  }
  return { ...INITIAL_APP_DATA };
}

let isServerApiSupported = true;

export function saveAppData(data: AppDataState): void {
  try {
    const sanitized = sanitizeAppData(data);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sanitized));

    if (!isServerApiSupported) {
      return;
    }

    const isStaticHost = typeof window !== 'undefined' && (
      window.location.hostname.includes('github.io') ||
      window.location.protocol === 'file:'
    );
    if (isStaticHost) {
      isServerApiSupported = false;
      return;
    }

    fetch('/api/app-data', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(sanitized),
    })
      .then((res) => {
        if (!res.ok || res.status === 404 || res.status === 405) {
          isServerApiSupported = false;
        }
      })
      .catch(() => {
        isServerApiSupported = false;
      });
  } catch (e) {
    console.error('Failed to save app data:', e);
  }
}

export function saveAppDataLocal(data: AppDataState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sanitizeAppData(data)));
  } catch (e) {
    console.error('Failed to save local app data:', e);
  }
}

export async function fetchServerAppData(): Promise<AppDataState | null> {
  if (!isServerApiSupported) {
    return null;
  }

  const isStaticHost = typeof window !== 'undefined' && (
    window.location.hostname.includes('github.io') ||
    window.location.protocol === 'file:'
  );
  if (isStaticHost) {
    isServerApiSupported = false;
    return null;
  }

  try {
    const res = await fetch('/api/app-data');
    if (!res.ok || res.status === 404 || res.status === 405) {
      isServerApiSupported = false;
      return null;
    }
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      isServerApiSupported = false;
      return null;
    }
    const json = await res.json();
    if (json && json.success && json.data) {
      return sanitizeAppData(json.data);
    }
  } catch {
    isServerApiSupported = false;
  }
  return null;
}

export function saveBookmarks(bookmarks: string[]): void {
  try {
    localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(bookmarks));
  } catch {
  }
}

export function resetAppDataToDefault(): AppDataState {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (e) {
    console.error('Failed to reset app data:', e);
  }
  return { ...INITIAL_APP_DATA };
}

export function getBookmarks(): string[] {
  try {
    const raw = localStorage.getItem(BOOKMARKS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((id) => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

export function toggleBookmark(id: string): string[] {
  try {
    const current = getBookmarks();
    const safeCurrent = Array.isArray(current) ? current : [];
    const next = safeCurrent.includes(id) ? safeCurrent.filter((x) => x !== id) : [...safeCurrent, id];
    localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(next));
    return next;
  } catch {
    return [];
  }
}
