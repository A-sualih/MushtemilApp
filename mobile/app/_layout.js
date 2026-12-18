import React, { useEffect, useState } from 'react';
import { AppState, View } from 'react-native';
import { QueryClient, QueryClientProvider, focusManager } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import {
  Amiri_400Regular,
  Amiri_400Regular_Italic,
  Amiri_700Bold,
} from '@expo-google-fonts/amiri';
import {
  NotoSansEthiopic_400Regular,
  NotoSansEthiopic_600SemiBold,
  NotoSansEthiopic_700Bold,
} from '@expo-google-fonts/noto-sans-ethiopic';
import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
} from '@expo-google-fonts/plus-jakarta-sans';
import { initI18n, applyLanguageDirection } from '../src/i18n';
import { dbGetFavoriteIds, dbGetSyncState, initLocalDatabase } from '../src/db/database';
import { syncNewLessonsFromTelegram } from '../src/services/telegramSync';
import { useAppStore } from '../src/store/useAppStore';
import { getThemeColors } from '../src/theme/colors';
import { AnimatedSplash } from '../src/components/AnimatedSplash';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,
      gcTime: 1000 * 60 * 60 * 24,
      retry: 1,
    },
  },
});

initI18n();

export default function RootLayout() {
  const [dbReady, setDbReady] = useState(false);
  const [showSplash, setShowSplash] = useState(true);

  const [fontsLoaded] = useFonts({
    Amiri_400Regular,
    Amiri_400Regular_Italic,
    Amiri_700Bold,
    NotoSansEthiopic_400Regular,
    NotoSansEthiopic_600SemiBold,
    NotoSansEthiopic_700Bold,
    PlusJakartaSans_400Regular,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
  });

  const language = useAppStore((s) => s.language);
  const theme = useAppStore((s) => s.theme);
  const colorStyle = useAppStore((s) => s.colorStyle);
  const autoSyncEnabled = useAppStore((s) => s.autoSyncEnabled);
  const setFavoriteLessonIds = useAppStore((s) => s.setFavoriteLessonIds);
  const setSyncStatus = useAppStore((s) => s.setSyncStatus);
  const colors = getThemeColors(theme, colorStyle);

  useEffect(() => {
    applyLanguageDirection(language);
  }, [language]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      await initLocalDatabase();
      const [favIds, syncState] = await Promise.all([dbGetFavoriteIds(), dbGetSyncState()]);
      if (!mounted) return;
      setFavoriteLessonIds(favIds);
      setSyncStatus({
        lastSyncedAt: syncState.lastSyncedAt,
        failedPosts: syncState.failedPosts,
      });
      setDbReady(true);

      const fifteenMins = 15 * 60 * 1000;
      const shouldAutoSync =
        autoSyncEnabled &&
        (!syncState.lastSyncedAt || Date.now() - syncState.lastSyncedAt > fifteenMins);

      if (shouldAutoSync) {
        setSyncStatus({ isSyncing: true, statusText: 'Checking for new lessons...' });
        syncNewLessonsFromTelegram({
          onProgress: (p) => setSyncStatus(p),
        })
          .then((res) => {
            setSyncStatus({
              isSyncing: false,
              lastSyncedAt: Date.now(),
              failedPosts: res.failedPosts,
              statusText: res.addedCount > 0 ? `Added ${res.addedCount} new lessons` : 'Up to date',
            });
            if (res.addedCount > 0) {
              queryClient.invalidateQueries();
            }
          })
          .catch(() => {
            setSyncStatus({ isSyncing: false });
          });
      }
    })();
    return () => {
      mounted = false;
    };
  }, [autoSyncEnabled, setFavoriteLessonIds, setSyncStatus]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (status) => {
      focusManager.setFocused(status === 'active');
    });
    return () => sub.remove();
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <StatusBar style={theme === 'dark' || showSplash ? 'light' : 'dark'} />
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: colors.surface },
            headerTintColor: colors.text,
            headerTitleStyle: {
              fontFamily: 'PlusJakartaSans_700Bold',
              fontSize: 17,
            },
            contentStyle: { backgroundColor: colors.background },
            animation: 'fade_from_bottom',
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="lesson/[id]" options={{ title: 'Lesson' }} />
          <Stack.Screen name="series/[id]" options={{ title: 'Kitab Series' }} />
          <Stack.Screen name="category/[id]" options={{ title: 'Topic' }} />
          <Stack.Screen name="player" options={{ presentation: 'modal', title: 'Now Playing' }} />
        </Stack>
        {showSplash ? (
          <AnimatedSplash
            ready={dbReady && fontsLoaded}
            colorStyle={colorStyle}
            onFinish={() => setShowSplash(false)}
          />
        ) : null}
      </View>
    </QueryClientProvider>
  );
}
