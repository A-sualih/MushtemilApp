import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useAudioPlayer } from '../player/useAudioPlayer';
import { useAppStore } from '../store/useAppStore';
import { getThemeColors } from '../theme/colors';
import { getFontFamily } from '../theme/typography';

function formatShortTime(sec = 0) {
  if (!Number.isFinite(sec) || sec <= 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function MiniPlayer({ style, onLessonPage = false }) {
  const router = useRouter();
  const [barWidth, setBarWidth] = useState(0);
  const theme = useAppStore((s) => s.theme);
  const colorStyle = useAppStore((s) => s.colorStyle);
  const fontStyle = useAppStore((s) => s.fontStyle);
  const colors = getThemeColors(theme, colorStyle);
  const {
    currentTrack,
    isPlaying,
    isOfflineTrack,
    position,
    duration,
    togglePlayPause,
    seekBy,
    seekTo,
    stopPlayback,
  } = useAudioPlayer();

  if (!currentTrack) return null;

  const subtitleText =
    currentTrack.series_title || currentTrack.category_name || currentTrack.speaker;
  const ratio = duration > 0 ? Math.min(1, Math.max(0, position / duration)) : 0;

  const handleOpenLesson = () => {
    if (!onLessonPage) {
      router.push(`/lesson/${currentTrack.id}`);
    } else {
      router.push('/player');
    }
  };

  const handleScrub = (event) => {
    if (barWidth <= 0 || duration <= 0) return;
    const x = event.nativeEvent.locationX;
    const nextRatio = Math.min(1, Math.max(0, x / barWidth));
    seekTo(nextRatio * duration);
  };

  return (
    <View
      style={[
        styles.outerWrap,
        { shadowColor: colors.shadow },
        style,
      ]}
    >
      <LinearGradient
        colors={colors.heroGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0.45 }}
        style={[styles.container, { borderColor: `${colors.gold}66` }]}
      >
        {/* Interactive Top Scrubber Bar */}
        <Pressable
          onLayout={(e) => setBarWidth(e.nativeEvent.layout.width)}
          onPress={handleScrub}
          hitSlop={{ top: 8, bottom: 6 }}
          style={styles.progressTrack}
          accessibilityLabel="Seek playback position"
        >
          <View
            style={[
              styles.progressFill,
              { width: `${ratio * 100}%`, backgroundColor: colors.heroAccent },
            ]}
          />
        </Pressable>

        <View style={styles.row}>
          {/* Artwork & Title -> opens the exact corresponding lesson page */}
          <Pressable
            onPress={handleOpenLesson}
            style={({ pressed }) => [styles.trackArea, { opacity: pressed ? 0.8 : 1 }]}
            accessibilityRole="button"
            accessibilityLabel={`Open lesson ${currentTrack.title}`}
          >
            <View
              style={[
                styles.iconBox,
                {
                  backgroundColor: 'rgba(255,255,255,0.12)',
                  borderColor: `${colors.heroAccent}66`,
                },
              ]}
            >
              <MaterialCommunityIcons
                name={isPlaying ? 'equalizer' : isOfflineTrack ? 'check-circle' : 'headphones'}
                size={19}
                color={colors.heroAccent}
              />
            </View>

            <View style={styles.meta}>
              <Text
                style={[
                  styles.title,
                  { fontFamily: getFontFamily(fontStyle, 'semibold', currentTrack.title) },
                ]}
                numberOfLines={1}
              >
                {currentTrack.title}
              </Text>
              <View style={styles.subRow}>
                {isOfflineTrack ? (
                  <View style={[styles.offlinePill, { backgroundColor: `${colors.heroAccent}28` }]}>
                    <Text style={[styles.offlinePillText, { color: colors.heroAccent }]}>
                      OFFLINE
                    </Text>
                  </View>
                ) : null}
                <Text style={styles.timeText}>
                  {formatShortTime(position)}
                  {duration > 0 ? ` / ${formatShortTime(duration)}` : ''}
                </Text>
                {subtitleText ? (
                  <Text
                    style={[
                      styles.subtitle,
                      { fontFamily: getFontFamily(fontStyle, 'body', subtitleText) },
                    ]}
                    numberOfLines={1}
                  >
                    • {subtitleText}
                  </Text>
                ) : null}
              </View>
            </View>
          </Pressable>

          {/* Compact Full Transport Controls */}
          <Pressable
            onPress={() => seekBy(-15)}
            style={styles.controlBtn}
            hitSlop={4}
            accessibilityLabel="Rewind 15 seconds"
          >
            <MaterialCommunityIcons name="rewind-15" size={19} color="#FFFDF7" />
          </Pressable>

          <Pressable
            onPress={togglePlayPause}
            style={({ pressed }) => [
              styles.playBtn,
              { backgroundColor: colors.heroAccent, opacity: pressed ? 0.85 : 1 },
            ]}
            accessibilityLabel={isPlaying ? 'Pause' : 'Play'}
          >
            <MaterialCommunityIcons
              name={isPlaying ? 'pause' : 'play'}
              size={20}
              color={colors.heroBg}
            />
          </Pressable>

          <Pressable
            onPress={() => seekBy(15)}
            style={styles.controlBtn}
            hitSlop={4}
            accessibilityLabel="Forward 15 seconds"
          >
            <MaterialCommunityIcons name="fast-forward-15" size={19} color="#FFFDF7" />
          </Pressable>

          <Pressable
            onPress={() => router.push('/player')}
            style={styles.controlBtnSmall}
            hitSlop={4}
            accessibilityLabel="Open full audio player"
          >
            <MaterialCommunityIcons name="chevron-up" size={20} color="rgba(255,250,236,0.88)" />
          </Pressable>

          <Pressable
            onPress={stopPlayback}
            style={styles.controlBtnSmall}
            hitSlop={4}
            accessibilityLabel="Close mini player"
          >
            <MaterialCommunityIcons name="close" size={17} color="rgba(255,250,236,0.72)" />
          </Pressable>
        </View>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  outerWrap: {
    marginHorizontal: 12,
    marginBottom: 8,
    borderRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.26,
    shadowRadius: 16,
    elevation: 12,
  },
  container: {
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
  },
  progressTrack: {
    height: 4,
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  progressFill: {
    height: 4,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingStart: 10,
    paddingEnd: 6,
    paddingVertical: 8,
  },
  trackArea: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    minWidth: 0,
    marginEnd: 4,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginEnd: 9,
  },
  meta: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontSize: 13,
    color: '#FFFDF7',
  },
  subRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 1,
  },
  offlinePill: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  offlinePillText: {
    fontSize: 8.5,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    letterSpacing: 0.4,
  },
  timeText: {
    fontSize: 10.5,
    color: 'rgba(255, 250, 236, 0.85)',
    fontFamily: 'PlusJakartaSans_600SemiBold',
  },
  subtitle: {
    fontSize: 10.5,
    color: 'rgba(255, 250, 236, 0.65)',
    flexShrink: 1,
  },
  controlBtn: {
    width: 31,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  controlBtnSmall: {
    width: 26,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 2,
  },
});
