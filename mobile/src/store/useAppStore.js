import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { storageAdapter } from './storage';

export const useAppStore = create(
  persist(
    (set, get) => ({
      language: 'am',
      hasSelectedLanguage: false,
      theme: 'light',
      colorStyle: 'emerald',
      fontStyle: 'manuscript',
      fontScale: 1.0,
      playbackSpeed: 1.0,
      wifiOnlyDownloads: true,
      autoSyncEnabled: true,
      notificationTopics: {
        lessons: true,
        news: true,
        fatwa: true,
        khutbah: true,
        announcements: true,
      },
      positions: {},
      downloads: {},
      favoriteLessonIds: [],
      favoriteSeriesIds: [],
      recentlyPlayed: [],
      currentTrack: null,
      isPlaying: false,

      // Live non-persisted sync UI state
      syncStatus: {
        isSyncing: false,
        fetchedCount: 0,
        totalEstimate: 0,
        statusText: '',
        failedPosts: [],
        lastSyncedAt: null,
      },

      setLanguage: (language) => set({ language, hasSelectedLanguage: true }),
      setTheme: (theme) => set({ theme }),
      setColorStyle: (colorStyle) => set({ colorStyle }),
      setFontStyle: (fontStyle) => set({ fontStyle }),
      setFontScale: (fontScale) => set({ fontScale }),
      setPlaybackSpeed: (playbackSpeed) => set({ playbackSpeed }),
      setWifiOnlyDownloads: (wifiOnlyDownloads) => set({ wifiOnlyDownloads }),
      setAutoSyncEnabled: (autoSyncEnabled) => set({ autoSyncEnabled }),
      setSyncStatus: (patch) =>
        set((state) => ({ syncStatus: { ...state.syncStatus, ...patch } })),

      toggleNotificationTopic: (topic) =>
        set((state) => ({
          notificationTopics: {
            ...state.notificationTopics,
            [topic]: !state.notificationTopics[topic],
          },
        })),

      savePosition: (lessonId, positionSec, durationSec) => {
        const completed = durationSec > 0 && positionSec / durationSec >= 0.95;
        set((state) => ({
          positions: {
            ...state.positions,
            [lessonId]: {
              positionSec,
              durationSec,
              completed: state.positions[lessonId]?.completed || completed,
              updatedAt: Date.now(),
            },
          },
        }));
      },

      setCurrentTrack: (track) => {
        if (!track) {
          set({ currentTrack: null, isPlaying: false });
          return;
        }
        const prev = get().recentlyPlayed.filter((item) => item.id !== track.id);
        set({
          currentTrack: track,
          recentlyPlayed: [track, ...prev].slice(0, 30),
        });
      },

      setIsPlaying: (isPlaying) => set({ isPlaying }),

      setFavoriteLessonIds: (favoriteLessonIds) => set({ favoriteLessonIds }),

      toggleFavoriteLesson: (lessonId) =>
        set((state) => ({
          favoriteLessonIds: state.favoriteLessonIds.includes(lessonId)
            ? state.favoriteLessonIds.filter((id) => id !== lessonId)
            : [lessonId, ...state.favoriteLessonIds],
        })),

      toggleFavoriteSeries: (seriesId) =>
        set((state) => ({
          favoriteSeriesIds: state.favoriteSeriesIds.includes(seriesId)
            ? state.favoriteSeriesIds.filter((id) => id !== seriesId)
            : [seriesId, ...state.favoriteSeriesIds],
        })),

      upsertDownload: (lessonId, patch) =>
        set((state) => ({
          downloads: {
            ...state.downloads,
            [lessonId]: {
              ...(state.downloads[lessonId] || {}),
              ...patch,
            },
          },
        })),

      removeDownloadRecord: (lessonId) =>
        set((state) => {
          const next = { ...state.downloads };
          delete next[lessonId];
          return { downloads: next };
        }),

      clearDownloadRecords: () => set({ downloads: {} }),
    }),
    {
      name: 'mushtemil-store-v2',
      storage: createJSONStorage(() => storageAdapter),
      partialize: (state) => ({
        language: state.language,
        hasSelectedLanguage: state.hasSelectedLanguage,
        theme: state.theme,
        colorStyle: state.colorStyle,
        fontStyle: state.fontStyle,
        fontScale: state.fontScale,
        playbackSpeed: state.playbackSpeed,
        wifiOnlyDownloads: state.wifiOnlyDownloads,
        autoSyncEnabled: state.autoSyncEnabled,
        notificationTopics: state.notificationTopics,
        positions: state.positions,
        downloads: state.downloads,
        favoriteLessonIds: state.favoriteLessonIds,
        favoriteSeriesIds: state.favoriteSeriesIds,
        recentlyPlayed: state.recentlyPlayed,
        currentTrack: state.currentTrack,
      }),
    }
  )
);
