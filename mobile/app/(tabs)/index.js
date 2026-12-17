import React from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import {
  fetchCategories,
  fetchContinueReading,
  fetchLatestLessons,
  fetchReadingProgressMap,
  fetchSeries,
} from '../../src/api/endpoints';
import { syncNewLessonsFromTelegram } from '../../src/services/telegramSync';
import { useAudioPlayer } from '../../src/player/useAudioPlayer';
import { useAppStore } from '../../src/store/useAppStore';
import { getThemeColors } from '../../src/theme/colors';
import { AnimatedCard } from '../../src/components/AnimatedCard';
import { LessonCard } from '../../src/components/LessonCard';
import { CategoryCard } from '../../src/components/CategoryCard';
import { SeriesCard } from '../../src/components/SeriesCard';

export default function HomeScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const queryClient = useQueryClient();
  const theme = useAppStore((s) => s.theme);
  const syncStatus = useAppStore((s) => s.syncStatus);
  const setSyncStatus = useAppStore((s) => s.setSyncStatus);
  const colors = getThemeColors(theme);
  const { playLesson } = useAudioPlayer();

  const categoriesQuery = useQuery({ queryKey: ['categories'], queryFn: fetchCategories });
  const seriesQuery = useQuery({ queryKey: ['series'], queryFn: () => fetchSeries() });
  const latestQuery = useQuery({ queryKey: ['latestLessons'], queryFn: () => fetchLatestLessons(20) });
  const continueQuery = useQuery({ queryKey: ['continueReading'], queryFn: fetchContinueReading });
  const progressMapQuery = useQuery({ queryKey: ['progressMap'], queryFn: fetchReadingProgressMap });

  const categories = categoriesQuery.data || [];
  const seriesList = seriesQuery.data || [];
  const latestLessons = latestQuery.data || [];
  const continueList = continueQuery.data || [];
  const progressMap = progressMapQuery.data || {};

  // Deterministic "Lesson of the day" that has rich body text
  const richLessons = latestLessons.filter((l) => (l.full_text || '').length > 160);
  const dayIdx = new Date().getDate() % Math.max(1, richLessons.length || latestLessons.length);
  const lessonOfDay = (richLessons.length ? richLessons : latestLessons)[dayIdx] || null;

  const handleManualSync = async () => {
    if (syncStatus.isSyncing) return;
    setSyncStatus({ isSyncing: true, fetchedCount: 0, totalEstimate: 0, statusText: 'Syncing...' });
    try {
      const res = await syncNewLessonsFromTelegram({ onProgress: (p) => setSyncStatus(p) });
      setSyncStatus({
        isSyncing: false,
        lastSyncedAt: Date.now(),
        failedPosts: res.failedPosts,
        statusText: `Synced ${res.addedCount} new lessons`,
      });
      queryClient.invalidateQueries();
    } catch {
      setSyncStatus({ isSyncing: false, statusText: 'Sync failed (offline)' });
    }
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={styles.container}
      refreshControl={
        <RefreshControl refreshing={syncStatus.isSyncing} onRefresh={handleManualSync} />
      }
    >
      {/* Greeting & Quick Sync Bar */}
      <View style={styles.greetingRow}>
        <View>
          <Text style={[styles.greetingAr, { color: colors.gold }]}>السلام عليكم ورحمة الله</Text>
          <Text style={[styles.greetingTitle, { color: colors.text }]}>{t('home.greeting')}</Text>
        </View>
        <Pressable
          onPress={handleManualSync}
          style={[
            styles.syncPill,
            { backgroundColor: colors.surface, borderColor: colors.gold },
          ]}
        >
          <MaterialCommunityIcons
            name={syncStatus.isSyncing ? 'sync' : 'cloud-sync-outline'}
            size={16}
            color={colors.primary}
          />
          <Text style={[styles.syncPillText, { color: colors.primary }]}>
            {syncStatus.isSyncing ? 'Syncing' : 'Sync'}
          </Text>
        </Pressable>
      </View>

      {syncStatus.isSyncing && syncStatus.statusText ? (
        <View style={[styles.syncBanner, { backgroundColor: colors.surfaceAlt, borderColor: colors.primary }]}>
          <Text style={{ color: colors.primary, fontSize: 12, fontWeight: '700' }}>
            {syncStatus.statusText}
          </Text>
        </View>
      ) : null}

      {/* Lesson of the Day Hero Card */}
      {lessonOfDay ? (
        <AnimatedCard index={0}>
          <Pressable
            onPress={() => router.push(`/lesson/${lessonOfDay.id}`)}
            style={[
              styles.heroCard,
              { backgroundColor: colors.heroBg, shadowColor: colors.shadow },
            ]}
          >
            <View style={styles.heroBadgeRow}>
              <View style={[styles.heroGoldBadge, { backgroundColor: 'rgba(201,162,39,0.2)' }]}>
                <MaterialCommunityIcons name="star-crescent" size={14} color={colors.heroAccent} />
                <Text style={[styles.heroGoldText, { color: colors.heroAccent }]}>
                  {t('home.lessonOfDay')}
                </Text>
              </View>
              <Text style={styles.heroTopic}>{lessonOfDay.category_name}</Text>
            </View>

            <Text style={styles.heroTitle} numberOfLines={2}>
              {lessonOfDay.title}
            </Text>
            <Text style={styles.heroExcerpt} numberOfLines={3}>
              {(lessonOfDay.full_text || '').replace(/\s+/g, ' ')}
            </Text>

            <View style={styles.heroFooter}>
              <Text style={styles.heroSpeaker}>{lessonOfDay.speaker}</Text>
              <View style={styles.readBtn}>
                <Text style={styles.readBtnText}>Read Lesson</Text>
                <MaterialCommunityIcons name="arrow-right" size={15} color="#0B5D4B" />
              </View>
            </View>
          </Pressable>
        </AnimatedCard>
      ) : null}

      {/* Continue Reading Row */}
      {continueList.length > 0 ? (
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text, marginBottom: 10 }]}>
            {t('home.continueReading')}
          </Text>
          <FlatList
            horizontal
            showsHorizontalScrollIndicator={false}
            data={continueList}
            keyExtractor={(item) => item.id}
            contentContainerStyle={{ gap: 12 }}
            renderItem={({ item }) => (
              <Pressable
                onPress={() => router.push(`/lesson/${item.id}`)}
                style={[
                  styles.continueCard,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <Text style={[styles.continueTopic, { color: colors.gold }]}>
                  {item.category_name}
                </Text>
                <Text style={[styles.continueTitle, { color: colors.text }]} numberOfLines={2}>
                  {item.title}
                </Text>
                <View style={[styles.miniTrack, { backgroundColor: colors.border }]}>
                  <View
                    style={[
                      styles.miniFill,
                      {
                        width: `${Math.min(100, Math.round((item.scroll_ratio || 0) * 100))}%`,
                        backgroundColor: colors.primary,
                      },
                    ]}
                  />
                </View>
              </Pressable>
            )}
          />
        </View>
      ) : null}

      {/* Topic Grid with Icons */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('home.topics')}</Text>
          <Pressable onPress={() => router.push('/(tabs)/topics')}>
            <Text style={{ color: colors.primary, fontWeight: '700', fontSize: 13 }}>
              {t('home.seeAll')}
            </Text>
          </Pressable>
        </View>
        <View style={styles.topicGrid}>
          {categories.map((cat, idx) => (
            <View key={cat.id} style={styles.topicCell}>
              <AnimatedCard index={idx}>
                <CategoryCard
                  category={cat}
                  onPress={(c) => router.push(`/category/${c.id}`)}
                />
              </AnimatedCard>
            </View>
          ))}
        </View>
      </View>

      {/* Featured Kitab Series */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            {t('home.featuredSeries')}
          </Text>
          <Pressable onPress={() => router.push('/(tabs)/topics')}>
            <Text style={{ color: colors.primary, fontWeight: '700', fontSize: 13 }}>
              {t('home.seeAll')}
            </Text>
          </Pressable>
        </View>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={seriesList}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ gap: 12 }}
          renderItem={({ item }) => (
            <SeriesCard
              series={item}
              horizontal
              onPress={(s) => router.push(`/series/${s.id}`)}
            />
          )}
        />
      </View>

      {/* Latest Lessons */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.text, marginBottom: 10 }]}>
          {t('home.latestLessons')}
        </Text>
        {latestLessons.map((lesson, idx) => (
          <AnimatedCard key={lesson.id} index={idx}>
            <LessonCard
              lesson={lesson}
              progressRatio={progressMap[lesson.id] || 0}
              onPlay={playLesson}
            />
          </AnimatedCard>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 36 },
  greetingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  greetingAr: { fontSize: 13, fontWeight: '700' },
  greetingTitle: { fontSize: 22, fontWeight: '800', marginTop: 2 },
  syncPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  syncPillText: { fontSize: 12, fontWeight: '700' },
  syncBanner: {
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 12,
  },
  heroCard: {
    borderRadius: 20,
    padding: 20,
    marginBottom: 22,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.16,
    shadowRadius: 12,
    elevation: 4,
  },
  heroBadgeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  heroGoldBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  heroGoldText: { fontSize: 11, fontWeight: '800' },
  heroTopic: { color: '#D3EBE2', fontSize: 11, fontWeight: '600' },
  heroTitle: { color: '#FFFFFF', fontSize: 19, fontWeight: '800', lineHeight: 26 },
  heroExcerpt: { color: '#D9ECE5', fontSize: 13, lineHeight: 20, marginTop: 8 },
  heroFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 16,
  },
  heroSpeaker: { color: '#C9A227', fontSize: 12, fontWeight: '700' },
  readBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FBF7EC',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
  },
  readBtnText: { color: '#0B5D4B', fontSize: 12, fontWeight: '800' },
  section: { marginBottom: 24 },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionTitle: { fontSize: 18, fontWeight: '800' },
  continueCard: {
    width: 215,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    justifyContent: 'space-between',
  },
  continueTopic: { fontSize: 11, fontWeight: '700', marginBottom: 4 },
  continueTitle: { fontSize: 14, fontWeight: '700', lineHeight: 19, minHeight: 38 },
  miniTrack: { height: 4, borderRadius: 2, marginTop: 10, overflow: 'hidden' },
  miniFill: { height: 4, borderRadius: 2 },
  topicGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  topicCell: { width: '48%' },
});
