import * as SQLite from 'expo-sqlite';
import importedCatalog from '../api/importedCatalog.json';

let dbPromise = null;
let initPromise = null;

async function getDb() {
  if (!dbPromise) {
    dbPromise = SQLite.openDatabaseAsync('mushtemil_offline.db');
  }
  return dbPromise;
}

export async function initLocalDatabase() {
  if (initPromise) return initPromise;

  initPromise = (async () => {
    const db = await getDb();

    await db.execAsync(`
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS series (
        id TEXT PRIMARY KEY NOT NULL,
        title_am TEXT NOT NULL,
        title_ar TEXT NOT NULL,
        category_id TEXT NOT NULL,
        author TEXT NOT NULL,
        book_author TEXT,
        total_parts INTEGER DEFAULT 0,
        is_completed INTEGER DEFAULT 1,
        description TEXT
      );
      CREATE TABLE IF NOT EXISTS lessons (
        id TEXT PRIMARY KEY NOT NULL,
        telegram_post_id INTEGER,
        telegram_url TEXT,
        series_id TEXT,
        series_title TEXT,
        category_id TEXT NOT NULL,
        category_name TEXT,
        part INTEGER,
        title TEXT NOT NULL,
        full_text TEXT NOT NULL,
        speaker TEXT NOT NULL,
        book_author TEXT,
        audio_url TEXT,
        duration_sec INTEGER DEFAULT 0,
        size_mb REAL DEFAULT 0,
        published_at TEXT
      );
      CREATE INDEX IF NOT EXISTS idx_lessons_category ON lessons(category_id);
      CREATE INDEX IF NOT EXISTS idx_lessons_series ON lessons(series_id, part);
      CREATE INDEX IF NOT EXISTS idx_lessons_post_id ON lessons(telegram_post_id DESC);
      CREATE TABLE IF NOT EXISTS reading_progress (
        lesson_id TEXT PRIMARY KEY NOT NULL,
        scroll_ratio REAL NOT NULL DEFAULT 0,
        updated_at INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS favorites (
        lesson_id TEXT PRIMARY KEY NOT NULL,
        created_at INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS sync_meta (
        key TEXT PRIMARY KEY NOT NULL,
        value TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS failed_posts (
        post_id TEXT PRIMARY KEY NOT NULL,
        reason TEXT NOT NULL,
        timestamp INTEGER NOT NULL
      );
    `);

    const metaRow = await db.getFirstAsync(
      "SELECT value FROM sync_meta WHERE key = 'seed_version'"
    );
    const bundledSeedVersion = `derse_v3:${importedCatalog?.lessons?.length || 0}`;

    if (!metaRow || metaRow.value !== bundledSeedVersion) {
      await db.withTransactionAsync(async () => {
        await db.runAsync('DELETE FROM series');
        await db.runAsync("DELETE FROM lessons WHERE id NOT LIKE 'tg-sync-%'");

        for (const s of importedCatalog.series || []) {
          await db.runAsync(
            `INSERT OR REPLACE INTO series
              (id, title_am, title_ar, category_id, author, book_author, total_parts, is_completed, description)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              s.id,
              s.title_am,
              s.title_ar,
              s.category_id,
              s.author,
              s.book_author || '',
              s.total_parts || 0,
              s.is_completed ? 1 : 0,
              s.description || '',
            ]
          );
        }

        for (const l of importedCatalog.lessons || []) {
          await db.runAsync(
            `INSERT OR REPLACE INTO lessons
              (id, telegram_post_id, telegram_url, series_id, series_title, category_id, category_name, part, title, full_text, speaker, book_author, audio_url, duration_sec, size_mb, published_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              l.id,
              l.telegram_post_id ?? null,
              l.telegram_url || '',
              l.series_id || null,
              l.series_title || null,
              l.category_id,
              l.category_name || '',
              l.part ?? null,
              l.title,
              l.full_text || l.title,
              l.speaker || 'ሸይኽ አቡ ኒብራስ ሙስጦፋ',
              l.book_author || '',
              l.audio_url || '',
              l.duration_sec || 0,
              l.size_mb || 0,
              l.published_at || '',
            ]
          );
        }

        await db.runAsync(
          "INSERT OR REPLACE INTO sync_meta (key, value) VALUES ('seed_version', ?)",
          [bundledSeedVersion]
        );
        if (importedCatalog.max_post_id) {
          await db.runAsync(
            "INSERT OR IGNORE INTO sync_meta (key, value) VALUES ('max_post_id', ?)",
            [String(importedCatalog.max_post_id)]
          );
        }
      });
    }

    return true;
  })();

  return initPromise;
}

