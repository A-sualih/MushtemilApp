import AsyncStorage from '@react-native-async-storage/async-storage';
import importedCatalog from '../api/importedCatalog.json';

// Only persist compact user state (NOT the multi-MB bundled catalog) to stay well under web's 5 MB localStorage cap.
const USER_STATE_KEY = 'mushtemil_web_user_state_v2';

let userState = null;
let mergedLessonsCache = null;

function buildMergedLessons(syncedLessons = []) {
  const byId = new Map();
  for (const l of importedCatalog.lessons || []) {
    byId.set(l.id, l);
  }
  for (const l of syncedLessons) {
    byId.set(l.id, l);
  }
  return [...byId.values()].sort(
    (a, b) => (b.telegram_post_id || 0) - (a.telegram_post_id || 0)
  );
}

async function ensureState() {
  if (userState) return userState;

  let loaded = null;
  try {
    const raw = await AsyncStorage.getItem(USER_STATE_KEY);
    if (raw) {
      loaded = JSON.parse(raw);
    }
  } catch {
    // ignore storage read error
  }

  userState = {
    syncedLessons: Array.isArray(loaded?.syncedLessons) ? loaded.syncedLessons : [],
    readingProgress: loaded?.readingProgress || {},
    favorites: loaded?.favorites || {},
    maxPostId: loaded?.maxPostId || importedCatalog.max_post_id || 0,
    lastSyncedAt: loaded?.lastSyncedAt || null,
    failedPosts: Array.isArray(loaded?.failedPosts) ? loaded.failedPosts : [],
  };

  mergedLessonsCache = buildMergedLessons(userState.syncedLessons);
  return userState;
}

async function persist() {
  if (!userState) return;
  try {
    await AsyncStorage.setItem(USER_STATE_KEY, JSON.stringify(userState));
  } catch {
    // ignore storage quota errors on web preview
  }
}

export async function initLocalDatabase() {
  await ensureState();
  return true;
}

export async function dbGetAllSeries(categoryId = null) {
  await ensureState();
  const series = importedCatalog.series || [];
  return categoryId ? series.filter((x) => x.category_id === categoryId) : series;
}

export async function dbGetSeriesLessons(seriesId) {
  await ensureState();
  return mergedLessonsCache
    .filter((l) => l.series_id === seriesId)
    .sort((a, b) => (a.part ?? 999999) - (b.part ?? 999999));
}

export async function dbGetStandaloneByCategory(categoryId, limit = 40, offset = 0) {
  await ensureState();
  return mergedLessonsCache
    .filter((l) => l.category_id === categoryId && !l.series_id)
    .slice(offset, offset + limit);
}

export async function dbGetStandaloneCount(categoryId) {
  await ensureState();
  return mergedLessonsCache.filter((l) => l.category_id === categoryId && !l.series_id).length;
}

export async function dbGetLatestLessons(limit = 30, offset = 0) {
  await ensureState();
  return mergedLessonsCache.slice(offset, offset + limit);
}

export async function dbGetLessonById(lessonId) {
  await ensureState();
  return mergedLessonsCache.find((l) => l.id === lessonId) || null;
}

export async function dbGetCategoryCounts() {
  await ensureState();
  const map = {};
  for (const l of mergedLessonsCache) {
    map[l.category_id] = (map[l.category_id] || 0) + 1;
  }
  return map;
}

export async function dbSearchLessons(query, categoryId = null) {
  await ensureState();
  const clean = (query || '').toLowerCase().trim();
  if (!clean) return [];
  const results = [];
  for (const l of mergedLessonsCache) {
    if (categoryId && l.category_id !== categoryId) continue;
    if (
      (l.title || '').toLowerCase().includes(clean) ||
      (l.full_text || '').toLowerCase().includes(clean) ||
      (l.series_title || '').toLowerCase().includes(clean)
    ) {
      results.push(l);
      if (results.length >= 120) break;
    }
  }
  return results;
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
      const lesson = mergedLessonsCache.find((l) => l.id === id);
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
    .map(([id]) => mergedLessonsCache.find((l) => l.id === id))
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
  const map = new Map(s.syncedLessons.map((l) => [l.id, l]));
  for (const l of newLessons || []) {
    map.set(l.id, l);
  }
  s.syncedLessons = [...map.values()];
  mergedLessonsCache = buildMergedLessons(s.syncedLessons);
  if (maxPostId) s.maxPostId = maxPostId;
  s.lastSyncedAt = Date.now();
  s.failedPosts = failedList;
  await persist();
}

export async function dbGetSyncState() {
  const s = await ensureState();
  let audioCount = 0;
  for (const l of mergedLessonsCache) {
    if (l.audio_url) audioCount++;
  }
  return {
    maxPostId: s.maxPostId || 0,
    lastSyncedAt: s.lastSyncedAt,
    totalLessons: mergedLessonsCache.length,
    totalAudioLessons: audioCount,
    failedPosts: s.failedPosts || [],
  };
}
