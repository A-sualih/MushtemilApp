import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAppStore } from '../store/useAppStore';
import { CATEGORY_ACCENTS, getThemeColors } from '../theme/colors';

export function SeriesCard({ series, playedCount = 0, horizontal = false, onPress }) {
  const theme = useAppStore((s) => s.theme);
  const language = useAppStore((s) => s.language);
  const colors = getThemeColors(theme);
  const accent = CATEGORY_ACCENTS[series.category_id] || colors.primary;

  const total = series.total_parts || 0;
  const pct = total > 0 ? Math.min(100, Math.round((playedCount / total) * 100)) : 0;

  return (
    <Pressable
      onPress={() => onPress(series)}
      style={[
        styles.card,
        horizontal && styles.horizontalCard,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
      ]}
      accessibilityRole="button"
      accessibilityLabel={series.title_am}
    >
      <View style={styles.headerRow}>
        <View style={[styles.bookBadge, { backgroundColor: `${accent}18` }]}>
          <MaterialCommunityIcons name="book-open-page-variant" size={18} color={accent} />
        </View>
        <View style={[styles.partsPill, { backgroundColor: colors.surfaceAlt }]}>
          <Text style={[styles.partsText, { color: accent }]}>
            {total} ክፍሎች
          </Text>
        </View>
      </View>

      <Text style={[styles.title, { color: colors.text }]} numberOfLines={2}>
        {language === 'ar' ? series.title_ar : series.title_am}
      </Text>

      <Text style={[styles.subtitle, { color: colors.textSecondary }]} numberOfLines={1}>
        {language === 'ar' ? series.title_am : series.title_ar}
      </Text>

      <Text style={[styles.author, { color: colors.textSecondary }]} numberOfLines={1}>
        {series.author}
        {series.book_author ? ` • ${series.book_author}` : ''}
      </Text>

      {total > 0 ? (
        <View style={styles.progressWrap}>
          <View style={[styles.progressTrack, { backgroundColor: colors.border }]}>
            <View
              style={[styles.progressFill, { width: `${pct}%`, backgroundColor: accent }]}
            />
          </View>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 10,
  },
  horizontalCard: {
    width: 245,
    marginBottom: 0,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  bookBadge: {
    width: 34,
    height: 34,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  partsPill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  partsText: {
    fontSize: 11,
    fontWeight: '700',
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 20,
  },
  subtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  author: {
    fontSize: 11,
    marginTop: 6,
  },
  progressWrap: {
    marginTop: 10,
  },
  progressTrack: {
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: 4,
    borderRadius: 2,
  },
});
