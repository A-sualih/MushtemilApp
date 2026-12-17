import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAppStore } from '../store/useAppStore';
import { pickLocalizedField } from '../i18n';
import { CATEGORY_ACCENTS, getThemeColors } from '../theme/colors';

export function CategoryCard({ category, onPress }) {
  const theme = useAppStore((s) => s.theme);
  const language = useAppStore((s) => s.language);
  const colors = getThemeColors(theme);
  const title = pickLocalizedField(category, 'name', language);
  const accent = CATEGORY_ACCENTS[category.id] || colors.primary;

  return (
    <Pressable
      onPress={() => onPress(category)}
      style={[
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          borderTopColor: accent,
        },
      ]}
      accessibilityRole="button"
      accessibilityLabel={title}
    >
      <View style={styles.topRow}>
        <View style={[styles.iconWrap, { backgroundColor: `${accent}18` }]}>
          <MaterialCommunityIcons
            name={category.icon || 'book-open-variant'}
            size={22}
            color={accent}
          />
        </View>
        {typeof category.item_count === 'number' ? (
          <View style={[styles.countPill, { backgroundColor: colors.surfaceAlt }]}>
            <Text style={[styles.countText, { color: accent }]}>
              {category.item_count}
            </Text>
          </View>
        ) : null}
      </View>

      <Text style={[styles.name, { color: colors.text }]} numberOfLines={2}>
        {title}
      </Text>

      {language !== 'ar' && category.name_ar ? (
        <Text style={[styles.subAr, { color: colors.textSecondary }]} numberOfLines={1}>
          {category.name_ar}
        </Text>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    minHeight: 122,
    padding: 13,
    borderRadius: 14,
    borderWidth: 1,
    borderTopWidth: 3,
    justifyContent: 'space-between',
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  countText: {
    fontSize: 12,
    fontWeight: '700',
  },
  name: {
    fontSize: 14,
    fontWeight: '700',
  },
  subAr: {
    fontSize: 12,
    marginTop: 2,
  },
});
