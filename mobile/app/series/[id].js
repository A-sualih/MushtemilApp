import React from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { LinearGradient } from 'expo-linear-gradient';
import { fetchReadingProgressMap, fetchSeries, fetchSeriesLessons } from '../../src/api/endpoints';
import { useAppStore } from '../../src/store/useAppStore';
import { CATEGORY_ACCENTS, getThemeColors } from '../../src/theme/colors';
import { getFontFamily } from '../../src/theme/typography';
import { AnimatedCard } from '../../src/components/AnimatedCard';
import { LessonCard } from '../../src/components/LessonCard';
import { useAudioPlayer } from '../../src/player/useAudioPlayer';

export default function SeriesDetailScreen() {
  const { id } = useLocalSearchParams();
  const { t } = useTranslation();
  const theme = useAppStore((s) => s.theme);
  const colorStyle = useAppStore((s) => s.colorStyle);
  const fontStyle = useAppStore((s) => s.fontStyle);
  const language = useAppStore((s) => s.language);
  const positions = useAppStore((s) => s.positions);
  const colors = getThemeColors(theme, colorStyle);
  const { playLesson } = useAudioPlayer();

  const seriesQuery = useQuery({ queryKey: ['series'], queryFn: () => fetchSeries() });
  const lessonsQuery = useQuery({
    queryKey: ['seriesLessons', id],
    queryFn: () => fetchSeriesLessons(id),
    enabled: Boolean(id),
  });
  const progressMapQuery = useQuery({ queryKey: ['progressMap'], queryFn: fetchReadingProgressMap });

  const series = (seriesQuery.data || []).find((s) => s.id === id);
  const lessons = lessonsQuery.data || [];
  const progressMap = progressMapQuery.data || {};
  const total = series?.total_parts || lessons.length;
  const playedCount = lessons.filter(
    (l) => positions[l.id]?.completed || (progressMap[l.id] || 0) >= 0.85
  ).length;
  const pct = total > 0 ? Math.min(100, Math.round((playedCount / total) * 100)) : 0;
  const accent = CATEGORY_ACCENTS[series?.category_id] || colors.primary;

  const primaryTitle = series ? (language === 'ar' ? series.title_ar : series.title_am) : '';
  const secondaryTitle = series ? (language === 'ar' ? series.title_am : series.title_ar) : '';

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <FlatList
        contentContainerStyle={styles.container}
        ListHeaderComponent={
          series ? (
            <View style={[styles.headerWrap, { shadowColor: colors.shadow }]}>
              <LinearGradient
                colors={[accent, colors.heroBg]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.header}
              >
                <Text
                  style={[
                    styles.title,
                    { fontFamily: getFontFamily(fontStyle, 'heading', primaryTitle) },
                  ]}
                >
                  {primaryTitle}
                </Text>
                <Text
                  style={[
                    styles.subTitle,
                    { fontFamily: getFontFamily(fontStyle, 'semibold', secondaryTitle) },
                  ]}
                >
                  {secondaryTitle}
                </Text>
                <Text
                  style={[
                    styles.author,
                    { fontFamily: getFontFamily(fontStyle, 'body', series.author) },
                  ]}
                >
                  {series.author}
                  {series.book_author ? ` • ${series.book_author}` : ''}
                </Text>
                <View style={styles.progressBarWrap}>
                  <View style={styles.progressTrack}>
                    <View style={[styles.progressFill, { width: `${pct}%`, backgroundColor: colors.heroAccent }]} />
                  </View>
                  <Text
                    style={[
                      styles.progressText,
                      { fontFamily: getFontFamily(fontStyle, 'semibold') },
                    ]}
                  >
                    {t('library.progress', { played: playedCount, total })}
                  </Text>
                </View>
              </LinearGradient>
            </View>
          ) : null
        }
        data={lessons}
        keyExtractor={(item) => item.id}
        renderItem={({ item, index }) => (
          <AnimatedCard index={index}>
            <LessonCard
              lesson={item}
              progressRatio={progressMap[item.id] || 0}
              onPlay={playLesson}
            />
          </AnimatedCard>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 32 },
  headerWrap: {
    borderRadius: 20,
    marginBottom: 16,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.16,
    shadowRadius: 12,
    elevation: 4,
  },
  header: {
    padding: 20,
    borderRadius: 20,
  },
  title: { color: '#FFFFFF', fontSize: 20, lineHeight: 28 },
  subTitle: { color: '#E2E8F0', fontSize: 15, marginTop: 2 },
  author: { color: '#F1F5F9', fontSize: 12, marginTop: 8 },
  progressBarWrap: { marginTop: 14 },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.25)',
    overflow: 'hidden',
  },
  progressFill: {
    height: 6,
    borderRadius: 3,
  },
  progressText: { color: '#FFFFFF', fontSize: 12, marginTop: 6 },
});
