import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTranslation } from 'react-i18next';
import { useAudioPlayer } from '../src/player/useAudioPlayer';
import { useAppStore } from '../src/store/useAppStore';
import { getThemeColors } from '../src/theme/colors';
import { getFontFamily } from '../src/theme/typography';

const SPEED_OPTIONS = [0.75, 1.0, 1.25, 1.5, 1.75, 2.0];
const SLEEP_OPTIONS = [null, 15, 30, 45, 60];

function formatTime(sec = 0) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export default function PlayerScreen() {
  const { t } = useTranslation();
  const [sleepMinutes, setSleepMinutes] = useState(null);
  const theme = useAppStore((s) => s.theme);
  const colorStyle = useAppStore((s) => s.colorStyle);
  const fontStyle = useAppStore((s) => s.fontStyle);
  const colors = getThemeColors(theme, colorStyle);

  const {
    currentTrack,
    isPlaying,
    position,
    duration,
    playbackSpeed,
    togglePlayPause,
    seekBy,
    changeSpeed,
  } = useAudioPlayer();

  if (!currentTrack) {
    return (
      <View style={[styles.emptyContainer, { backgroundColor: colors.background }]}>
        <Text style={{ color: colors.textSecondary, fontFamily: getFontFamily(fontStyle, 'body') }}>
          No audio selected.
        </Text>
      </View>
    );
  }

  const ratio = duration > 0 ? Math.min(1, position / duration) : 0;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.artworkWrap, { shadowColor: colors.shadow }]}>
        <LinearGradient
          colors={colors.heroGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.artwork, { borderColor: colors.gold }]}
        >
          <MaterialCommunityIcons name="mosque" size={76} color={colors.heroAccent} />
        </LinearGradient>
      </View>

      <Text
        style={[
          styles.title,
          { color: colors.text, fontFamily: getFontFamily(fontStyle, 'heading', currentTrack.title) },
        ]}
      >
        {currentTrack.title}
      </Text>
      <Text
        style={[
          styles.attribution,
          {
            color: colors.textSecondary,
            fontFamily: getFontFamily(fontStyle, 'body', currentTrack.speaker),
          },
        ]}
      >
        {currentTrack.speaker}
        {currentTrack.book_author ? ` • ${currentTrack.book_author}` : ''}
      </Text>
      {currentTrack.series_title ? (
        <Text
          style={[
            styles.seriesName,
            {
              color: colors.primary,
              fontFamily: getFontFamily(fontStyle, 'semibold', currentTrack.series_title),
            },
          ]}
        >
          {currentTrack.series_title}
        </Text>
      ) : null}

      {/* Progress bar */}
      <View style={styles.progressSection}>
        <View style={[styles.trackBar, { backgroundColor: colors.border }]}>
          <View
            style={[
              styles.trackFill,
              { width: `${ratio * 100}%`, backgroundColor: colors.primary },
            ]}
          />
        </View>
        <View style={styles.timeRow}>
          <Text style={{ color: colors.textSecondary, fontSize: 12 }}>{formatTime(position)}</Text>
          <Text style={{ color: colors.textSecondary, fontSize: 12 }}>{formatTime(duration)}</Text>
        </View>
      </View>

      {/* Main Controls (FR-APP-21: play, pause, skip 15s) */}
      <View style={styles.controlsRow}>
        <Pressable
          onPress={() => seekBy(-15)}
          style={styles.skipBtn}
          accessibilityLabel="Rewind 15 seconds"
        >
          <MaterialCommunityIcons name="rewind-15" size={32} color={colors.text} />
        </Pressable>

        <Pressable
          onPress={togglePlayPause}
          style={[styles.mainPlayBtn, { backgroundColor: colors.primary }]}
          accessibilityLabel={isPlaying ? 'Pause' : 'Play'}
        >
          <MaterialCommunityIcons
            name={isPlaying ? 'pause' : 'play'}
            size={36}
            color="#FFFFFF"
          />
        </Pressable>

        <Pressable
          onPress={() => seekBy(15)}
          style={styles.skipBtn}
          accessibilityLabel="Forward 15 seconds"
        >
          <MaterialCommunityIcons name="fast-forward-15" size={32} color={colors.text} />
        </Pressable>
      </View>

      {/* Playback Speed 0.75x - 2x (FR-APP-22) */}
      <Text
        style={[
          styles.subLabel,
          { color: colors.textSecondary, fontFamily: getFontFamily(fontStyle, 'heading') },
        ]}
      >
        {t('player.speed')}
      </Text>
      <View style={styles.optionsRow}>
        {SPEED_OPTIONS.map((rate) => {
          const active = playbackSpeed === rate;
          return (
            <Pressable
              key={rate}
              onPress={() => changeSpeed(rate)}
              style={[
                styles.pill,
                {
                  backgroundColor: active ? colors.primary : colors.surface,
                  borderColor: active ? colors.gold : colors.border,
                  borderWidth: 1,
                },
              ]}
            >
              <Text
                style={{
                  color: active ? '#FFFFFF' : colors.text,
                  fontFamily: getFontFamily(fontStyle, 'semibold'),
                }}
              >
                {rate}x
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Sleep Timer (FR-APP-25) */}
      <Text
        style={[
          styles.subLabel,
          { color: colors.textSecondary, fontFamily: getFontFamily(fontStyle, 'heading') },
        ]}
      >
        {t('player.sleepTimer')}
      </Text>
      <View style={styles.optionsRow}>
        {SLEEP_OPTIONS.map((mins) => {
          const active = sleepMinutes === mins;
          return (
            <Pressable
              key={String(mins)}
              onPress={() => setSleepMinutes(mins)}
              style={[
                styles.pill,
                {
                  backgroundColor: active ? colors.primary : colors.surface,
                  borderColor: active ? colors.gold : colors.border,
                  borderWidth: 1,
                },
              ]}
            >
              <Text
                style={{
                  color: active ? '#FFFFFF' : colors.text,
                  fontFamily: getFontFamily(fontStyle, 'semibold'),
                }}
              >
                {mins ? `${mins}m` : t('player.off')}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  emptyContainer: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  container: { flex: 1, padding: 24, alignItems: 'center' },
  artworkWrap: {
    borderRadius: 28,
    marginTop: 12,
    marginBottom: 20,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 6,
  },
  artwork: {
    width: 184,
    height: 184,
    borderRadius: 28,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontSize: 20, textAlign: 'center', lineHeight: 28 },
  attribution: { fontSize: 14, marginTop: 6, textAlign: 'center' },
  seriesName: { fontSize: 13, marginTop: 4 },
  progressSection: { width: '100%', marginTop: 28 },
  trackBar: { height: 6, borderRadius: 3, overflow: 'hidden' },
  trackFill: { height: 6, borderRadius: 3 },
  timeRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 32,
    marginTop: 24,
    marginBottom: 28,
  },
  skipBtn: { minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  mainPlayBtn: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subLabel: { fontSize: 12, fontWeight: '700', marginBottom: 8, alignSelf: 'flex-start' },
  optionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    width: '100%',
    marginBottom: 16,
  },
  pill: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    minHeight: 38,
    justifyContent: 'center',
  },
});
