import {
  dbGetAllSeries,
  dbGetCategoryCounts,
  dbGetContinueReading,
  dbGetFavoriteLessons,
  dbGetLatestLessons,
  dbGetLessonById,
  dbGetReadingProgressMap,
  dbGetSeriesLessons,
  dbGetStandaloneByCategory,
  dbSearchLessons,
} from '../db/database';
import { MOCK_CATEGORIES, MOCK_NEWS, MOCK_SCHEDULE } from './mockData';

export async function fetchCategories() {
  const [counts, series] = await Promise.all([dbGetCategoryCounts(), dbGetAllSeries()]);
  return MOCK_CATEGORIES.map((cat) => ({
    ...cat,
    item_count: counts[cat.id] || 0,
    series_count: series.filter((s) => s.category_id === cat.id).length,
  }));
}

export async function fetchSeries(categoryId = null) {
  return dbGetAllSeries(categoryId);
}

export async function fetchSeriesLessons(seriesId) {
  return dbGetSeriesLessons(seriesId);
}

export async function fetchLatestLessons(limit = 30) {
  return dbGetLatestLessons(limit);
}

export async function fetchLessonById(lessonId) {
  return dbGetLessonById(lessonId);
}

export async function fetchCategoryContent(categoryId) {
  const [series, lessons] = await Promise.all([
    dbGetAllSeries(categoryId),
    dbGetStandaloneByCategory(categoryId),
  ]);
  return {
    subcategories: MOCK_CATEGORIES.filter((c) => c.parent_id === categoryId),
    series,
    lessons,
  };
}

export async function fetchContinueReading() {
  return dbGetContinueReading(12);
}

export async function fetchReadingProgressMap() {
  return dbGetReadingProgressMap();
}

export async function fetchFavorites() {
  return dbGetFavoriteLessons();
}

export async function searchCatalog(queryText, categoryId = null) {
  const lessons = await dbSearchLessons(queryText, categoryId);
  const allSeries = await dbGetAllSeries(categoryId);
  const q = (queryText || '').toLowerCase().trim();
  const series = q
    ? allSeries.filter(
        (s) =>
          (s.title_am || '').toLowerCase().includes(q) ||
          (s.title_ar || '').toLowerCase().includes(q) ||
          (s.author || '').toLowerCase().includes(q)
      )
    : allSeries;

  return { series, lessons, news: MOCK_NEWS, fatwas: [] };
}

export async function fetchNews() {
  return MOCK_NEWS;
}

export async function fetchSchedule() {
  return MOCK_SCHEDULE;
}
