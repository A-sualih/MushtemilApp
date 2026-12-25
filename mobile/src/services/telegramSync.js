import importedCatalog from '../api/importedCatalog.json';
import { dbGetSyncState } from '../db/database';

const HF_TREE_API =
  'https://huggingface.co/api/datasets/ahmedSualih/abunibras-audio/tree/main/files?limit=100';

/**
 * Checks connectivity against the live Hugging Face audio dataset instead of
 * pulling text-only posts from Telegram. All lessons in the app come strictly
 * from the Hugging Face dataset.
 */
export async function syncNewLessonsFromTelegram({ onProgress } = {}) {
  onProgress?.({
    isSyncing: true,
    fetchedCount: 0,
    totalEstimate: importedCatalog?.lessons?.length || 0,
    statusText: 'Checking Hugging Face audio library...',
  });

  try {
    const res = await fetch(HF_TREE_API);
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const state = await dbGetSyncState();
    return {
      addedCount: 0,
      failedPosts: [],
      statusText: `Up to date (${state.totalAudioLessons || state.totalLessons} Hugging Face audio lessons)`,
    };
  } catch {
    return {
      addedCount: 0,
      failedPosts: [],
      statusText: 'Offline — using saved Hugging Face catalog',
    };
  }
}
