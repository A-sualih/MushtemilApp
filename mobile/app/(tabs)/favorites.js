import React, { useMemo, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { fetchFavorites, fetchReadingProgressMap } from '../../src/api/endpoints';
import {
  deleteAllDownloads,
  getDownloadedStorageStats,
} from '../../src/downloads/downloadManager';
import { useAudioPlayer } from '../../src/player/useAudioPlayer';
import { useAppStore } from '../../src/store/useAppStore';
import { getThemeColors } from '../../src/theme/colors';
import { getFontFamily } from '../../src/theme/typography';
import { AnimatedCard } from '../../src/components/AnimatedCard';
import { LessonCard } from '../../src/components/LessonCard';
import { GeometricStar } from '../../src/components/IslamicDecor';

export default function FavoritesScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [activeTab, setActiveTab] = useState('saved'); // 'saved' | 'offline'

  const theme = useAppStore((s) => s.theme);
  const colorStyle = useAppStore((s) => s.colorStyle);
  const fontStyle = useAppStore((s) => s.fontStyle);
  const downloads = useAppStore((s) => s.downloads);
  const colors = getThemeColors(theme, colorStyle);
  const { playLesson } = useAudioPlayer();

  const favQuery = useQuery({ queryKey: ['favorites'], queryFn: fetchFavorites });
  const progressMapQuery = useQuery({ queryKey: ['progressMap'], queryFn: fetchReadingProgressMap });

  const savedItems = favQuery.data || [];
  const progressMap = progressMapQuery.data || {};

  const offlineItems = useMemo(() => {
    return Object.values(downloads)
      .filter((rec) => rec && rec.lesson && rec.status !== 'removed')
      .sort((a, b) => {
        if (a.status === 'downloading' && b.status !== 'downloading') return -1;
        if (b.status === 'downloading' && a.status !== 'downloading') return 1;
        return (b.downloadedAt || 0) - (a.downloadedAt || 0);
      })
      .map((rec) => rec.lesson);
  }, [downloads]);

  const storageStats = useMemo(() => getDownloadedStorageStats(downloads), [downloads]);
  const items = activeTab === 'saved' ? savedItems : offlineItems;

  const handleClearAll = () => {
    if (storageStats.count === 0 && storageStats.activeCount === 0) return;
    Alert.alert(
      'Clear All Offline Audio',
      `Delete ${storageStats.count} downloaded audio files (~${storageStats.totalMb} MB) from this device?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete All',
          style: 'destructive',
          onPress: () => {
            deleteAllDownloads().catch(() => {});
          },
        },
      ]
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View
        style={[
          styles.pageHeader,
          { paddingTop: Math.max(insets.top + 12, 20) },
        ]}
      >
        <View style={{ flex: 1 }}>
          <Text style={[styles.eyebrowAr, { color: colors.goldText }]}>
            {activeTab === 'saved' ? 'المكتبة المحفوظة' : 'التنزيلات الصوتية'}
          </Text>
          <Text
            style={[
              styles.pageTitle,
              {
                color: colors.text,
                fontFamily: getFontFamily(fontStyle, 'heading', t('favorites.title')),
              },
            ]}
          >
            {activeTab === 'saved' ? t('favorites.title') : 'Offline Audio'}
          </Text>
        </View>
        <View
          style={[
            styles.countPill,
            { backgroundColor: colors.goldSoft, borderColor: `${colors.gold}55` },
          ]}
        >
          <MaterialCommunityIcons
            name={activeTab === 'saved' ? 'heart' : 'download-circle'}
            size={14}
            color={colors.goldText}
          />
          <Text style={[styles.countPillText, { color: colors.goldText }]}>
            {activeTab === 'saved' ? savedItems.length : storageStats.count}
          </Text>
        </View>
      </View>

      {/* Segmented Switch: Saved vs Offline Audio */}
      <View
        style={[
          styles.segmentWrap,
          { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
        ]}
      >
        <Pressable
          onPress={() => setActiveTab('saved')}
          style={[
            styles.segmentBtn,
            activeTab === 'saved' && {
              backgroundColor: colors.primary,
            },
          ]}
        >
          <MaterialCommunityIcons
            name="heart"
            size={15}
            color={activeTab === 'saved' ? '#FFFFFF' : colors.textSecondary}
          />
          <Text
            style={[
              styles.segmentText,
              { color: activeTab === 'saved' ? '#FFFFFF' : colors.text },
            ]}
          >
            Saved ({savedItems.length})
          </Text>
        </Pressable>

        <Pressable
          onPress={() => setActiveTab('offline')}
          style={[
            styles.segmentBtn,
            activeTab === 'offline' && {
              backgroundColor: colors.primary,
            },
          ]}
        >
          <MaterialCommunityIcons
            name="cloud-check-outline"
            size={15}
            color={activeTab === 'offline' ? '#FFFFFF' : colors.textSecondary}
          />
          <Text
            style={[
              styles.segmentText,
              { color: activeTab === 'offline' ? '#FFFFFF' : colors.text },
            ]}
          >
            Offline ({storageStats.count})
          </Text>
        </Pressable>
      </View>

      {/* Compact Storage Bar in Offline Tab */}
      {activeTab === 'offline' && offlineItems.length > 0 ? (
        <View
          style={[
            styles.storageBar,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.storageLeft}>
            <MaterialCommunityIcons name="harddisk" size={18} color={colors.primary} />
            <Text style={[styles.storageText, { color: colors.text }]}>
              {storageStats.count} saved • {storageStats.totalMb} MB used
            </Text>
          </View>
          <Pressable onPress={handleClearAll} hitSlop={8}>
            <Text style={[styles.clearText, { color: colors.danger }]}>Clear All</Text>
          </Pressable>
        </View>
      ) : null}

      <FlatList
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        initialNumToRender={10}
        maxToRenderPerBatch={10}
        windowSize={7}
        data={items}
        keyExtractor={(item) => item.id}
        renderItem={({ item, index }) =>
          index < 10 ? (
            <AnimatedCard index={index}>
              <LessonCard
                lesson={item}
                progressRatio={progressMap[item.id] || 0}
                onPlay={playLesson}
              />
            </AnimatedCard>
          ) : (
            <LessonCard
              lesson={item}
              progressRatio={progressMap[item.id] || 0}
              onPlay={playLesson}
            />
          )
        }
        ListEmptyComponent={
          <View
            style={[
              styles.emptyCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                shadowColor: colors.shadow,
              },
            ]}
          >
            <View style={styles.emptyCrest}>
              <GeometricStar
                size={108}
                color={colors.gold}
                opacity={0.42}
                strokeWidth={1.3}
                innerRing
              />
              <View style={[styles.emptyIconCircle, { backgroundColor: colors.goldSoft }]}>
                <MaterialCommunityIcons
                  name={activeTab === 'saved' ? 'bookmark-heart-outline' : 'download-off-outline'}
                  size={30}
                  color={colors.goldText}
                />
              </View>
            </View>

            <Text
              style={[
                styles.emptyTitle,
                {
                  color: colors.text,
                  fontFamily: getFontFamily(
                    fontStyle,
                    'heading',
                    activeTab === 'saved' ? t('favorites.title') : 'Offline Audio'
                  ),
                },
              ]}
            >
              {activeTab === 'saved' ? t('favorites.title') : 'No Offline Audio Yet'}
            </Text>
            <Text
              style={[
                styles.emptyText,
                {
                  color: colors.textSecondary,
                  fontFamily: getFontFamily(fontStyle, 'body', t('favorites.empty')),
                },
              ]}
            >
              {activeTab === 'saved'
                ? t('favorites.empty')
                : 'Tap the download icon on any audio lesson or Kitab series to listen anytime without internet.'}
            </Text>

            <Pressable
              onPress={() => router.push('/(tabs)')}
              style={({ pressed }) => [
                styles.exploreBtn,
                { backgroundColor: colors.primary, opacity: pressed ? 0.85 : 1 },
              ]}
            >
              <MaterialCommunityIcons name="compass-outline" size={18} color="#FFFFFF" />
              <Text style={styles.exploreBtnText}>Browse Lessons</Text>
            </Pressable>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  pageHeader: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 12,
  },
  eyebrowAr: {
    fontFamily: 'Amiri_700Bold',
    fontSize: 14,
    lineHeight: 20,
  },
  pageTitle: {
    fontSize: 27,
    letterSpacing: -0.4,
    lineHeight: 34,
  },
  countPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    marginBottom: 4,
  },
  countPillText: {
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_700Bold',
  },
  segmentWrap: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginBottom: 12,
    padding: 4,
    borderRadius: 16,
    borderWidth: 1,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: 12,
  },
  segmentText: {
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_700Bold',
  },
  storageBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: 16,
    marginBottom: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 14,
    borderWidth: 1,
  },
  storageLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  storageText: {
    fontSize: 12.5,
    fontFamily: 'PlusJakartaSans_600SemiBold',
  },
  clearText: {
    fontSize: 12.5,
    fontFamily: 'PlusJakartaSans_700Bold',
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 156,
  },
  emptyCard: {
    marginTop: 22,
    paddingHorizontal: 26,
    paddingVertical: 36,
    borderRadius: 24,
    borderWidth: 1,
    alignItems: 'center',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.06,
    shadowRadius: 14,
    elevation: 2,
  },
  emptyCrest: {
    width: 112,
    height: 112,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  emptyIconCircle: {
    position: 'absolute',
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontSize: 18,
    marginBottom: 8,
  },
  emptyText: {
    textAlign: 'center',
    fontSize: 13.5,
    lineHeight: 22,
    marginBottom: 22,
  },
  exploreBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 14,
  },
  exploreBtnText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontFamily: 'PlusJakartaSans_700Bold',
  },
});
