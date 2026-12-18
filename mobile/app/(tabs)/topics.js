import React, { useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { fetchCategories, fetchSeries } from '../../src/api/endpoints';
import { pickLocalizedField } from '../../src/i18n';
import { useAppStore } from '../../src/store/useAppStore';
import { CATEGORY_ACCENTS, getThemeColors } from '../../src/theme/colors';
import { getFontFamily } from '../../src/theme/typography';
import { AnimatedCard } from '../../src/components/AnimatedCard';
import { CategoryCard } from '../../src/components/CategoryCard';
import { SeriesCard } from '../../src/components/SeriesCard';

export default function TopicsScreen() {
  const { t } = useTranslation();
  const router = useRouter();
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

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={styles.chipsWrap}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsScroll}>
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
            <Text
              style={{
                color: !selectedTopicId ? '#FFFFFF' : colors.text,
                fontSize: 13,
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
                    shadowColor: colors.shadow,
                  },
                ]}
              >
                <Text
                  style={{
                    color: active ? '#FFFFFF' : colors.text,
                    fontSize: 13,
                    fontFamily: getFontFamily(fontStyle, 'semibold', catLabel),
                  }}
                >
                  {catLabel} ({cat.item_count || 0})
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <FlatList
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <>
            {!selectedTopicId ? (
              <>
                <Text
                  style={[
                    styles.heading,
                    { color: colors.text, fontFamily: getFontFamily(fontStyle, 'heading', t('library.categories')) },
                  ]}
                >
                  {t('library.categories')}
                </Text>
                <View style={styles.grid}>
                  {categories.map((cat, idx) => (
                    <View key={cat.id} style={styles.gridItem}>
                      <AnimatedCard index={idx}>
                        <CategoryCard
                          category={cat}
                          onPress={(c) => router.push(`/category/${c.id}`)}
                        />
                      </AnimatedCard>
                    </View>
                  ))}
                </View>
              </>
            ) : null}

            <Text
              style={[
                styles.heading,
                { color: colors.text, fontFamily: getFontFamily(fontStyle, 'heading', t('library.series')) },
              ]}
            >
              {t('library.series')} ({(seriesQuery.data || []).length})
            </Text>
          </>
        }
        data={seriesQuery.data || []}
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
  chipsWrap: { paddingVertical: 10 },
  chipsScroll: { paddingHorizontal: 16, gap: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    minHeight: 36,
    justifyContent: 'center',
  },
  listContent: { padding: 16, paddingTop: 4, paddingBottom: 32 },
  heading: { fontSize: 18, marginBottom: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 22 },
  gridItem: { width: '48%' },
});
