import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useAudioPlayer } from '../src/player/useAudioPlayer';
import { useAppStore } from '../src/store/useAppStore';
import { getThemeColors } from '../src/theme/colors';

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
  const colors = getThemeColors(theme);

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
        <Text style={{ color: colors.textSecondary }}>No audio selected.</Text>
      </View>
    );
  }

  const ratio = duration > 0 ? Math.min(1, position / duration) : 0;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.artwork, { backgroundColor: colors.surfaceAlt }]}>
        <MaterialCommunityIcons name="mosque" size={72} color={colors.primary} />
      </View>

      <Text style={[styles.title, { color: colors.text }]}>{currentTrack.title}</Text>
      <Text style={[styles.attribution, { color: colors.textSecondary }]}>
        {currentTrack.speaker}
        {currentTrack.book_author ? ` • ${currentTrack.book_author}` : ''}
      </Text>
      {currentTrack.series_title ? (
        <Text style={[styles.seriesName, { color: colors.primary }]}>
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
      <Text style={[styles.subLabel, { color: colors.textSecondary }]}>{t('player.speed')}</Text>
      <View style={styles.optionsRow}>
        {SPEED_OPTIONS.map((rate) => {
          const active = playbackSpeed === rate;
          return (
            <Pressable
              key={rate}
              onPress={() => changeSpeed(rate)}
              style={[
                styles.pill,
                { backgroundColor: active ? colors.primary : colors.surface },
              ]}
            >
              <Text style={{ color: active ? '#FFFFFF' : colors.text, fontWeight: '600' }}>
                {rate}x
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Sleep Timer (FR-APP-25) */}
      <Text style={[styles.subLabel, { color: colors.textSecondary }]}>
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
                { backgroundColor: active ? colors.primary : colors.surface },
              ]}
            >
              <Text style={{ color: active ? '#FFFFFF' : colors.text, fontWeight: '600' }}>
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
  artwork: {
    width: 180,
    height: 180,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
    marginBottom: 20,
  },
  title: { fontSize: 20, fontWeight: '700', textAlign: 'center' },
  attribution: { fontSize: 14, marginTop: 6, textAlign: 'center' },
  seriesName: { fontSize: 13, fontWeight: '600', marginTop: 4 },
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
