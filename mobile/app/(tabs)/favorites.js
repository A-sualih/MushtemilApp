import React from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { fetchFavorites, fetchReadingProgressMap } from '../../src/api/endpoints';
import { useAudioPlayer } from '../../src/player/useAudioPlayer';
import { useAppStore } from '../../src/store/useAppStore';
import { getThemeColors } from '../../src/theme/colors';
import { getFontFamily } from '../../src/theme/typography';
import { LessonCard } from '../../src/components/LessonCard';

export default function FavoritesScreen() {
  const { t } = useTranslation();
  const theme = useAppStore((s) => s.theme);
  const colorStyle = useAppStore((s) => s.colorStyle);
  const fontStyle = useAppStore((s) => s.fontStyle);
  const colors = getThemeColors(theme, colorStyle);
  const { playLesson } = useAudioPlayer();

  const favQuery = useQuery({ queryKey: ['favorites'], queryFn: fetchFavorites });
  const progressMapQuery = useQuery({ queryKey: ['progressMap'], queryFn: fetchReadingProgressMap });

  const items = favQuery.data || [];
  const progressMap = progressMapQuery.data || {};

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <FlatList
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <Text
            style={[
              styles.title,
              { color: colors.text, fontFamily: getFontFamily(fontStyle, 'heading', t('favorites.title')) },
            ]}
          >
            {t('favorites.title')} ({items.length})
          </Text>
        }
        data={items}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <LessonCard
            lesson={item}
            progressRatio={progressMap[item.id] || 0}
            onPlay={playLesson}
          />
        )}
        ListEmptyComponent={
          <View style={styles.emptyWrap}>
            <MaterialCommunityIcons name="heart-outline" size={48} color={colors.gold} />
            <Text
              style={[
                styles.emptyText,
                {
                  color: colors.textSecondary,
                  fontFamily: getFontFamily(fontStyle, 'body', t('favorites.empty')),
                },
              ]}
            >
              {t('favorites.empty')}
            </Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  listContent: { padding: 16, paddingBottom: 32 },
  title: { fontSize: 18, marginBottom: 12 },
  emptyWrap: { alignItems: 'center', marginTop: 64, paddingHorizontal: 24, gap: 12 },
  emptyText: { textAlign: 'center', fontSize: 14, lineHeight: 22 },
});