export async function dbGetAllSeries(categoryId = null) {
  await initLocalDatabase();
  const db = await getDb();
  if (categoryId) {
    return db.getAllAsync('SELECT * FROM series WHERE category_id = ? ORDER BY total_parts DESC', [
      categoryId,
    ]);
  }
  return db.getAllAsync('SELECT * FROM series ORDER BY total_parts DESC');
}

export async function dbGetSeriesLessons(seriesId) {
  await initLocalDatabase();
  const db = await getDb();
  return db.getAllAsync(
    'SELECT * FROM lessons WHERE series_id = ? ORDER BY COALESCE(part, 999999) ASC, telegram_post_id ASC',
    [seriesId]
  );
}

export async function dbGetStandaloneByCategory(categoryId) {
  await initLocalDatabase();
  const db = await getDb();
  return db.getAllAsync(
    'SELECT * FROM lessons WHERE category_id = ? AND series_id IS NULL ORDER BY telegram_post_id DESC',
    [categoryId]
  );
}

export async function dbGetLatestLessons(limit = 30) {
  await initLocalDatabase();
  const db = await getDb();
  return db.getAllAsync(
    'SELECT * FROM lessons ORDER BY COALESCE(telegram_post_id, 0) DESC, published_at DESC LIMIT ?',
    [limit]
  );
}

export async function dbGetLessonById(lessonId) {
  await initLocalDatabase();
  const db = await getDb();
  return db.getFirstAsync('SELECT * FROM lessons WHERE id = ?', [lessonId]);
}

export async function dbGetCategoryCounts() {
  await initLocalDatabase();
  const db = await getDb();
  const rows = await db.getAllAsync(
    'SELECT category_id, COUNT(*) as cnt FROM lessons GROUP BY category_id'
  );
  const map = {};
  for (const r of rows) map[r.category_id] = r.cnt;
  return map;
}

export async function dbSearchLessons(query, categoryId = null) {
  await initLocalDatabase();
  const db = await getDb();
  const clean = (query || '').trim();
  if (!clean) return [];
  const like = `%${clean}%`;
  if (categoryId) {
    return db.getAllAsync(
      `SELECT * FROM lessons
       WHERE category_id = ? AND (title LIKE ? OR full_text LIKE ? OR series_title LIKE ?)
       ORDER BY COALESCE(telegram_post_id, 0) DESC LIMIT 120`,
      [categoryId, like, like, like]
    );
  }
  return db.getAllAsync(
    `SELECT * FROM lessons
     WHERE title LIKE ? OR full_text LIKE ? OR series_title LIKE ?
     ORDER BY COALESCE(telegram_post_id, 0) DESC LIMIT 120`,
    [like, like, like]
  );
}

export async function dbSaveReadingProgress(lessonId, scrollRatio) {
  await initLocalDatabase();
  const db = await getDb();
  const clamped = Math.max(0, Math.min(1, Number(scrollRatio) || 0));
  await db.runAsync(
    `INSERT INTO reading_progress (lesson_id, scroll_ratio, updated_at)
     VALUES (?, ?, ?)
     ON CONFLICT(lesson_id) DO UPDATE SET
       scroll_ratio = MAX(reading_progress.scroll_ratio, excluded.scroll_ratio),
       updated_at = excluded.updated_at`,
    [lessonId, clamped, Date.now()]
  );
}

export async function dbGetContinueReading(limit = 12) {
  await initLocalDatabase();
  const db = await getDb();
  return db.getAllAsync(
    `SELECT l.*, rp.scroll_ratio, rp.updated_at as read_updated_at
     FROM reading_progress rp
     JOIN lessons l ON l.id = rp.lesson_id
     ORDER BY rp.updated_at DESC
     LIMIT ?`,
    [limit]
  );
}

