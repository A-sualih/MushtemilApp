import * as FileSystem from 'expo-file-system/legacy';
import NetInfo from '@react-native-community/netinfo';
import { useAppStore } from '../store/useAppStore';

const DOWNLOAD_DIR = `${FileSystem.documentDirectory}lessons/`;
const activeTasks = new Map();
const seriesQueueState = new Map(); // seriesId -> { cancelled: boolean, running: boolean }

const MAX_CONCURRENT_DOWNLOADS = 2;

function inferAudioExtension(url = '') {
  const clean = String(url).split('?')[0].split('#')[0];
  const match = clean.match(/\.(mp3|m4a|aac|ogg|opus|wav|flac|amr)$/i);
  return match ? match[1].toLowerCase() : 'mp3';
}

function getLessonFileUri(lesson) {
  const ext = inferAudioExtension(lesson.audio_url);
  return `${DOWNLOAD_DIR}${lesson.id}.${ext}`;
}

async function ensureDownloadDirectory() {
  const dirInfo = await FileSystem.getInfoAsync(DOWNLOAD_DIR);
  if (!dirInfo.exists) {
    await FileSystem.makeDirectoryAsync(DOWNLOAD_DIR, { intermediates: true });
  }
}

async function checkWifiPolicy() {
  const { wifiOnlyDownloads } = useAppStore.getState();
  if (!wifiOnlyDownloads) return;
  const netState = await NetInfo.fetch();
  if (!netState.isConnected) {
    throw new Error('OFFLINE');
  }
  if (netState.type !== 'wifi') {
    throw new Error('WIFI_ONLY_REQUIRED');
  }
}

function createThrottledProgressHandler(lessonId) {
  let lastReportedPct = -1;
  let lastWrittenBytes = 0;

  return (downloadProgress) => {
    const written = downloadProgress.totalBytesWritten || 0;
    const expected = downloadProgress.totalBytesExpectedToWrite || 0;
    lastWrittenBytes = written;
    if (expected <= 0) return;

    const pct = Math.min(100, Math.round((written / expected) * 100));
    if (pct !== 100 && pct - lastReportedPct < 2) return;
    lastReportedPct = pct;

    useAppStore.getState().upsertDownload(lessonId, {
      progress: pct,
      sizeMb: Number((expected / (1024 * 1024)).toFixed(2)),
      bytesWritten: lastWrittenBytes,
    });
  };
}

export async function startLessonDownload(lesson) {
  if (!lesson?.audio_url) {
    throw new Error('NO_AUDIO_URL');
  }

  const existing = useAppStore.getState().downloads[lesson.id];
  if (existing?.status === 'completed' && existing.localUri) {
    const info = await FileSystem.getInfoAsync(existing.localUri);
    if (info.exists) {
      return { uri: existing.localUri };
    }
  }

  if (existing?.status === 'paused' && existing.resumeData) {
    return resumeLessonDownload(lesson.id);
  }

  if (activeTasks.has(lesson.id)) {
    return null;
  }

  await checkWifiPolicy();
  await ensureDownloadDirectory();

  const fileUri = getLessonFileUri(lesson);
  const { upsertDownload } = useAppStore.getState();

  upsertDownload(lesson.id, {
    lesson,
    localUri: fileUri,
    sizeMb: lesson.size_mb || 0,
    status: 'downloading',
    progress: 0,
    error: null,
  });

  const downloadResumable = FileSystem.createDownloadResumable(
    lesson.audio_url,
    fileUri,
    {},
    createThrottledProgressHandler(lesson.id)
  );

  activeTasks.set(lesson.id, downloadResumable);

  try {
    const result = await downloadResumable.downloadAsync();
    activeTasks.delete(lesson.id);

    if (!result?.uri) {
      return null;
    }

    if (result.status && (result.status < 200 || result.status >= 300)) {
      await FileSystem.deleteAsync(result.uri, { idempotent: true });
      useAppStore.getState().upsertDownload(lesson.id, {
        status: 'error',
        progress: 0,
        error: `HTTP_${result.status}`,
      });
      throw new Error(`HTTP_${result.status}`);
    }

    const fileInfo = await FileSystem.getInfoAsync(result.uri);
    const actualSizeMb =
      fileInfo.exists && fileInfo.size
        ? Number((fileInfo.size / (1024 * 1024)).toFixed(2))
        : lesson.size_mb || 0;

    useAppStore.getState().upsertDownload(lesson.id, {
      lesson,
      localUri: result.uri,
      sizeMb: actualSizeMb,
      status: 'completed',
      progress: 100,
      resumeData: null,
      error: null,
      downloadedAt: Date.now(),
    });
    return result;
  } catch (error) {
    activeTasks.delete(lesson.id);
    const current = useAppStore.getState().downloads[lesson.id];
    if (current?.status !== 'paused' && current?.status !== 'error') {
      let resumeData = null;
      try {
        resumeData = downloadResumable.savable()?.resumeData || null;
      } catch {
        resumeData = null;
      }
      useAppStore.getState().upsertDownload(lesson.id, {
        status: resumeData ? 'paused' : 'error',
        resumeData,
        error: error?.message || 'DOWNLOAD_FAILED',
      });
    }
    throw error;
  }
}

