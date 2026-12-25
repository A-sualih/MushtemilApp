import React, { useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { fetchCategories, fetchSeries } from '../../src/api/endpoints';
import { pickLocalizedField } from '../../src/i18n';
import { useAppStore } from '../../src/store/useAppStore';
import { CATEGORY_ACCENTS, getThemeColors } from '../../src/theme/colors';
import { getFontFamily } from '../../src/theme/typography';
import { AnimatedCard } from '../../src/components/AnimatedCard';
import { CategoryCard } from '../../src/components/CategoryCard';
import { SeriesCard } from '../../src/components/SeriesCard';
import { SectionHeader } from '../../src/components/IslamicDecor';

function chunkPairs(list) {
  const rows = [];
  for (let i = 0; i < list.length; i += 2) {
    rows.push(list.slice(i, i + 2));
  }
  return rows;
}

export default function TopicsScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [selectedTopicId, setSelectedTopicId] = useState(null);
  const theme = useAppStore((s) => s.theme);
  const colorStyle = useAppStore((s) => s.colorStyle);
  const fontStyle = useAppStore((s) => s.fontStyle);
  const language = useAppStore((s) => s.language);
  const colors = getThemeColors(theme, colorStyle);

  const categoriesQuery = useQuery({ queryKey: ['categories'], queryFn: fetchCategories });
  const seriesQuery = useQuery({
    queryKey: ['series', selectedTopicId],
    queryFn: () => fetchSeries(selectedTopicId),
  });

  const categories = categoriesQuery.data || [];
  const seriesList = seriesQuery.data || [];
  const topicRows = chunkPairs(categories);

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {/* Seamless Editorial Header */}
      <View
        style={[
          styles.pageHeader,
          { paddingTop: Math.max(insets.top + 12, 20) },
        ]}
      >
        <View style={{ flex: 1 }}>
          <Text style={[styles.eyebrowAr, { color: colors.goldText }]}>المواضيع والسلاسل</Text>
          <Text
            style={[
              styles.pageTitle,
              {
                color: colors.text,
                fontFamily: getFontFamily(fontStyle, 'heading', t('tabs.topics')),
              },
            ]}
          >
            {t('tabs.topics')}
          </Text>
        </View>
        <View
          style={[
            styles.totalBadge,
            { backgroundColor: colors.primarySoft, borderColor: `${colors.primary}30` },
          ]}
        >
          <MaterialCommunityIcons name="bookshelf" size={16} color={colors.primary} />
          <Text style={[styles.totalBadgeText, { color: colors.primary }]}>
            {categories.length} • {seriesList.length}
          </Text>
        </View>
      </View>

      {/* Filter Chips */}
      <View style={styles.chipsWrap}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsScroll}
        >
          <Pressable
            onPress={() => setSelectedTopicId(null)}
            style={[
              styles.chip,
              {
                backgroundColor: !selectedTopicId ? colors.primary : colors.surface,
                borderColor: !selectedTopicId ? colors.primary : colors.border,
              },
            ]}
          >
            <MaterialCommunityIcons
              name="apps"
              size={14}
              color={!selectedTopicId ? '#FFFFFF' : colors.textSecondary}
            />
            <Text
              style={{
                color: !selectedTopicId ? '#FFFFFF' : colors.text,
                fontSize: 12.5,
                fontFamily: getFontFamily(fontStyle, 'semibold'),
              }}
            >
              All Topics
            </Text>
          </Pressable>

          {categories.map((cat) => {
            const active = selectedTopicId === cat.id;
            const accent = CATEGORY_ACCENTS[cat.id] || colors.primary;
            const catLabel = pickLocalizedField(cat, 'name', language);
            return (
              <Pressable
                key={cat.id}
                onPress={() => setSelectedTopicId(active ? null : cat.id)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? accent : colors.surface,
                    borderColor: active ? accent : colors.border,
                  },
                ]}
              >
                <MaterialCommunityIcons
                  name={cat.icon || 'book-open-variant'}
                  size={14}
                  color={active ? '#FFFFFF' : accent}
                />
                <Text
                  style={{
                    color: active ? '#FFFFFF' : colors.text,
                    fontSize: 12.5,
                    fontFamily: getFontFamily(fontStyle, 'semibold', catLabel),
                  }}
                >
                  {catLabel}
                </Text>
                <Text
                  style={{
                    color: active ? 'rgba(255,255,255,0.82)' : colors.textMuted,
                    fontSize: 11,
                    fontFamily: 'PlusJakartaSans_700Bold',
                  }}
                >
                  {cat.item_count || 0}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <FlatList
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <>
            {!selectedTopicId ? (
              <View style={{ marginBottom: 24 }}>
                <SectionHeader
                  title={t('library.categories')}
                  count={categories.length}
                  colors={colors}
                  titleFontFamily={getFontFamily(fontStyle, 'heading', t('library.categories'))}
                />
                <View style={styles.gridRows}>
                  {topicRows.map((row, rowIdx) => (
                    <View key={`row-${rowIdx}`} style={styles.gridRow}>
                      {row.map((cat, colIdx) => (
                        <View key={cat.id} style={{ flex: 1 }}>
                          <AnimatedCard index={rowIdx * 2 + colIdx} style={{ flex: 1 }}>
                            <CategoryCard
                              category={cat}
                              onPress={(c) => router.push(`/category/${c.id}`)}
                            />
                          </AnimatedCard>
                        </View>
                      ))}
                      {row.length === 1 ? <View style={{ flex: 1 }} /> : null}
                    </View>
                  ))}
                </View>
              </View>
            ) : null}

            <SectionHeader
              title={t('library.series')}
              count={seriesList.length}
              colors={colors}
              titleFontFamily={getFontFamily(fontStyle, 'heading', t('library.series'))}
            />
          </>
        }
        data={seriesList}
        keyExtractor={(item) => item.id}
        renderItem={({ item, index }) => (
          <AnimatedCard index={index}>
            <SeriesCard
              series={item}
              onPress={(s) => router.push(`/series/${s.id}`)}
            />
          </AnimatedCard>
        )}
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
    paddingBottom: 6,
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
  totalBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    marginBottom: 4,
  },
  totalBadgeText: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_700Bold',
  },
  chipsWrap: { paddingVertical: 12 },
  chipsScroll: { paddingHorizontal: 16, gap: 8 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    minHeight: 38,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 2,
    paddingBottom: 156,
  },
  gridRows: { gap: 11 },
  gridRow: { flexDirection: 'row', gap: 11 },
});
