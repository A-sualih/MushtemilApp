import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

/**
 * Pure React Native 8-pointed Islamic star (Rub al-Hizb).
 * Crisp at any size with zero SVG dependencies.
 */
export function GeometricStar({
  size = 64,
  color = '#C8A02E',
  strokeWidth = 1.5,
  opacity = 1,
  fill = 'transparent',
  centerDot = false,
  innerRing = false,
  style,
}) {
  const sqSize = Math.round(size * 0.707);
  const sqRadius = Math.max(2, Math.round(sqSize * 0.08));
  const ringSize = Math.round(size * 0.44);
  const dotSize = Math.max(4, Math.round(size * 0.12));

  return (
    <View
      pointerEvents="none"
      style={[
        {
          width: size,
          height: size,
          alignItems: 'center',
          justifyContent: 'center',
          opacity,
        },
        style,
      ]}
    >
      <View
        style={{
          position: 'absolute',
          width: sqSize,
          height: sqSize,
          borderWidth: strokeWidth,
          borderColor: color,
          borderRadius: sqRadius,
          backgroundColor: fill,
        }}
      />
      <View
        style={{
          position: 'absolute',
          width: sqSize,
          height: sqSize,
          borderWidth: strokeWidth,
          borderColor: color,
          borderRadius: sqRadius,
          backgroundColor: fill,
          transform: [{ rotate: '45deg' }],
        }}
      />
      {innerRing ? (
        <View
          style={{
            position: 'absolute',
            width: ringSize,
            height: ringSize,
            borderRadius: ringSize / 2,
            borderWidth: Math.max(1, strokeWidth * 0.8),
            borderColor: color,
          }}
        />
      ) : null}
      {centerDot ? (
        <View
          style={{
            width: dotSize,
            height: dotSize,
            borderRadius: dotSize / 2,
            backgroundColor: color,
          }}
        />
      ) : null}
    </View>
  );
}

/**
 * Watermark cluster of interlocking geometric stars & halo rings for gradient hero surfaces.
 */
export function GeometricWatermark({ color = '#ECCB63', size = 180, opacity = 0.14, style }) {
  return (
    <View
      pointerEvents="none"
      style={[
        {
          position: 'absolute',
          width: size,
          height: size,
          alignItems: 'center',
          justifyContent: 'center',
          opacity,
        },
        style,
      ]}
    >
      <View
        style={{
          position: 'absolute',
          width: size,
          height: size,
          borderRadius: size / 2,
          borderWidth: 1,
          borderColor: color,
        }}
      />
      <GeometricStar size={size * 0.86} color={color} strokeWidth={1.2} />
      <GeometricStar size={size * 0.56} color={color} strokeWidth={1.2} innerRing centerDot />
    </View>
  );
}

/**
 * Classic manuscript horizontal divider with hairline rules flanking a diamond crest.
 */
export function OrnamentDivider({ color = '#C8A02E', lineColor, style, label }) {
  const rule = lineColor || color;

  return (
    <View style={[styles.dividerRow, style]}>
      <View style={[styles.dividerLine, { backgroundColor: rule, opacity: 0.35 }]} />
      <View style={[styles.miniDot, { backgroundColor: color, opacity: 0.6 }]} />
      {label ? (
        <Text style={[styles.dividerLabel, { color }]}>{label}</Text>
      ) : (
        <View style={[styles.diamond, { borderColor: color, backgroundColor: `${color}22` }]} />
      )}
      <View style={[styles.miniDot, { backgroundColor: color, opacity: 0.6 }]} />
      <View style={[styles.dividerLine, { backgroundColor: rule, opacity: 0.35 }]} />
    </View>
  );
}

/**
 * Calligraphic Bismillah banner rendered above lesson reading content.
 */
export function BismillahBanner({ colors, style }) {
  return (
    <View
      style={[
        styles.bismillahWrap,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          shadowColor: colors.shadow,
        },
        style,
      ]}
    >
      <View style={styles.bismillahRow}>
        <GeometricStar size={18} color={colors.gold} strokeWidth={1.2} centerDot />
        <Text style={[styles.bismillahText, { color: colors.goldText }]}>
          بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
        </Text>
        <GeometricStar size={18} color={colors.gold} strokeWidth={1.2} centerDot />
      </View>
    </View>
  );
}

/**
 * Consistent section heading with vertical gold jewel accent and optional action link.
 */
export function SectionHeader({
  title,
  count,
  actionLabel,
  onAction,
  colors,
  titleFontFamily,
  actionFontFamily,
  style,
}) {
  return (
    <View style={[styles.sectionHeader, style]}>
      <View style={styles.sectionLeft}>
        <View style={[styles.sectionAccent, { backgroundColor: colors.gold }]} />
        <Text
          style={[
            styles.sectionTitle,
            { color: colors.text, fontFamily: titleFontFamily },
          ]}
          numberOfLines={1}
        >
          {title}
        </Text>
        {typeof count === 'number' ? (
          <View style={[styles.countChip, { backgroundColor: colors.primarySoft }]}>
            <Text style={[styles.countChipText, { color: colors.primary }]}>{count}</Text>
          </View>
        ) : null}
      </View>
      {actionLabel && onAction ? (
        <Pressable
          onPress={onAction}
          hitSlop={8}
          style={({ pressed }) => [
            styles.actionBtn,
            { backgroundColor: colors.primarySoft, opacity: pressed ? 0.72 : 1 },
          ]}
        >
          <Text
            style={[
              styles.actionText,
              { color: colors.primary, fontFamily: actionFontFamily },
            ]}
          >
            {actionLabel}
          </Text>
          <MaterialCommunityIcons name="chevron-right" size={15} color={colors.primary} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginVertical: 6,
  },
  dividerLine: {
    flex: 1,
    height: 1,
  },
  miniDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
  },
  diamond: {
    width: 9,
    height: 9,
    borderWidth: 1.4,
    transform: [{ rotate: '45deg' }],
  },
  dividerLabel: {
    fontFamily: 'Amiri_700Bold',
    fontSize: 13,
    letterSpacing: 0.4,
    paddingHorizontal: 2,
  },
  bismillahWrap: {
    borderRadius: 16,
    borderWidth: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginBottom: 16,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 1,
  },
  bismillahRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  bismillahText: {
    flex: 1,
    textAlign: 'center',
    fontFamily: 'Amiri_700Bold',
    fontSize: 20,
    lineHeight: 32,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    paddingEnd: 8,
  },
  sectionAccent: {
    width: 3.5,
    height: 18,
    borderRadius: 2,
  },
  sectionTitle: {
    fontSize: 18,
    letterSpacing: -0.2,
    flexShrink: 1,
  },
  countChip: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  countChipText: {
    fontSize: 11,
    fontFamily: 'PlusJakartaSans_700Bold',
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingStart: 10,
    paddingEnd: 6,
    paddingVertical: 5,
    borderRadius: 999,
  },
  actionText: {
    fontSize: 12,
  },
});
