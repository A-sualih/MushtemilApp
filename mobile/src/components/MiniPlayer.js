import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useAudioPlayer } from '../player/useAudioPlayer';
import { useAppStore } from '../store/useAppStore';
import { getThemeColors } from '../theme/colors';
import { getFontFamily } from '../theme/typography';

export function MiniPlayer() {
  const router = useRouter();
  const theme = useAppStore((s) => s.theme);
  const colorStyle = useAppStore((s) => s.colorStyle);
  const fontStyle = useAppStore((s) => s.fontStyle);
  const colors = getThemeColors(theme, colorStyle);
  const { currentTrack, isPlaying, togglePlayPause, seekBy } = useAudioPlayer();

  if (!currentTrack) return null;

  const subtitleText =
    currentTrack.series_title || currentTrack.category_name || currentTrack.speaker;

  return (
    <Pressable
      onPress={() => router.push('/player')}
      style={[
        styles.container,
        {
          backgroundColor: colors.surface,
          borderTopColor: colors.gold,
          shadowColor: colors.shadow,
        },
      ]}
      accessibilityRole="button"
      accessibilityLabel={`Now playing ${currentTrack.title}`}
    >
      <View style={[styles.iconBox, { backgroundColor: colors.surfaceAlt }]}>
        <MaterialCommunityIcons name="headphones" size={22} color={colors.primary} />
      </View>

      <View style={styles.meta}>
        <Text
          style={[
            styles.title,
            { color: colors.text, fontFamily: getFontFamily(fontStyle, 'semibold', currentTrack.title) },
          ]}
          numberOfLines={1}
        >
          {currentTrack.title}
        </Text>
        <Text
          style={[
            styles.subtitle,
            { color: colors.textSecondary, fontFamily: getFontFamily(fontStyle, 'body', subtitleText) },
          ]}
          numberOfLines={1}
        >
          {subtitleText}
        </Text>
      </View>

      <Pressable
        onPress={(e) => {
          e.stopPropagation();
          seekBy(-15);
        }}
        style={styles.controlBtn}
        accessibilityLabel="Rewind 15 seconds"
      >
        <MaterialCommunityIcons name="rewind-15" size={22} color={colors.text} />
      </Pressable>

      <Pressable
        onPress={(e) => {
          e.stopPropagation();
          togglePlayPause();
        }}
        style={[styles.playBtn, { backgroundColor: colors.primary }]}
        accessibilityLabel={isPlaying ? 'Pause' : 'Play'}
      >
        <MaterialCommunityIcons
          name={isPlaying ? 'pause' : 'play'}
          size={22}
          color="#FFFFFF"
        />
      </Pressable>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderTopWidth: 1.5,
    minHeight: 60,
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 4,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginEnd: 10,
  },
  meta: {
    flex: 1,
    marginEnd: 8,
  },
  title: {
    fontSize: 14,
  },
  subtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  controlBtn: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
