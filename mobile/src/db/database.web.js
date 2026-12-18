import AsyncStorage from '@react-native-async-storage/async-storage';
import importedCatalog from '../api/importedCatalog.json';

const STORAGE_KEY = 'mushtemil_web_db_v1';

let state = null;

async function ensureState() {
  if (state) return state;
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (raw) {
      state = JSON.parse(raw);
    }
  } catch {
    // ignore storage read error
  }

  const bundledSeedVersion = `derse_v3:${importedCatalog?.lessons?.length || 0}`;
  if (!state) {
    state = {
      seedVersion: bundledSeedVersion,
      series: importedCatalog.series || [],
      lessons: importedCatalog.lessons || [],
      readingProgress: {},
      favorites: {},
      maxPostId: importedCatalog.max_post_id || 0,
      lastSyncedAt: null,
      failedPosts: [],
    };
  } else if (state.seedVersion !== bundledSeedVersion) {
    const syncedOnly = (state.lessons || []).filter((l) => String(l.id).startsWith('tg-sync-'));
    state.seedVersion = bundledSeedVersion;
    state.series = importedCatalog.series || [];
    state.lessons = [...syncedOnly, ...(importedCatalog.lessons || [])];
    await persist();
  }
  return state;
}

async function persist() {
  if (!state) return;
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors on web preview
  }
}

export async function initLocalDatabase() {
  await ensureState();
  return true;
}

export async function dbGetAllSeries(categoryId = null) {
  const s = await ensureState();
  return categoryId ? s.series.filter((x) => x.category_id === categoryId) : s.series;
}

export async function dbGetSeriesLessons(seriesId) {
  const s = await ensureState();
  return s.lessons
    .filter((l) => l.series_id === seriesId)
    .sort((a, b) => (a.part ?? 999999) - (b.part ?? 999999));
}

export async function dbGetStandaloneByCategory(categoryId) {
  const s = await ensureState();
  return s.lessons
    .filter((l) => l.category_id === categoryId && !l.series_id)
    .sort((a, b) => (b.telegram_post_id || 0) - (a.telegram_post_id || 0));
}

export async function dbGetLatestLessons(limit = 30) {
  const s = await ensureState();
  return s.lessons.slice(0, limit);
}

export async function dbGetLessonById(lessonId) {
  const s = await ensureState();
  return s.lessons.find((l) => l.id === lessonId) || null;
}

export async function dbGetCategoryCounts() {
  const s = await ensureState();
  const map = {};
  for (const l of s.lessons) {
    map[l.category_id] = (map[l.category_id] || 0) + 1;
  }
  return map;
}

export async function dbSearchLessons(query, categoryId = null) {
  const s = await ensureState();
  const clean = (query || '').toLowerCase().trim();
  if (!clean) return [];
  return s.lessons
    .filter(
      (l) =>
        (!categoryId || l.category_id === categoryId) &&
        ((l.title || '').toLowerCase().includes(clean) ||
          (l.full_text || '').toLowerCase().includes(clean) ||
          (l.series_title || '').toLowerCase().includes(clean))
    )
    .slice(0, 120);
}

export async function dbSaveReadingProgress(lessonId, scrollRatio) {
  const s = await ensureState();
  const prev = s.readingProgress[lessonId]?.scroll_ratio || 0;
  s.readingProgress[lessonId] = {
    scroll_ratio: Math.max(prev, Math.min(1, Number(scrollRatio) || 0)),
    updated_at: Date.now(),
  };
  await persist();
}

export async function dbGetContinueReading(limit = 12) {
  const s = await ensureState();
  const entries = Object.entries(s.readingProgress)
    .sort((a, b) => b[1].updated_at - a[1].updated_at)
    .slice(0, limit);

  return entries
    .map(([id, meta]) => {
      const lesson = s.lessons.find((l) => l.id === id);
      return lesson ? { ...lesson, scroll_ratio: meta.scroll_ratio } : null;
    })
    .filter(Boolean);
}

export async function dbGetReadingProgressMap() {
  const s = await ensureState();
  const map = {};
  for (const [id, meta] of Object.entries(s.readingProgress)) {
    map[id] = meta.scroll_ratio;
  }
  return map;
}

export async function dbGetFavoriteLessons() {
  const s = await ensureState();
  return Object.entries(s.favorites)
    .sort((a, b) => b[1] - a[1])
    .map(([id]) => s.lessons.find((l) => l.id === id))
    .filter(Boolean);
}

export async function dbGetFavoriteIds() {
  const s = await ensureState();
  return Object.keys(s.favorites);
}

export async function dbToggleFavorite(lessonId) {
  const s = await ensureState();
  if (s.favorites[lessonId]) {
    delete s.favorites[lessonId];
    await persist();
    return false;
  }
  s.favorites[lessonId] = Date.now();
  await persist();
  return true;
}

export async function dbUpsertSyncedLessons(newLessons, maxPostId, failedList = []) {
  const s = await ensureState();
  const existingMap = new Map(s.lessons.map((l) => [l.id, l]));
  for (const l of newLessons) {
    existingMap.set(l.id, l);
  }
  s.lessons = [...existingMap.values()].sort(
    (a, b) => (b.telegram_post_id || 0) - (a.telegram_post_id || 0)
  );
  if (maxPostId) s.maxPostId = maxPostId;
  s.lastSyncedAt = Date.now();
  s.failedPosts = failedList;
  await persist();
}

export async function dbGetSyncState() {
  const s = await ensureState();
  return {
    maxPostId: s.maxPostId || 0,
    lastSyncedAt: s.lastSyncedAt,
    totalLessons: s.lessons.length,
    failedPosts: s.failedPosts || [],
  };
}
