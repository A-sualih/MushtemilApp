import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import {
  fetchCategories,
  fetchCategoryContent,
  fetchStandalonePage,
} from '../../src/api/endpoints';
import { useAppStore } from '../../src/store/useAppStore';
import { pickLocalizedField } from '../../src/i18n';
import { CATEGORY_ACCENTS, getThemeColors } from '../../src/theme/colors';
import { getFontFamily } from '../../src/theme/typography';
import { AnimatedCard } from '../../src/components/AnimatedCard';
import { LessonCard } from '../../src/components/LessonCard';
import { CategoryCard } from '../../src/components/CategoryCard';
import { SeriesCard } from '../../src/components/SeriesCard';
import { MiniPlayer } from '../../src/components/MiniPlayer';
import { PdfDownloadButton } from '../../src/components/PdfDownloadButton';
import { GeometricWatermark, SectionHeader } from '../../src/components/IslamicDecor';
import { useAudioPlayer } from '../../src/player/useAudioPlayer';

const PAGE_SIZE = 40;

function chunkPairs(list) {
  const rows = [];
  for (let i = 0; i < list.length; i += 2) {
    rows.push(list.slice(i, i + 2));
  }
  return rows;
}

export default function CategoryScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [extraLessons, setExtraLessons] = useState([]);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);

  const theme = useAppStore((s) => s.theme);
  const colorStyle = useAppStore((s) => s.colorStyle);
  const fontStyle = useAppStore((s) => s.fontStyle);
  const language = useAppStore((s) => s.language);
  const colors = getThemeColors(theme, colorStyle);
  const { currentTrack, playLesson } = useAudioPlayer();

  const categoriesQuery = useQuery({ queryKey: ['categories'], queryFn: fetchCategories });
  const contentQuery = useQuery({
    queryKey: ['categoryContent', id],
    queryFn: () => fetchCategoryContent(id, PAGE_SIZE, 0),
    enabled: Boolean(id),
  });

  const category = (categoriesQuery.data || []).find((c) => c.id === id);
  const accent = CATEGORY_ACCENTS[id] || colors.primary;
  const {
    subcategories = [],
    series = [],
    pdfs = [],
    lessons: firstPage = [],
    totalStandalone = 0,
  } = contentQuery.data || {};

  useEffect(() => {
    setExtraLessons([]);
    setHasMore(firstPage.length < totalStandalone);
  }, [id, firstPage.length, totalStandalone]);

  const lessons = extraLessons.length > 0 ? [...firstPage, ...extraLessons] : firstPage;

  const loadMore = useCallback(async () => {
    if (!id || loadingMore || !hasMore) return;
    setLoadingMore(true);
    try {
      const next = await fetchStandalonePage(id, PAGE_SIZE, lessons.length);
      if (next.length > 0) {
        setExtraLessons((prev) => [...prev, ...next]);
      }
      setHasMore(next.length === PAGE_SIZE && lessons.length + next.length < totalStandalone);
    } finally {
      setLoadingMore(false);
    }
  }, [id, loadingMore, hasMore, lessons.length, totalStandalone]);

  const categoryTitle = pickLocalizedField(category, 'name', language) || 'Category';
  const subRows = chunkPairs(subcategories);
  const showCategoryMiniPlayer = Boolean(currentTrack && currentTrack.category_id === String(id));

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
    <FlatList
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={[styles.container, showCategoryMiniPlayer && { paddingBottom: 112 }]}
      showsVerticalScrollIndicator={false}
      initialNumToRender={10}
      maxToRenderPerBatch={10}
      windowSize={7}
      removeClippedSubviews
      onEndReached={loadMore}
      onEndReachedThreshold={0.4}
      ListHeaderComponent={
        <>
          <View style={[styles.heroWrap, { shadowColor: colors.shadow }]}>
            <LinearGradient
              colors={[accent, colors.heroGradient[0]]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.hero}
            >
              <GeometricWatermark
                color={colors.heroAccent}
                size={165}
                opacity={0.14}
                style={{ top: -35, right: -38 }}
              />

              <View style={styles.heroIcon}>
                <MaterialCommunityIcons
                  name={category?.icon || 'book-open-variant'}
                  size={26}
                  color="#FFFFFF"
                />
              </View>

              <Text
                style={[
                  styles.pageTitle,
                  { fontFamily: getFontFamily(fontStyle, 'heading', categoryTitle) },
                ]}
              >
                {categoryTitle}
              </Text>
              {category?.name_ar ? (
                <Text
                  style={[
                    styles.pageSubtitle,
                    { fontFamily: getFontFamily(fontStyle, 'arabic') },
                  ]}
                >
                  {category.name_ar}
                </Text>
              ) : null}

              <View style={styles.statPills}>
                <View style={styles.statPill}>
                  <MaterialCommunityIcons name="bookshelf" size={13} color={colors.heroAccent} />
                  <Text style={styles.statPillText}>{series.length} Series</Text>
                </View>
                <View style={styles.statPill}>
                  <MaterialCommunityIcons name="file-document-outline" size={13} color={colors.heroAccent} />
                  <Text style={styles.statPillText}>
                    {category?.item_count ?? totalStandalone} Lessons
                  </Text>
                </View>
              </View>
            </LinearGradient>
          </View>

          {subRows.length > 0 ? (
            <View style={{ marginBottom: 20, gap: 11 }}>
              {subRows.map((row, rowIdx) => (
                <View key={`sub-row-${rowIdx}`} style={styles.subRow}>
                  {row.map((sub, colIdx) => (
                    <View key={sub.id} style={{ flex: 1 }}>
                      <AnimatedCard index={rowIdx * 2 + colIdx} style={{ flex: 1 }}>
                        <CategoryCard
                          category={sub}
                          onPress={(c) => router.push(`/category/${c.id}`)}
                        />
                      </AnimatedCard>
                    </View>
                  ))}
                  {row.length === 1 ? <View style={{ flex: 1 }} /> : null}
                </View>
              ))}
            </View>
          ) : null}

          {pdfs.length > 0 ? (
            <View style={{ marginBottom: 20 }}>
              <SectionHeader
                title="Kitab PDFs"
                count={pdfs.length}
                colors={colors}
                titleFontFamily={getFontFamily(fontStyle, 'heading')}
              />
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
                {pdfs.map((pdf) => (
                  <Pressable
                    key={pdf.id}
                    onPress={() =>
                      router.push({
                        pathname: '/pdf',
                        params: { url: pdf.url, title: pdf.title },
                      })
                    }
                    style={[
                      styles.pdfPillCard,
                      { backgroundColor: colors.surface, borderColor: colors.border },
                    ]}
                  >
                    <MaterialCommunityIcons name="file-pdf-box" size={20} color="#B42318" />
                    <View style={{ flex: 1 }}>
                      <Text
                        style={{
                          color: colors.text,
                          fontSize: 12.5,
                          fontFamily: getFontFamily(fontStyle, 'semibold', pdf.title),
                        }}
                        numberOfLines={1}
                      >
                        {pdf.title}
                      </Text>
                      {pdf.size_mb > 0 ? (
                        <Text style={{ color: colors.textMuted, fontSize: 10.5 }}>
                          {pdf.size_mb} MB • Open PDF
                        </Text>
                      ) : null}
                    </View>
                    <PdfDownloadButton url={pdf.url} size={30} />
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          ) : null}

          {series.length > 0 ? (
            <View style={{ marginBottom: 20 }}>
              <SectionHeader
                title="Kitab Series"
                count={series.length}
                colors={colors}
                titleFontFamily={getFontFamily(fontStyle, 'heading')}
              />
              {series.map((s, idx) => (
                <AnimatedCard key={s.id} index={idx}>
                  <SeriesCard
                    series={s}
                    onPress={(item) => router.push(`/series/${item.id}`)}
                  />
                </AnimatedCard>
              ))}
            </View>
          ) : null}

          {totalStandalone > 0 || lessons.length > 0 ? (
            <SectionHeader
              title="Standalone Lessons"
              count={totalStandalone || lessons.length}
              colors={colors}
              titleFontFamily={getFontFamily(fontStyle, 'heading')}
            />
          ) : null}
        </>
      }
      data={lessons}
      keyExtractor={(item) => item.id}
      renderItem={({ item, index }) =>
        index < 10 ? (
          <AnimatedCard index={index}>
            <LessonCard lesson={item} onPlay={playLesson} />
          </AnimatedCard>
        ) : (
          <LessonCard lesson={item} onPlay={playLesson} />
        )
      }
      ListFooterComponent={
        loadingMore ? (
          <View style={styles.footerLoader}>
            <ActivityIndicator size="small" color={colors.primary} />
            <Text style={[styles.footerLoaderText, { color: colors.textSecondary }]}>
              Loading more lessons...
            </Text>
          </View>
        ) : null
      }
    />
    {showCategoryMiniPlayer ? (
      <View
        pointerEvents="box-none"
        style={[styles.miniPlayerDock, { paddingBottom: Math.max(insets.bottom, 10) }]}
      >
        <MiniPlayer />
      </View>
    ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 40 },
  heroWrap: {
    borderRadius: 24,
    marginBottom: 20,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 16,
    elevation: 5,
  },
  hero: {
    borderRadius: 24,
    padding: 20,
    overflow: 'hidden',
    position: 'relative',
  },
  heroIcon: {
    width: 50,
    height: 50,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.24)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  pageTitle: { color: '#FFFFFF', fontSize: 23, lineHeight: 30 },
  pageSubtitle: { color: 'rgba(255,250,236,0.84)', fontSize: 17, marginTop: 2, lineHeight: 26 },
  statPills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 14,
  },
  statPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.14)',
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
  },
  statPillText: {
    color: '#FFFDF7',
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_600SemiBold',
  },
  subRow: { flexDirection: 'row', gap: 11 },
  pdfPillCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1,
    width: 210,
  },
  footerLoader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 18,
  },
  footerLoaderText: {
    fontSize: 12.5,
    fontFamily: 'PlusJakartaSans_600SemiBold',
  },
  miniPlayerDock: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },
});
