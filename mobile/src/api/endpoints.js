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
  dbGetStandaloneCount,
  dbSearchLessons,
} from '../db/database';
import { MOCK_CATEGORIES, MOCK_PDFS } from './mockData';

export async function fetchCategories() {
  const [counts, series] = await Promise.all([dbGetCategoryCounts(), dbGetAllSeries()]);
  return MOCK_CATEGORIES.map((cat) => ({
    ...cat,
    item_count: counts[cat.id] || 0,
    series_count: series.filter((s) => s.category_id === cat.id).length,
    pdf_count: MOCK_PDFS.filter((p) => p.category_id === cat.id).length,
  })).filter((cat) => cat.item_count > 0 || cat.series_count > 0);
}

export async function fetchPdfs(categoryId = null) {
  return categoryId ? MOCK_PDFS.filter((p) => p.category_id === categoryId) : MOCK_PDFS;
}

export async function fetchSeriesPdfs(seriesId) {
  return seriesId ? MOCK_PDFS.filter((p) => p.series_id === seriesId) : [];
}

export async function fetchSeries(categoryId = null) {
  return dbGetAllSeries(categoryId);
}

export async function fetchSeriesLessons(seriesId) {
  return dbGetSeriesLessons(seriesId);
}

export async function fetchLatestLessons(limit = 30, offset = 0) {
  return dbGetLatestLessons(limit, offset);
}

export async function fetchLessonById(lessonId) {
  return dbGetLessonById(lessonId);
}

export async function fetchCategoryContent(categoryId, limit = 40, offset = 0) {
  const [series, lessons, totalStandalone] = await Promise.all([
    dbGetAllSeries(categoryId),
    dbGetStandaloneByCategory(categoryId, limit, offset),
    dbGetStandaloneCount(categoryId),
  ]);
  return {
    subcategories: MOCK_CATEGORIES.filter((c) => c.parent_id === categoryId),
    series,
    lessons,
    pdfs: MOCK_PDFS.filter((p) => p.category_id === categoryId),
    totalStandalone,
  };
}

export async function fetchStandalonePage(categoryId, limit = 40, offset = 0) {
  return dbGetStandaloneByCategory(categoryId, limit, offset);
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

  return { series, lessons };
}
