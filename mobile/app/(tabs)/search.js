import React, { useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { fetchLatestLessons, searchCatalog } from '../../src/api/endpoints';
import { useAudioPlayer } from '../../src/player/useAudioPlayer';
import { useAppStore } from '../../src/store/useAppStore';
import { getThemeColors } from '../../src/theme/colors';
import { LessonCard } from '../../src/components/LessonCard';
import { SeriesCard } from '../../src/components/SeriesCard';

export default function SearchScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const [query, setQuery] = useState('');
  const theme = useAppStore((s) => s.theme);
  const colors = getThemeColors(theme);
  const { playLesson } = useAudioPlayer();

  const isSearching = query.trim().length > 0;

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

  const lessons = isSearching ? searchQuery.data?.lessons || [] : latestQuery.data || [];
  const series = isSearching ? searchQuery.data?.series || [] : [];

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View
        style={[
          styles.searchBar,
          { backgroundColor: colors.surface, borderColor: colors.gold },
        ]}
      >
        <MaterialCommunityIcons name="magnify" size={22} color={colors.primary} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder={t('library.searchPlaceholder')}
          placeholderTextColor={colors.textSecondary}
          style={[styles.input, { color: colors.text }]}
        />
        {isSearching ? (
          <Pressable onPress={() => setQuery('')} style={styles.clearBtn}>
            <MaterialCommunityIcons name="close-circle" size={19} color={colors.textSecondary} />
          </Pressable>
        ) : null}
      </View>

      <FlatList
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <>
            {series.length > 0 ? (
              <View style={{ marginBottom: 16 }}>
                <Text style={[styles.heading, { color: colors.text }]}>
                  {t('library.series')} ({series.length})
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
            <Text style={[styles.heading, { color: colors.text }]}>
              {isSearching ? `Results (${lessons.length})` : t('home.latestLessons')}
            </Text>
          </>
        }
        data={lessons}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <LessonCard lesson={item} onPlay={playLesson} />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    margin: 16,
    marginBottom: 8,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1.5,
    minHeight: 48,
    gap: 10,
  },
  input: { flex: 1, fontSize: 15 },
  clearBtn: { minWidth: 32, minHeight: 32, alignItems: 'center', justifyContent: 'center' },
  listContent: { padding: 16, paddingTop: 8, paddingBottom: 32 },
  heading: { fontSize: 16, fontWeight: '800', marginBottom: 10 },
});