export async function resumeLessonDownload(lessonId) {
  const record = useAppStore.getState().downloads[lessonId];
  if (!record?.lesson?.audio_url) {
    throw new Error('NO_AUDIO_URL');
  }
  if (activeTasks.has(lessonId)) return null;

  await checkWifiPolicy();
  await ensureDownloadDirectory();

  const fileUri = record.localUri || getLessonFileUri(record.lesson);
  useAppStore.getState().upsertDownload(lessonId, {
    status: 'downloading',
    error: null,
  });

  const downloadResumable = FileSystem.createDownloadResumable(
    record.lesson.audio_url,
    fileUri,
    {},
    createThrottledProgressHandler(lessonId),
    record.resumeData || undefined
  );

  activeTasks.set(lessonId, downloadResumable);

  try {
    const result = await downloadResumable.resumeAsync();
    activeTasks.delete(lessonId);

    if (!result?.uri) return null;

    if (result.status && (result.status < 200 || result.status >= 300)) {
      await FileSystem.deleteAsync(result.uri, { idempotent: true });
      useAppStore.getState().upsertDownload(lessonId, {
        status: 'error',
        progress: 0,
        resumeData: null,
        error: `HTTP_${result.status}`,
      });
      throw new Error(`HTTP_${result.status}`);
    }

    const fileInfo = await FileSystem.getInfoAsync(result.uri);
    const actualSizeMb =
      fileInfo.exists && fileInfo.size
        ? Number((fileInfo.size / (1024 * 1024)).toFixed(2))
        : record.sizeMb || 0;

    useAppStore.getState().upsertDownload(lessonId, {
      localUri: result.uri,
      sizeMb: actualSizeMb,
      status: 'completed',
      progress: 100,
      resumeData: null,
      error: null,
      downloadedAt: Date.now(),
    });
    return result;
  } catch (error) {
    activeTasks.delete(lessonId);
    let resumeData = record.resumeData || null;
    try {
      resumeData = downloadResumable.savable()?.resumeData || resumeData;
    } catch {
      // ignore savable error
    }
    useAppStore.getState().upsertDownload(lessonId, {
      status: resumeData ? 'paused' : 'error',
      resumeData,
      error: error?.message || 'DOWNLOAD_FAILED',
    });
    throw error;
  }
}

export async function pauseLessonDownload(lessonId) {
  const task = activeTasks.get(lessonId);
  if (!task) return;
  activeTasks.delete(lessonId);
  try {
    const saved = await task.pauseAsync();
    useAppStore.getState().upsertDownload(lessonId, {
      status: 'paused',
      resumeData: saved?.resumeData || null,
    });
  } catch {
    useAppStore.getState().upsertDownload(lessonId, {
      status: 'paused',
    });
  }
}

export async function startSeriesDownload(seriesId, lessons = [], onProgress) {
  const downloadable = lessons.filter((l) => {
    if (!l?.audio_url) return false;
    const rec = useAppStore.getState().downloads[l.id];
    return rec?.status !== 'completed';
  });

  if (downloadable.length === 0) {
    return { completed: 0, failed: 0, cancelled: false };
  }

  await checkWifiPolicy();

  const state = { cancelled: false, running: true };
  seriesQueueState.set(seriesId, state);

  let cursor = 0;
  let completed = 0;
  let failed = 0;

  async function worker() {
    while (!state.cancelled) {
      const idx = cursor++;
      if (idx >= downloadable.length) break;
      const lesson = downloadable[idx];
      try {
        await startLessonDownload(lesson);
        completed++;
      } catch (err) {
        if (err?.message === 'WIFI_ONLY_REQUIRED' || err?.message === 'OFFLINE') {
          state.cancelled = true;
          throw err;
        }
        failed++;
      } finally {
        onProgress?.({ completed, failed, total: downloadable.length });
      }
    }
  }

  try {
    const workers = Array.from(
      { length: Math.min(MAX_CONCURRENT_DOWNLOADS, downloadable.length) },
      () => worker()
    );
    await Promise.all(workers);
    return { completed, failed, cancelled: state.cancelled };
  } finally {
    seriesQueueState.delete(seriesId);
  }
}

export async function cancelSeriesDownload(seriesId, lessons = []) {
  const state = seriesQueueState.get(seriesId);
  if (state) {
    state.cancelled = true;
  }
  await Promise.all(
    lessons.map((l) => (activeTasks.has(l.id) ? pauseLessonDownload(l.id) : Promise.resolve()))
  );
}

export function isSeriesDownloading(seriesId) {
  return Boolean(seriesQueueState.get(seriesId)?.running);
}

export async function deleteLessonDownload(lessonId) {
  if (activeTasks.has(lessonId)) {
    await pauseLessonDownload(lessonId);
  }
  const record = useAppStore.getState().downloads[lessonId];
  if (record?.localUri) {
    await FileSystem.deleteAsync(record.localUri, { idempotent: true });
  }
  useAppStore.getState().removeDownloadRecord(lessonId);
}

export async function deleteAllDownloads() {
  for (const [seriesId, st] of seriesQueueState.entries()) {
    st.cancelled = true;
    seriesQueueState.delete(seriesId);
  }
  for (const lessonId of [...activeTasks.keys()]) {
    await pauseLessonDownload(lessonId);
  }
  await FileSystem.deleteAsync(DOWNLOAD_DIR, { idempotent: true });
  useAppStore.getState().clearDownloadRecords();
}

export function getDownloadedStorageStats(downloadsMap) {
  const downloads = downloadsMap || useAppStore.getState().downloads || {};
  let count = 0;
  let totalMb = 0;
  let activeCount = 0;

  for (const rec of Object.values(downloads)) {
    if (rec?.status === 'completed') {
      count++;
      totalMb += Number(rec.sizeMb) || Number(rec.lesson?.size_mb) || 0;
    } else if (rec?.status === 'downloading') {
      activeCount++;
    }
  }

  return {
    count,
    activeCount,
    totalMb: Number(totalMb.toFixed(1)),
  };
}