export async function dbGetReadingProgressMap() {
  await initLocalDatabase();
  const db = await getDb();
  const rows = await db.getAllAsync('SELECT lesson_id, scroll_ratio FROM reading_progress');
  const map = {};
  for (const r of rows) map[r.lesson_id] = r.scroll_ratio;
  return map;
}

export async function dbGetFavoriteLessons() {
  await initLocalDatabase();
  const db = await getDb();
  return db.getAllAsync(
    `SELECT l.*, f.created_at as favorited_at
     FROM favorites f
     JOIN lessons l ON l.id = f.lesson_id
     ORDER BY f.created_at DESC`
  );
}

export async function dbGetFavoriteIds() {
  await initLocalDatabase();
  const db = await getDb();
  const rows = await db.getAllAsync('SELECT lesson_id FROM favorites');
  return rows.map((r) => r.lesson_id);
}

export async function dbToggleFavorite(lessonId) {
  await initLocalDatabase();
  const db = await getDb();
  const existing = await db.getFirstAsync('SELECT lesson_id FROM favorites WHERE lesson_id = ?', [
    lessonId,
  ]);
  if (existing) {
    await db.runAsync('DELETE FROM favorites WHERE lesson_id = ?', [lessonId]);
    return false;
  }
  await db.runAsync('INSERT INTO favorites (lesson_id, created_at) VALUES (?, ?)', [
    lessonId,
    Date.now(),
  ]);
  return true;
}

export async function dbUpsertSyncedLessons(newLessons, maxPostId, failedList = []) {
  await initLocalDatabase();
  const db = await getDb();
  await db.withTransactionAsync(async () => {
    for (const l of newLessons) {
      await db.runAsync(
        `INSERT OR REPLACE INTO lessons
          (id, telegram_post_id, telegram_url, series_id, series_title, category_id, category_name, part, title, full_text, speaker, book_author, audio_url, duration_sec, size_mb, published_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          l.id,
          l.telegram_post_id ?? null,
          l.telegram_url || '',
          l.series_id || null,
          l.series_title || null,
          l.category_id,
          l.category_name || '',
          l.part ?? null,
          l.title,
          l.full_text || l.title,
          l.speaker || 'ሸይኽ አቡ ኒብራስ ሙስጦፋ',
          l.book_author || '',
          l.audio_url || '',
          l.duration_sec || 0,
          l.size_mb || 0,
          l.published_at || '',
        ]
      );
    }
    if (maxPostId) {
      await db.runAsync(
        "INSERT OR REPLACE INTO sync_meta (key, value) VALUES ('max_post_id', ?)",
        [String(maxPostId)]
      );
    }
    await db.runAsync(
      "INSERT OR REPLACE INTO sync_meta (key, value) VALUES ('last_synced_at', ?)",
      [String(Date.now())]
    );
    await db.runAsync('DELETE FROM failed_posts');
    for (const f of failedList) {
      await db.runAsync(
        'INSERT OR REPLACE INTO failed_posts (post_id, reason, timestamp) VALUES (?, ?, ?)',
        [String(f.post_id), String(f.reason), Date.now()]
      );
    }
  });
}

export async function dbGetSyncState() {
  await initLocalDatabase();
  const db = await getDb();
  const maxRow = await db.getFirstAsync("SELECT value FROM sync_meta WHERE key = 'max_post_id'");
  const lastRow = await db.getFirstAsync(
    "SELECT value FROM sync_meta WHERE key = 'last_synced_at'"
  );
  const countRow = await db.getFirstAsync('SELECT COUNT(*) as cnt FROM lessons');
  const failed = await db.getAllAsync('SELECT * FROM failed_posts ORDER BY timestamp DESC');
  return {
    maxPostId: maxRow ? Number(maxRow.value) : importedCatalog.max_post_id || 0,
    lastSyncedAt: lastRow ? Number(lastRow.value) : null,
    totalLessons: countRow?.cnt || 0,
    failedPosts: failed,
  };
}
