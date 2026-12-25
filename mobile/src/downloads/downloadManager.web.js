export async function startLessonDownload() {
  throw new Error('WEB_DOWNLOAD_UNSUPPORTED');
}

export async function resumeLessonDownload() {
  throw new Error('WEB_DOWNLOAD_UNSUPPORTED');
}

export async function pauseLessonDownload() {}

export async function startSeriesDownload() {
  throw new Error('WEB_DOWNLOAD_UNSUPPORTED');
}

export async function cancelSeriesDownload() {}

export function isSeriesDownloading() {
  return false;
}

export async function deleteLessonDownload() {}

export async function deleteAllDownloads() {}

export function getDownloadedStorageStats() {
  return { count: 0, activeCount: 0, totalMb: 0 };
}
