import * as FileSystem from 'expo-file-system/legacy';
import NetInfo from '@react-native-community/netinfo';
import { useAppStore } from '../store/useAppStore';

const DOWNLOAD_DIR = `${FileSystem.documentDirectory}lessons/`;
const activeTasks = new Map();

async function ensureDownloadDirectory() {
  const dirInfo = await FileSystem.getInfoAsync(DOWNLOAD_DIR);
  if (!dirInfo.exists) {
    await FileSystem.makeDirectoryAsync(DOWNLOAD_DIR, { intermediates: true });
  }
}

export async function startLessonDownload(lesson) {
  if (!lesson?.audio_url) {
    throw new Error('NO_AUDIO_URL');
  }
  const { wifiOnlyDownloads, upsertDownload } = useAppStore.getState();

  if (wifiOnlyDownloads) {
    const netState = await NetInfo.fetch();
    if (netState.type !== 'wifi') {
      throw new Error('WIFI_ONLY_REQUIRED');
    }
  }

  await ensureDownloadDirectory();
  const fileUri = `${DOWNLOAD_DIR}${lesson.id}.mp3`;

  upsertDownload(lesson.id, {
    lesson,
    localUri: fileUri,
    sizeMb: lesson.size_mb || 0,
    status: 'downloading',
    progress: 0,
  });

  const downloadResumable = FileSystem.createDownloadResumable(
    lesson.audio_url,
    fileUri,
    {},
    (downloadProgress) => {
      const ratio =
        downloadProgress.totalBytesExpectedToWrite > 0
          ? downloadProgress.totalBytesWritten / downloadProgress.totalBytesExpectedToWrite
          : 0;
      useAppStore.getState().upsertDownload(lesson.id, {
        progress: Math.round(ratio * 100),
      });
    }
  );

  activeTasks.set(lesson.id, downloadResumable);

  try {
    const result = await downloadResumable.downloadAsync();
    activeTasks.delete(lesson.id);
    if (result?.uri) {
      useAppStore.getState().upsertDownload(lesson.id, {
        localUri: result.uri,
        status: 'completed',
        progress: 100,
      });
    }
    return result;
  } catch (error) {
    activeTasks.delete(lesson.id);
    const snapshot = downloadResumable.savable();
    useAppStore.getState().upsertDownload(lesson.id, {
      status: 'paused',
      resumeData: snapshot.resumeData || null,
    });
    throw error;
  }
}

export async function pauseLessonDownload(lessonId) {
  const task = activeTasks.get(lessonId);
  if (!task) return;
  const saved = await task.pauseAsync();
  activeTasks.delete(lessonId);
  useAppStore.getState().upsertDownload(lessonId, {
    status: 'paused',
    resumeData: saved.resumeData || null,
  });
}

export async function deleteLessonDownload(lessonId) {
  const record = useAppStore.getState().downloads[lessonId];
  if (record?.localUri) {
    await FileSystem.deleteAsync(record.localUri, { idempotent: true });
  }
  useAppStore.getState().removeDownloadRecord(lessonId);
}

export async function deleteAllDownloads() {
  await FileSystem.deleteAsync(DOWNLOAD_DIR, { idempotent: true });
  useAppStore.getState().clearDownloadRecords();
}
