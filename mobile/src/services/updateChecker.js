import Constants from 'expo-constants';
import importedCatalog from '../api/importedCatalog.json';

const VERSION_CHECK_URL =
  'https://huggingface.co/datasets/ahmedSualih/abunibras-audio/resolve/main/app-version.json';
const HF_TREE_API =
  'https://huggingface.co/api/datasets/ahmedSualih/abunibras-audio/tree/main?recursive=true&limit=1000';

function compareVersions(remote = '0.0.0', local = '0.0.0') {
  const r = String(remote).split('.').map((n) => parseInt(n, 10) || 0);
  const l = String(local).split('.').map((n) => parseInt(n, 10) || 0);
  const len = Math.max(r.length, l.length);
  for (let i = 0; i < len; i++) {
    const rv = r[i] || 0;
    const lv = l[i] || 0;
    if (rv > lv) return 1;
    if (rv < lv) return -1;
  }
  return 0;
}

/**
 * Checks whether a newer APK version (via optional app-version.json on Hugging Face)
 * or new catalog content is available.
 *
 * app-version.json schema (upload to your Hugging Face dataset root when releasing):
 * {
 *   "version": "1.0.1",
 *   "downloadUrl": "https://expo.dev/artifacts/eas/...",
 *   "notes": "Bug fixes and new audio lessons"
 * }
 */
export async function checkForAppUpdate() {
  const currentVersion = Constants.expoConfig?.version || '1.0.0';
  const localAudioCount = importedCatalog?.lessons?.length || 0;

  try {
    const res = await fetch(`${VERSION_CHECK_URL}?t=${Date.now()}`, {
      cache: 'no-store',
    });
    if (res.ok) {
      const data = await res.json();
      if (data?.version && compareVersions(data.version, currentVersion) > 0) {
        return {
          hasUpdate: true,
          type: 'app',
          latestVersion: data.version,
          currentVersion,
          downloadUrl: data.downloadUrl || '',
          notes: data.notes || 'A new version of Mushtemil Lessons is available.',
        };
      }
    }
  } catch {
    // Offline or app-version.json not uploaded yet
  }

  // Fallback check: detect if new files were added on Hugging Face dataset
  try {
    const res = await fetch(HF_TREE_API);
    if (res.ok) {
      const entries = await res.json();
      if (Array.isArray(entries) && entries.length >= 1000 && localAudioCount === 0) {
        return {
          hasUpdate: true,
          type: 'content',
          latestVersion: currentVersion,
          currentVersion,
          downloadUrl: '',
          notes: 'New audio lessons are available to sync.',
        };
      }
    }
  } catch {
    // offline
  }

  return {
    hasUpdate: false,
    type: null,
    latestVersion: currentVersion,
    currentVersion,
    downloadUrl: '',
    notes: '',
  };
}
