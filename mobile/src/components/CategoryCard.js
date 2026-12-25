import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useAppStore } from '../store/useAppStore';
import { pickLocalizedField } from '../i18n';
import { CATEGORY_ACCENTS, getThemeColors } from '../theme/colors';
import { getFontFamily } from '../theme/typography';
import { GeometricStar } from './IslamicDecor';

export function CategoryCard({ category, onPress }) {
  const theme = useAppStore((s) => s.theme);
  const colorStyle = useAppStore((s) => s.colorStyle);
  const fontStyle = useAppStore((s) => s.fontStyle);
  const language = useAppStore((s) => s.language);
  const colors = getThemeColors(theme, colorStyle);
  const title = pickLocalizedField(category, 'name', language);
  const accent = CATEGORY_ACCENTS[category.id] || colors.primary;
  const isDark = theme === 'dark';

  const metaParts = [];
  if (category.series_count > 0) metaParts.push(`${category.series_count} kitabs`);
  if (category.pdf_count > 0) metaParts.push(`${category.pdf_count} PDF`);

  return (
    <Pressable
      onPress={() => onPress(category)}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: isDark ? `${accent}42` : colors.border,
          shadowColor: accent,
          transform: [{ scale: pressed ? 0.965 : 1 }],
        },
      ]}
      accessibilityRole="button"
      accessibilityLabel={title}
    >
      <LinearGradient
        colors={
          isDark
            ? [`${accent}4A`, `${accent}14`, 'transparent']
            : [`${accent}24`, `${accent}0A`, 'transparent']
        }
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.topBand}
      >
        <GeometricStar
          size={68}
          color={accent}
          opacity={isDark ? 0.24 : 0.14}
          strokeWidth={1}
          style={styles.cornerStar}
        />

        {/* Multi-layered Jewel Icon Medallion */}
        <View style={[styles.iconOuterHalo, { backgroundColor: `${accent}18`, borderColor: `${accent}36` }]}>
          <LinearGradient
            colors={[accent, `${accent}D9`]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.iconWrap}
          >
            <View style={styles.iconInnerGlint} />
            <MaterialCommunityIcons
              name={category.icon || 'book-open-page-variant'}
              size={22}
              color="#FFFFFF"
            />
          </LinearGradient>
        </View>

        {typeof category.item_count === 'number' ? (
          <View
            style={[
              styles.countPill,
              {
                backgroundColor: isDark ? colors.surfaceMuted : '#FFFFFF',
                borderColor: `${accent}42`,
              },
            ]}
          >
            <MaterialCommunityIcons
              name="headphones"
              size={10}
              color={isDark ? colors.heroAccent : accent}
            />
            <Text style={[styles.countText, { color: isDark ? '#F7F1E2' : accent }]}>
              {category.item_count}
            </Text>
          </View>
        ) : null}
      </LinearGradient>

      <View style={styles.body}>
        <View>
          <Text
            style={[
              styles.name,
              {
                color: colors.text,
                fontFamily: getFontFamily(fontStyle, 'heading', title),
              },
            ]}
            numberOfLines={2}
          >
            {title}
          </Text>

          {language !== 'ar' && category.name_ar ? (
            <Text
              style={[
                styles.subAr,
                {
                  color: colors.textSecondary,
                  fontFamily: 'Amiri_700Bold',
                },
              ]}
              numberOfLines={1}
            >
              {category.name_ar}
            </Text>
          ) : null}
        </View>

        <View style={styles.metaRow}>
          <Text style={[styles.metaText, { color: colors.textMuted }]} numberOfLines={1}>
            {metaParts.join(' • ') || 'Audio library'}
          </Text>
          <View style={[styles.arrowDot, { backgroundColor: `${accent}18` }]}>
            <MaterialCommunityIcons name="chevron-right" size={14} color={isDark ? '#F7F1E2' : accent} />
          </View>
        </View>
      </View>

      <LinearGradient
        colors={[accent, `${accent}55`]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.bottomBar}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    minHeight: 154,
    borderRadius: 22,
    borderWidth: 1,
    overflow: 'hidden',
    shadowOffset: { width: 0, height: 7 },
    shadowOpacity: 0.11,
    shadowRadius: 14,
    elevation: 4,
  },
  topBand: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: 13,
    paddingTop: 13,
    paddingBottom: 10,
    overflow: 'hidden',
    position: 'relative',
  },
  cornerStar: {
    position: 'absolute',
    right: -18,
    top: -18,
  },
  iconOuterHalo: {
    padding: 4,
    borderRadius: 18,
    borderWidth: 1,
  },
  iconWrap: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  iconInnerGlint: {
    position: 'absolute',
    top: -10,
    left: -10,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  countPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3.5,
    paddingHorizontal: 8.5,
    paddingVertical: 3.5,
    borderRadius: 999,
    borderWidth: 1,
  },
  countText: {
    fontSize: 11,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
  },
  body: {
    paddingHorizontal: 13,
    paddingTop: 2,
    paddingBottom: 12,
    justifyContent: 'space-between',
    flex: 1,
  },
  name: {
    fontSize: 14.5,
    lineHeight: 20,
  },
  subAr: {
    fontSize: 14,
    marginTop: 2,
    lineHeight: 22,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
  },
  metaText: {
    fontSize: 10.5,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    flex: 1,
  },
  arrowDot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomBar: {
    height: 3.5,
    width: '100%',
  },
});
