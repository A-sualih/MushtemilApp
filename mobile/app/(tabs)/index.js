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
import { LinearGradient } from 'expo-linear-gradient';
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
import { CATEGORY_ACCENTS, getThemeColors } from '../../src/theme/colors';
import { getFontFamily } from '../../src/theme/typography';
import { AnimatedCard } from '../../src/components/AnimatedCard';
import { LessonCard } from '../../src/components/LessonCard';
import { CategoryCard } from '../../src/components/CategoryCard';
import { SeriesCard } from '../../src/components/SeriesCard';

export default function HomeScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const queryClient = useQueryClient();
  const theme = useAppStore((s) => s.theme);
  const colorStyle = useAppStore((s) => s.colorStyle);
  const fontStyle = useAppStore((s) => s.fontStyle);
  const syncStatus = useAppStore((s) => s.syncStatus);
  const setSyncStatus = useAppStore((s) => s.setSyncStatus);
  const colors = getThemeColors(theme, colorStyle);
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
        <View style={{ flex: 1, paddingEnd: 12 }}>
          <Text
            style={[
              styles.greetingAr,
              { color: colors.gold, fontFamily: getFontFamily(fontStyle, 'arabic') },
            ]}
          >
            السلام عليكم ورحمة الله وبركاته
          </Text>
          <Text
            style={[
              styles.greetingTitle,
              { color: colors.text, fontFamily: getFontFamily(fontStyle, 'heading', t('home.greeting')) },
            ]}
          >
            {t('home.greeting')}
          </Text>
        </View>
        <Pressable
          onPress={handleManualSync}
          style={[
            styles.syncPill,
            {
              backgroundColor: colors.surface,
              borderColor: colors.gold,
              shadowColor: colors.shadow,
            },
          ]}
        >
          <MaterialCommunityIcons
            name={syncStatus.isSyncing ? 'sync' : 'cloud-sync-outline'}
            size={16}
            color={colors.primary}
          />
          <Text
            style={[
              styles.syncPillText,
              { color: colors.primary, fontFamily: getFontFamily(fontStyle, 'semibold') },
            ]}
          >
            {syncStatus.isSyncing ? 'Syncing' : 'Sync'}
          </Text>
        </Pressable>
      </View>

      {syncStatus.isSyncing && syncStatus.statusText ? (
        <View style={[styles.syncBanner, { backgroundColor: colors.surfaceAlt, borderColor: colors.primary }]}>
          <Text
            style={{
              color: colors.primary,
              fontSize: 12,
              fontFamily: getFontFamily(fontStyle, 'semibold', syncStatus.statusText),
            }}
          >
            {syncStatus.statusText}
          </Text>
        </View>
      ) : null}

      {/* Lesson of the Day Hero Card */}
      {lessonOfDay ? (
        <AnimatedCard index={0}>
          <Pressable
            onPress={() => router.push(`/lesson/${lessonOfDay.id}`)}
            style={[styles.heroWrap, { shadowColor: colors.shadow }]}
          >
            <LinearGradient
              colors={colors.heroGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.heroCard}
            >
              <View style={[styles.heroDecorRing, { borderColor: 'rgba(255,255,255,0.12)' }]} />
              <View style={styles.heroBadgeRow}>
                <View style={[styles.heroGoldBadge, { backgroundColor: 'rgba(255,255,255,0.14)' }]}>
                  <MaterialCommunityIcons name="star-crescent" size={14} color={colors.heroAccent} />
                  <Text
                    style={[
                      styles.heroGoldText,
                      {
                        color: colors.heroAccent,
                        fontFamily: getFontFamily(fontStyle, 'semibold', t('home.lessonOfDay')),
                      },
                    ]}
                  >
                    {t('home.lessonOfDay')}
                  </Text>
                </View>
                <Text
                  style={[
                    styles.heroTopic,
                    { fontFamily: getFontFamily(fontStyle, 'semibold', lessonOfDay.category_name) },
                  ]}
                >
                  {lessonOfDay.category_name}
                </Text>
              </View>

              <Text
                style={[
                  styles.heroTitle,
                  { fontFamily: getFontFamily(fontStyle, 'heading', lessonOfDay.title) },
                ]}
                numberOfLines={2}
              >
                {lessonOfDay.title}
              </Text>
              <Text
                style={[
                  styles.heroExcerpt,
                  { fontFamily: getFontFamily(fontStyle, 'body', lessonOfDay.full_text) },
                ]}
                numberOfLines={3}
              >
                {(lessonOfDay.full_text || '').replace(/\s+/g, ' ')}
              </Text>

              <View style={styles.heroFooter}>
                <Text
                  style={[
                    styles.heroSpeaker,
                    {
                      color: colors.heroAccent,
                      fontFamily: getFontFamily(fontStyle, 'semibold', lessonOfDay.speaker),
                    },
                  ]}
                >
                  {lessonOfDay.speaker}
                </Text>
                <View style={styles.readBtn}>
                  <Text
                    style={[
                      styles.readBtnText,
                      { color: colors.heroBg, fontFamily: getFontFamily(fontStyle, 'heading') },
                    ]}
                  >
                    Read Lesson
                  </Text>
                  <MaterialCommunityIcons name="arrow-right" size={15} color={colors.heroBg} />
                </View>
              </View>
            </LinearGradient>
          </Pressable>
        </AnimatedCard>
      ) : null}

      {/* Continue Reading Row */}
      {continueList.length > 0 ? (
        <View style={styles.section}>
          <Text
            style={[
              styles.sectionTitle,
              {
                color: colors.text,
                marginBottom: 10,
                fontFamily: getFontFamily(fontStyle, 'heading', t('home.continueReading')),
              },
            ]}
          >
            {t('home.continueReading')}
          </Text>
          <FlatList
            horizontal
            showsHorizontalScrollIndicator={false}
            data={continueList}
            keyExtractor={(item) => item.id}
            contentContainerStyle={{ gap: 12, paddingVertical: 2 }}
            renderItem={({ item }) => {
              const catAccent = CATEGORY_ACCENTS[item.category_id] || colors.gold;
              return (
                <Pressable
                  onPress={() => router.push(`/lesson/${item.id}`)}
                  style={[
                    styles.continueCard,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                      borderTopColor: catAccent,
                      shadowColor: colors.shadow,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.continueTopic,
                      {
                        color: colors.gold,
                        fontFamily: getFontFamily(fontStyle, 'semibold', item.category_name),
                      },
                    ]}
                  >
                    {item.category_name}
                  </Text>
                  <Text
                    style={[
                      styles.continueTitle,
                      {
                        color: colors.text,
                        fontFamily: getFontFamily(fontStyle, 'heading', item.title),
                      },
                    ]}
                    numberOfLines={2}
                  >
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
              );
            }}
          />
        </View>
      ) : null}

      {/* Topic Grid with Icons */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text
            style={[
              styles.sectionTitle,
              {
                color: colors.text,
                fontFamily: getFontFamily(fontStyle, 'heading', t('home.topics')),
              },
            ]}
          >
            {t('home.topics')}
          </Text>
          <Pressable onPress={() => router.push('/(tabs)/topics')}>
            <Text
              style={{
                color: colors.primary,
                fontSize: 13,
                fontFamily: getFontFamily(fontStyle, 'semibold', t('home.seeAll')),
              }}
            >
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
          <Text
            style={[
              styles.sectionTitle,
              {
                color: colors.text,
                fontFamily: getFontFamily(fontStyle, 'heading', t('home.featuredSeries')),
              },
            ]}
          >
            {t('home.featuredSeries')}
          </Text>
          <Pressable onPress={() => router.push('/(tabs)/topics')}>
            <Text
              style={{
                color: colors.primary,
                fontSize: 13,
                fontFamily: getFontFamily(fontStyle, 'semibold', t('home.seeAll')),
              }}
            >
              {t('home.seeAll')}
            </Text>
          </Pressable>
        </View>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={seriesList}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ gap: 12, paddingVertical: 2 }}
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
        <Text
          style={[
            styles.sectionTitle,
            {
              color: colors.text,
              marginBottom: 10,
              fontFamily: getFontFamily(fontStyle, 'heading', t('home.latestLessons')),
            },
          ]}
        >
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
    marginBottom: 16,
  },
  greetingAr: { fontSize: 17, lineHeight: 26 },
  greetingTitle: { fontSize: 22, marginTop: 2 },
  syncPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  syncPillText: { fontSize: 12 },
  syncBanner: {
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 12,
  },
  heroWrap: {
    borderRadius: 22,
    marginBottom: 22,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 16,
    elevation: 5,
  },
  heroCard: {
    borderRadius: 22,
    padding: 20,
    overflow: 'hidden',
    position: 'relative',
  },
  heroDecorRing: {
    position: 'absolute',
    width: 150,
    height: 150,
    borderRadius: 75,
    borderWidth: 18,
    top: -45,
    right: -40,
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
  heroGoldText: { fontSize: 11 },
  heroTopic: { color: '#E2E8F0', fontSize: 11 },
  heroTitle: { color: '#FFFFFF', fontSize: 19, lineHeight: 27 },
  heroExcerpt: { color: 'rgba(255,255,255,0.84)', fontSize: 13.5, lineHeight: 21, marginTop: 8 },
  heroFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 18,
  },
  heroSpeaker: { fontSize: 12 },
  readBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FFFDF7',
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 11,
  },
  readBtnText: { fontSize: 12 },
  section: { marginBottom: 24 },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionTitle: { fontSize: 18 },
  continueCard: {
    width: 220,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderTopWidth: 3,
    justifyContent: 'space-between',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  continueTopic: { fontSize: 11, marginBottom: 4 },
  continueTitle: { fontSize: 14, lineHeight: 20, minHeight: 40 },
  miniTrack: { height: 5, borderRadius: 3, marginTop: 10, overflow: 'hidden' },
  miniFill: { height: 5, borderRadius: 3 },
  topicGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  topicCell: { width: '48%' },
});
