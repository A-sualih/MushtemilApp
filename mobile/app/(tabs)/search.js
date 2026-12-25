import React, { useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { fetchCategories, fetchLatestLessons, searchCatalog } from '../../src/api/endpoints';
import { pickLocalizedField } from '../../src/i18n';
import { useAudioPlayer } from '../../src/player/useAudioPlayer';
import { useAppStore } from '../../src/store/useAppStore';
import { CATEGORY_ACCENTS, getThemeColors } from '../../src/theme/colors';
import { getFontFamily } from '../../src/theme/typography';
import { LessonCard } from '../../src/components/LessonCard';
import { SeriesCard } from '../../src/components/SeriesCard';
import { GeometricStar, SectionHeader } from '../../src/components/IslamicDecor';

export default function SearchScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const theme = useAppStore((s) => s.theme);
  const colorStyle = useAppStore((s) => s.colorStyle);
  const fontStyle = useAppStore((s) => s.fontStyle);
  const language = useAppStore((s) => s.language);
  const colors = getThemeColors(theme, colorStyle);
  const { playLesson } = useAudioPlayer();

  const isSearching = query.trim().length > 0;

  const categoriesQuery = useQuery({ queryKey: ['categories'], queryFn: fetchCategories });
  const searchQuery = useQuery({
    queryKey: ['search', query],
    queryFn: () => searchCatalog(query),
    enabled: isSearching,
  });

  const latestQuery = useQuery({
    queryKey: ['latestSearchDefault'],
    queryFn: () => fetchLatestLessons(20),
    enabled: !isSearching,
  });

  const categories = categoriesQuery.data || [];
  const lessons = isSearching ? searchQuery.data?.lessons || [] : latestQuery.data || [];
  const series = isSearching ? searchQuery.data?.series || [] : [];

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {/* Editorial Header */}
      <View
        style={[
          styles.pageHeader,
          { paddingTop: Math.max(insets.top + 12, 20) },
        ]}
      >
        <Text style={[styles.eyebrowAr, { color: colors.goldText }]}>البحث في المكتبة</Text>
        <Text
          style={[
            styles.pageTitle,
            {
              color: colors.text,
              fontFamily: getFontFamily(fontStyle, 'heading', t('tabs.search')),
            },
          ]}
        >
          {t('tabs.search')}
        </Text>
      </View>

      {/* Elevated Search Bar with Gold Active Ring */}
      <View
        style={[
          styles.searchBar,
          {
            backgroundColor: colors.surface,
            borderColor: isFocused ? colors.gold : colors.border,
            shadowColor: colors.shadow,
          },
        ]}
      >
        <View style={[styles.searchIconWrap, { backgroundColor: colors.primarySoft }]}>
          <MaterialCommunityIcons name="magnify" size={20} color={colors.primary} />
        </View>
        <TextInput
          value={query}
          onChangeText={setQuery}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          placeholder={t('library.searchPlaceholder')}
          placeholderTextColor={colors.textMuted}
          returnKeyType="search"
          style={[
            styles.input,
            { color: colors.text, fontFamily: getFontFamily(fontStyle, 'body', query) },
          ]}
        />
        {isSearching ? (
          <Pressable onPress={() => setQuery('')} style={styles.clearBtn} hitSlop={8}>
            <MaterialCommunityIcons name="close-circle" size={20} color={colors.textMuted} />
          </Pressable>
        ) : null}
      </View>

      <FlatList
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        initialNumToRender={10}
        maxToRenderPerBatch={10}
        windowSize={7}
        removeClippedSubviews
        ListHeaderComponent={
          <>
            {/* Quick Topic Shortcuts when idle */}
            {!isSearching && categories.length > 0 ? (
              <View style={{ marginBottom: 20 }}>
                <Text style={[styles.quickLabel, { color: colors.textSecondary }]}>
                  QUICK TOPICS
                </Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.quickScroll}
                >
                  {categories.map((cat) => {
                    const accent = CATEGORY_ACCENTS[cat.id] || colors.primary;
                    const label = pickLocalizedField(cat, 'name', language);
                    return (
                      <Pressable
                        key={cat.id}
                        onPress={() => router.push(`/category/${cat.id}`)}
                        style={({ pressed }) => [
                          styles.quickChip,
                          {
                            backgroundColor: colors.surface,
                            borderColor: colors.border,
                            opacity: pressed ? 0.78 : 1,
                          },
                        ]}
                      >
                        <View style={[styles.quickDot, { backgroundColor: accent }]} />
                        <Text
                          style={[
                            styles.quickChipText,
                            {
                              color: colors.text,
                              fontFamily: getFontFamily(fontStyle, 'semibold', label),
                            },
                          ]}
                        >
                          {label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>
            ) : null}

            {series.length > 0 ? (
              <View style={{ marginBottom: 20 }}>
                <SectionHeader
                  title={t('library.series')}
                  count={series.length}
                  colors={colors}
                  titleFontFamily={getFontFamily(fontStyle, 'heading', t('library.series'))}
                />
                {series.map((s) => (
                  <SeriesCard
                    key={s.id}
                    series={s}
                    onPress={(item) => router.push(`/series/${item.id}`)}
                  />
                ))}
              </View>
            ) : null}

            <SectionHeader
              title={isSearching ? 'Matching Lessons' : t('home.latestLessons')}
              count={lessons.length}
              colors={colors}
              titleFontFamily={getFontFamily(fontStyle, 'heading', t('home.latestLessons'))}
            />
          </>
        }
        data={lessons}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <LessonCard lesson={item} onPlay={playLesson} />}
        ListEmptyComponent={
          isSearching && !searchQuery.isLoading ? (
            <View style={styles.emptyWrap}>
              <View style={styles.emptyCrest}>
                <GeometricStar size={88} color={colors.gold} opacity={0.45} strokeWidth={1.2} />
                <MaterialCommunityIcons
                  name="file-search-outline"
                  size={34}
                  color={colors.goldText}
                  style={{ position: 'absolute' }}
                />
              </View>
              <Text
                style={[
                  styles.emptyTitle,
                  { color: colors.text, fontFamily: getFontFamily(fontStyle, 'heading') },
                ]}
              >
                No matches found
              </Text>
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                Try searching with a shorter keyword in Amharic, Arabic, or English.
              </Text>
            </View>
          ) : null
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  pageHeader: {
    paddingHorizontal: 18,
    paddingBottom: 10,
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
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginBottom: 10,
    paddingStart: 8,
    paddingEnd: 10,
    borderRadius: 20,
    borderWidth: 1.5,
    minHeight: 54,
    gap: 10,
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  searchIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    flex: 1,
    fontSize: 14.5,
    paddingVertical: 10,
  },
  clearBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickLabel: {
    fontSize: 10.5,
    fontFamily: 'PlusJakartaSans_700Bold',
    letterSpacing: 1.1,
    marginBottom: 8,
  },
  quickScroll: {
    gap: 8,
  },
  quickChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  quickDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  quickChipText: {
    fontSize: 12.5,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 6,
    paddingBottom: 156,
  },
  emptyWrap: {
    alignItems: 'center',
    paddingVertical: 48,
    paddingHorizontal: 28,
  },
  emptyCrest: {
    width: 92,
    height: 92,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 17,
    marginBottom: 6,
  },
  emptyText: {
    textAlign: 'center',
    fontSize: 13.5,
    lineHeight: 21,
    fontFamily: 'PlusJakartaSans_400Regular',
  },
});
