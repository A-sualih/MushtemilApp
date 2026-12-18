import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAppStore } from '../store/useAppStore';
import { CATEGORY_ACCENTS, getThemeColors } from '../theme/colors';
import { getFontFamily } from '../theme/typography';

export function SeriesCard({ series, playedCount = 0, horizontal = false, onPress }) {
  const theme = useAppStore((s) => s.theme);
  const colorStyle = useAppStore((s) => s.colorStyle);
  const fontStyle = useAppStore((s) => s.fontStyle);
  const language = useAppStore((s) => s.language);
  const colors = getThemeColors(theme, colorStyle);
  const accent = CATEGORY_ACCENTS[series.category_id] || colors.primary;

  const total = series.total_parts || 0;
  const pct = total > 0 ? Math.min(100, Math.round((playedCount / total) * 100)) : 0;
  const primaryTitle = language === 'ar' ? series.title_ar : series.title_am;
  const secondaryTitle = language === 'ar' ? series.title_am : series.title_ar;

  return (
    <Pressable
      onPress={() => onPress(series)}
      style={({ pressed }) => [
        styles.card,
        horizontal && styles.horizontalCard,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          shadowColor: colors.shadow,
          transform: [{ scale: pressed ? 0.98 : 1 }],
        },
      ]}
      accessibilityRole="button"
      accessibilityLabel={series.title_am}
    >
      {/* Decorative Kitab Spine */}
      <View style={[styles.spine, { backgroundColor: accent }]} />

      <View style={styles.inner}>
        <View style={styles.headerRow}>
          <View style={[styles.bookBadge, { backgroundColor: `${accent}16` }]}>
            <MaterialCommunityIcons name="book-open-page-variant" size={17} color={accent} />
          </View>
          <View style={[styles.partsPill, { backgroundColor: colors.surfaceCream, borderColor: colors.gold }]}>
            <Text style={[styles.partsText, { color: colors.gold }]}>{total} ክፍሎች</Text>
          </View>
        </View>

        <Text
          style={[
            styles.title,
            {
              color: colors.text,
              fontFamily: getFontFamily(fontStyle, 'heading', primaryTitle),
            },
          ]}
          numberOfLines={2}
        >
          {primaryTitle}
        </Text>

        <Text
          style={[
            styles.subtitle,
            {
              color: colors.textSecondary,
              fontFamily: getFontFamily(fontStyle, 'arabic', secondaryTitle),
            },
          ]}
          numberOfLines={1}
        >
          {secondaryTitle}
        </Text>

        <Text style={[styles.author, { color: colors.textSecondary }]} numberOfLines={1}>
          {series.author}
          {series.book_author ? ` • ${series.book_author}` : ''}
        </Text>

        {total > 0 ? (
          <View style={styles.progressWrap}>
            <View style={[styles.progressTrack, { backgroundColor: colors.border }]}>
              <View style={[styles.progressFill, { width: `${pct}%`, backgroundColor: accent }]} />
            </View>
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 12,
    overflow: 'hidden',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.07,
    shadowRadius: 10,
    elevation: 3,
  },
  horizontalCard: {
    width: 260,
    marginBottom: 0,
  },
  spine: {
    width: 6,
  },
  inner: {
    flex: 1,
    padding: 15,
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
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  partsPill: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
  },
  partsText: {
    fontSize: 11,
    fontFamily: 'PlusJakartaSans_700Bold',
  },
  title: {
    fontSize: 15,
    lineHeight: 21,
  },
  subtitle: {
    fontSize: 14,
    marginTop: 3,
  },
  author: {
    fontSize: 11.5,
    fontFamily: 'PlusJakartaSans_400Regular',
    marginTop: 8,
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
