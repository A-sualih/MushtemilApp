import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useAppStore } from '../store/useAppStore';
import { pickLocalizedField } from '../i18n';
import { CATEGORY_ACCENTS, getThemeColors } from '../theme/colors';
import { getFontFamily } from '../theme/typography';

export function CategoryCard({ category, onPress }) {
  const theme = useAppStore((s) => s.theme);
  const colorStyle = useAppStore((s) => s.colorStyle);
  const fontStyle = useAppStore((s) => s.fontStyle);
  const language = useAppStore((s) => s.language);
  const colors = getThemeColors(theme, colorStyle);
  const title = pickLocalizedField(category, 'name', language);
  const accent = CATEGORY_ACCENTS[category.id] || colors.primary;

  return (
    <Pressable
      onPress={() => onPress(category)}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          shadowColor: colors.shadow,
          transform: [{ scale: pressed ? 0.97 : 1 }],
        },
      ]}
      accessibilityRole="button"
      accessibilityLabel={title}
    >
      <LinearGradient
        colors={[`${accent}22`, `${accent}04`]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.topBand}
      >
        <View style={[styles.iconWrap, { backgroundColor: accent }]}>
          <MaterialCommunityIcons
            name={category.icon || 'book-open-variant'}
            size={20}
            color="#FFFFFF"
          />
        </View>
        {typeof category.item_count === 'number' ? (
          <View style={[styles.countPill, { backgroundColor: colors.surface, borderColor: `${accent}40` }]}>
            <Text style={[styles.countText, { color: accent }]}>{category.item_count}</Text>
          </View>
        ) : null}
      </LinearGradient>

      <View style={styles.body}>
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
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    minHeight: 132,
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 3,
  },
  topBand: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 13,
    paddingVertical: 11,
  },
  iconWrap: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countPill: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
  },
  countText: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_700Bold',
  },
  body: {
    paddingHorizontal: 13,
    paddingTop: 6,
    paddingBottom: 13,
    justifyContent: 'space-between',
    flex: 1,
  },
  name: {
    fontSize: 14,
    lineHeight: 20,
  },
  subAr: {
    fontSize: 13,
    marginTop: 4,
  },
});
