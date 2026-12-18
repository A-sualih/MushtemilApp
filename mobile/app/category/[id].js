import React from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { fetchCategories, fetchCategoryContent } from '../../src/api/endpoints';
import { useAppStore } from '../../src/store/useAppStore';
import { pickLocalizedField } from '../../src/i18n';
import { CATEGORY_ACCENTS, getThemeColors } from '../../src/theme/colors';
import { getFontFamily } from '../../src/theme/typography';
import { LessonCard } from '../../src/components/LessonCard';
import { CategoryCard } from '../../src/components/CategoryCard';
import { SeriesCard } from '../../src/components/SeriesCard';
import { useAudioPlayer } from '../../src/player/useAudioPlayer';

export default function CategoryScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const theme = useAppStore((s) => s.theme);
  const colorStyle = useAppStore((s) => s.colorStyle);
  const fontStyle = useAppStore((s) => s.fontStyle);
  const language = useAppStore((s) => s.language);
  const colors = getThemeColors(theme, colorStyle);
  const { playLesson } = useAudioPlayer();

  const categoriesQuery = useQuery({ queryKey: ['categories'], queryFn: fetchCategories });
  const contentQuery = useQuery({
    queryKey: ['categoryContent', id],
    queryFn: () => fetchCategoryContent(id),
    enabled: Boolean(id),
  });

  const category = (categoriesQuery.data || []).find((c) => c.id === id);
  const accent = CATEGORY_ACCENTS[id] || colors.primary;
  const { subcategories = [], series = [], lessons = [] } = contentQuery.data || {};
  const categoryTitle = pickLocalizedField(category, 'name', language) || 'Category';

  return (
    <FlatList
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={styles.container}
      ListHeaderComponent={
        <>
          <View style={[styles.heroWrap, { shadowColor: colors.shadow }]}>
            <LinearGradient
              colors={[accent, colors.heroBg]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.hero}
            >
              <View style={styles.heroIcon}>
                <MaterialCommunityIcons
                  name={category?.icon || 'book-open-variant'}
                  size={28}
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
              <Text
                style={[
                  styles.statsLine,
                  { fontFamily: getFontFamily(fontStyle, 'semibold') },
                ]}
              >
                {series.length} Series • {category?.item_count ?? lessons.length} Total Lessons
              </Text>
            </LinearGradient>
          </View>

          {subcategories.length > 0 ? (
            <View style={styles.subGrid}>
              {subcategories.map((sub) => (
                <View key={sub.id} style={styles.subItem}>
                  <CategoryCard
                    category={sub}
                    onPress={(c) => router.push(`/category/${c.id}`)}
                  />
                </View>
              ))}
            </View>
          ) : null}

          {series.length > 0 ? (
            <View style={{ marginBottom: 18 }}>
              <Text
                style={[
                  styles.sectionTitle,
                  { color: colors.text, fontFamily: getFontFamily(fontStyle, 'heading') },
                ]}
              >
                Kitab Series ({series.length})
              </Text>
              {series.map((s) => (
                <SeriesCard
                  key={s.id}
                  series={s}
                  onPress={(item) => router.push(`/series/${item.id}`)}
                />
              ))}
            </View>
          ) : null}

          {lessons.length > 0 ? (
            <Text
              style={[
                styles.sectionTitle,
                { color: colors.text, fontFamily: getFontFamily(fontStyle, 'heading') },
              ]}
            >
              Standalone Lessons ({lessons.length})
            </Text>
          ) : null}
        </>
      }
      data={lessons}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => <LessonCard lesson={item} onPlay={playLesson} />}
    />
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 32 },
  heroWrap: {
    borderRadius: 20,
    marginBottom: 18,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.16,
    shadowRadius: 12,
    elevation: 4,
  },
  hero: {
    borderRadius: 20,
    padding: 20,
  },
  heroIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  pageTitle: { color: '#FFFFFF', fontSize: 22 },
  pageSubtitle: { color: '#E2E8F0', fontSize: 16, marginTop: 2 },
  statsLine: { color: '#F1F5F9', fontSize: 12, marginTop: 8 },
  sectionTitle: { fontSize: 17, marginBottom: 10 },
  subGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 16 },
  subItem: { width: '48%' },
});
