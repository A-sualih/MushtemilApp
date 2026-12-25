import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAppStore } from '../store/useAppStore';
import { CATEGORY_ACCENTS, getThemeColors } from '../theme/colors';
import { getFontFamily } from '../theme/typography';
import { GeometricStar } from './IslamicDecor';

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
          transform: [{ scale: pressed ? 0.975 : 1 }],
        },
      ]}
      accessibilityRole="button"
      accessibilityLabel={series.title_am}
    >
      {/* Bound Manuscript Spine with Gold Foil Trim */}
      <View style={[styles.spine, { backgroundColor: accent }]}>
        <View style={[styles.spineFoil, { backgroundColor: colors.gold }]} />
        <View style={[styles.spineRib, { top: 20 }]} />
        <View style={[styles.spineRib, { bottom: 20 }]} />
      </View>

      <View style={styles.inner}>
        <GeometricStar
          size={84}
          color={colors.gold}
          opacity={theme === 'dark' ? 0.08 : 0.07}
          strokeWidth={1}
          style={styles.cornerDecor}
        />

        <View style={styles.headerRow}>
          <View style={[styles.bookBadge, { backgroundColor: `${accent}18`, borderColor: `${accent}30` }]}>
            <MaterialCommunityIcons name="book-open-page-variant" size={16} color={accent} />
          </View>
          <View
            style={[
              styles.partsPill,
              { backgroundColor: colors.goldSoft, borderColor: `${colors.gold}66` },
            ]}
          >
            <Text style={[styles.partsText, { color: colors.goldText }]}>{total} ክፍሎች</Text>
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

        {secondaryTitle && secondaryTitle !== primaryTitle ? (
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
        ) : null}

        <View style={[styles.footerDivider, { backgroundColor: colors.divider }]} />

        <View style={styles.authorRow}>
          <MaterialCommunityIcons name="account-voice" size={13} color={colors.textMuted} />
          <Text style={[styles.author, { color: colors.textSecondary }]} numberOfLines={1}>
            {series.author}
            {series.book_author ? ` • ${series.book_author}` : ''}
          </Text>
        </View>

        {total > 0 ? (
          <View style={styles.progressWrap}>
            <View style={[styles.progressTrack, { backgroundColor: colors.surfaceMuted }]}>
              <View
                style={[
                  styles.progressFill,
                  { width: `${pct}%`, backgroundColor: pct >= 100 ? colors.gold : accent },
                ]}
              />
            </View>
            {pct > 0 ? (
              <Text style={[styles.pctText, { color: colors.textMuted }]}>{pct}%</Text>
            ) : null}
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    borderRadius: 18,
    borderWidth: 1,
    marginBottom: 13,
    overflow: 'hidden',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  horizontalCard: {
    width: 268,
    marginBottom: 0,
  },
  spine: {
    width: 11,
    position: 'relative',
    alignItems: 'center',
  },
  spineFoil: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: 1.5,
    opacity: 0.72,
  },
  spineRib: {
    position: 'absolute',
    left: 0,
    right: 1.5,
    height: 1.5,
    backgroundColor: 'rgba(255,255,255,0.28)',
  },
  inner: {
    flex: 1,
    padding: 15,
    position: 'relative',
    overflow: 'hidden',
  },
  cornerDecor: {
    position: 'absolute',
    right: -24,
    bottom: -24,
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
    borderRadius: 11,
    borderWidth: 1,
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
    fontSize: 15.5,
    lineHeight: 22,
  },
  subtitle: {
    fontSize: 14,
    marginTop: 3,
    lineHeight: 22,
  },
  footerDivider: {
    height: 1,
    marginTop: 11,
    marginBottom: 9,
  },
  authorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  author: {
    fontSize: 11.5,
    fontFamily: 'PlusJakartaSans_400Regular',
    flex: 1,
  },
  progressWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 9,
  },
  progressTrack: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: 4,
    borderRadius: 2,
  },
  pctText: {
    fontSize: 10.5,
    fontFamily: 'PlusJakartaSans_700Bold',
  },
});
