import { Alert, Platform } from 'react-native';
import {
  deleteLessonDownload,
  pauseLessonDownload,
  resumeLessonDownload,
  startLessonDownload,
} from './downloadManager';
import { useAppStore } from '../store/useAppStore';

export function showDownloadErrorAlert(error) {
  const code = error?.message || '';
  if (code === 'WIFI_ONLY_REQUIRED') {
    Alert.alert(
      'Wi-Fi Required',
      'Your Settings are set to download over Wi-Fi only. Connect to Wi-Fi or turn off "Wi-Fi only downloads" in Settings.'
    );
    return;
  }
  if (code === 'OFFLINE') {
    Alert.alert('No Connection', 'Connect to the internet to download this audio lesson.');
    return;
  }
  if (code === 'WEB_DOWNLOAD_UNSUPPORTED' || Platform.OS === 'web') {
    Alert.alert(
      'Mobile Only',
      'Offline file downloads are supported in the Android and iOS app. On web, tap Play to stream directly.'
    );
    return;
  }
  if (code === 'NO_AUDIO_URL') {
    Alert.alert('Audio Unavailable', 'This lesson does not have a direct audio link yet.');
    return;
  }
  Alert.alert('Download Failed', 'Could not download this audio file right now. Please try again.');
}

/**
 * Smart tap handler for lesson download button:
 * - none/error -> start download
 * - downloading -> pause download
 * - paused -> resume download (or offer delete)
 * - completed -> confirm delete offline copy
 */
export async function handleLessonDownloadTap(lesson) {
  if (!lesson?.id) return;
  const record = useAppStore.getState().downloads[lesson.id];

  if (record?.status === 'completed') {
    const sizeText = record.sizeMb ? ` (${record.sizeMb} MB)` : '';
    Alert.alert(
      'Saved Offline',
      `Remove the offline audio copy${sizeText} from this device?`,
      [
        { text: 'Keep', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () => {
            deleteLessonDownload(lesson.id).catch(() => {});
          },
        },
      ]
    );
    return;
  }

  if (record?.status === 'downloading') {
    await pauseLessonDownload(lesson.id);
    return;
  }

  if (record?.status === 'paused') {
    try {
      await resumeLessonDownload(lesson.id);
    } catch (err) {
      showDownloadErrorAlert(err);
    }
    return;
  }

  try {
    await startLessonDownload(lesson);
  } catch (err) {
    showDownloadErrorAlert(err);
  }
}
