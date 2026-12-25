import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTranslation } from 'react-i18next';
import { useAudioPlayer } from '../src/player/useAudioPlayer';
import { MOCK_PDFS } from '../src/api/mockData';
import { PdfDownloadButton } from '../src/components/PdfDownloadButton';
import { useAppStore } from '../src/store/useAppStore';
import { getThemeColors } from '../src/theme/colors';
import { getFontFamily } from '../src/theme/typography';
import { GeometricStar, OrnamentDivider } from '../src/components/IslamicDecor';

const SPEED_OPTIONS = [0.75, 1.0, 1.25, 1.5, 1.75, 2.0];
const SLEEP_OPTIONS = [null, 15, 30, 45, 60];

function formatTime(sec = 0) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export default function PlayerScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const [sleepMinutes, setSleepMinutes] = useState(null);
  const [barWidth, setBarWidth] = useState(0);
  const spinAnim = useRef(new Animated.Value(0)).current;
  const theme = useAppStore((s) => s.theme);
  const colorStyle = useAppStore((s) => s.colorStyle);
  const fontStyle = useAppStore((s) => s.fontStyle);
  const colors = getThemeColors(theme, colorStyle);
  const isDark = theme === 'dark';

  const {
    currentTrack,
    isPlaying,
    isOfflineTrack,
    position,
    duration,
    playbackSpeed,
    togglePlayPause,
    seekBy,
    seekTo,
    changeSpeed,
  } = useAudioPlayer();

  useEffect(() => {
    if (!isPlaying) return undefined;
    const loop = Animated.loop(
      Animated.timing(spinAnim, {
        toValue: 1,
        duration: 28000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    loop.start();
    return () => loop.stop();
  }, [isPlaying, spinAnim]);

  const rotation = spinAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  if (!currentTrack) {
    return (
      <View style={[styles.emptyContainer, { backgroundColor: colors.background }]}>
        <GeometricStar size={88} color={colors.gold} opacity={0.4} strokeWidth={1.2} />
        <Text
          style={{
            color: colors.textSecondary,
            marginTop: 14,
            fontFamily: getFontFamily(fontStyle, 'semibold'),
          }}
        >
          No audio selected.
        </Text>
      </View>
    );
  }

  const ratio = duration > 0 ? Math.min(1, Math.max(0, position / duration)) : 0;
  const remaining = Math.max(0, duration - position);
  const seriesPdf = currentTrack.series_id
    ? MOCK_PDFS.find((p) => p.series_id === currentTrack.series_id)
    : null;
  const bgColors = isDark
    ? [colors.heroGradient[0], colors.background, colors.background]
    : [colors.surfaceCream, colors.background, colors.background];

  return (
    <LinearGradient colors={bgColors} style={{ flex: 1 }}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        {/* Artwork Centerpiece with Rotating Islamic Star Aura */}
        <View style={styles.stageWrap}>
          <Animated.View style={[styles.auraRing, { transform: [{ rotate: rotation }] }]}>
            <GeometricStar
              size={252}
              color={colors.gold}
              opacity={isDark ? 0.34 : 0.28}
              strokeWidth={1.2}
            />
          </Animated.View>

          <View style={[styles.artworkShadow, { shadowColor: colors.shadow }]}>
            <LinearGradient
              colors={colors.heroGradient}
              start={{ x: 0.05, y: 0 }}
              end={{ x: 0.95, y: 1 }}
              style={[styles.artwork, { borderColor: colors.gold }]}
            >
              <View style={[styles.artworkInnerRing, { borderColor: `${colors.heroAccent}55` }]}>
                <MaterialCommunityIcons name="mosque" size={68} color={colors.heroAccent} />
              </View>
            </LinearGradient>
          </View>
        </View>

        {/* Track Identity */}
        <View style={styles.badgesRow}>
          {isOfflineTrack ? (
            <View
              style={[
                styles.offlineBadge,
                { backgroundColor: colors.primarySoft, borderColor: `${colors.primary}44` },
              ]}
            >
              <MaterialCommunityIcons name="check-circle" size={12} color={colors.primary} />
              <Text style={[styles.offlineBadgeText, { color: colors.primary }]}>OFFLINE</Text>
            </View>
          ) : null}
          {currentTrack.series_title ? (
            <Pressable
              onPress={() => {
                if (currentTrack.series_id) {
                  router.push(`/series/${currentTrack.series_id}`);
                }
              }}
              style={[
                styles.seriesBadge,
                { backgroundColor: colors.goldSoft, borderColor: `${colors.gold}55` },
              ]}
            >
              <MaterialCommunityIcons name="book-open-page-variant" size={13} color={colors.goldText} />
              <Text
                style={[
                  styles.seriesName,
                  {
                    color: colors.goldText,
                    fontFamily: getFontFamily(fontStyle, 'semibold', currentTrack.series_title),
                  },
                ]}
                numberOfLines={1}
              >
                {currentTrack.series_title}
              </Text>
            </Pressable>
          ) : null}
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

        <OrnamentDivider
          color={colors.gold}
          lineColor={colors.border}
          style={{ width: 160, marginTop: 14, marginBottom: 18 }}
        />

        {/* Progress Scrubber Bar with Tap-to-Seek */}
        <View style={styles.progressSection}>
          <Pressable
            onLayout={(e) => setBarWidth(e.nativeEvent.layout.width)}
            onPress={(e) => {
              if (barWidth <= 0 || duration <= 0) return;
              const nextRatio = Math.min(1, Math.max(0, e.nativeEvent.locationX / barWidth));
              seekTo(nextRatio * duration);
            }}
            hitSlop={{ top: 12, bottom: 12 }}
            style={[styles.trackBar, { backgroundColor: colors.border }]}
            accessibilityLabel="Seek playback position"
          >
            <View
              style={[
                styles.trackFill,
                { width: `${ratio * 100}%`, backgroundColor: colors.primary },
              ]}
            />
            <View
              style={[
                styles.thumbKnob,
                {
                  left: `${ratio * 100}%`,
                  backgroundColor: colors.gold,
                  borderColor: colors.surface,
                },
              ]}
            />
          </Pressable>
          <View style={styles.timeRow}>
            <Text style={[styles.timeText, { color: colors.textSecondary }]}>
              {formatTime(position)}
            </Text>
            <Text style={[styles.timeText, { color: colors.textMuted }]}>
              -{formatTime(remaining)}
            </Text>
          </View>
        </View>

        {/* Jump directly to this lesson's corresponding page or companion PDF + Audio player */}
        <View style={styles.playerLinksRow}>
          <Pressable
            onPress={() => router.push(`/lesson/${currentTrack.id}`)}
            style={[
              styles.openLessonBtn,
              { backgroundColor: colors.surface, borderColor: `${colors.gold}66` },
            ]}
          >
            <MaterialCommunityIcons name="book-open-variant" size={16} color={colors.primary} />
            <Text style={[styles.openLessonText, { color: colors.primary }]}>
              Lesson Page
            </Text>
          </Pressable>

          {seriesPdf ? (
            <View style={styles.pdfActionGroup}>
              <Pressable
                onPress={() =>
                  router.push({
                    pathname: '/pdf',
                    params: { url: seriesPdf.url, title: seriesPdf.title },
                  })
                }
                style={[
                  styles.openLessonBtn,
                  { backgroundColor: colors.primary, borderColor: colors.primary },
                ]}
              >
                <MaterialCommunityIcons name="file-pdf-box" size={17} color="#FFFFFF" />
                <Text style={[styles.openLessonText, { color: '#FFFFFF' }]}>
                  Open PDF + Audio
                </Text>
              </Pressable>
              <PdfDownloadButton url={seriesPdf.url} size={36} />
            </View>
          ) : null}
        </View>

        {/* Transport Controls */}
        <View style={styles.controlsRow}>
          <Pressable
            onPress={() => seekBy(-15)}
            style={({ pressed }) => [
              styles.skipBtn,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                opacity: pressed ? 0.72 : 1,
              },
            ]}
            accessibilityLabel="Rewind 15 seconds"
          >
            <MaterialCommunityIcons name="rewind-15" size={26} color={colors.text} />
          </Pressable>

          <View style={[styles.playHalo, { borderColor: `${colors.gold}55` }]}>
            <Pressable
              onPress={togglePlayPause}
              style={({ pressed }) => [
                styles.mainPlayBtn,
                {
                  backgroundColor: colors.primary,
                  shadowColor: colors.shadow,
                  transform: [{ scale: pressed ? 0.94 : 1 }],
                },
              ]}
              accessibilityLabel={isPlaying ? 'Pause' : 'Play'}
            >
              <MaterialCommunityIcons
                name={isPlaying ? 'pause' : 'play'}
                size={38}
                color="#FFFFFF"
              />
            </Pressable>
          </View>

          <Pressable
            onPress={() => seekBy(15)}
            style={({ pressed }) => [
              styles.skipBtn,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                opacity: pressed ? 0.72 : 1,
              },
            ]}
            accessibilityLabel="Forward 15 seconds"
          >
            <MaterialCommunityIcons name="fast-forward-15" size={26} color={colors.text} />
          </Pressable>
        </View>

        {/* Playback Speed Panel */}
        <View
          style={[
            styles.optionCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.optionHeader}>
            <MaterialCommunityIcons name="speedometer" size={16} color={colors.goldText} />
            <Text style={[styles.subLabel, { color: colors.text }]}>
              {t('player.speed')}
            </Text>
            <Text style={[styles.activeValue, { color: colors.primary }]}>
              {playbackSpeed}x
            </Text>
          </View>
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
                      backgroundColor: active ? colors.primary : colors.surfaceCream,
                      borderColor: active ? colors.gold : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: active ? '#FFFFFF' : colors.text,
                      fontSize: 12.5,
                      fontFamily: 'PlusJakartaSans_700Bold',
                    }}
                  >
                    {rate}x
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Sleep Timer Panel */}
        <View
          style={[
            styles.optionCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.optionHeader}>
            <MaterialCommunityIcons name="timer-outline" size={16} color={colors.goldText} />
            <Text style={[styles.subLabel, { color: colors.text }]}>
              {t('player.sleepTimer')}
            </Text>
            <Text style={[styles.activeValue, { color: colors.primary }]}>
              {sleepMinutes ? `${sleepMinutes}m` : t('player.off')}
            </Text>
          </View>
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
                      backgroundColor: active ? colors.primary : colors.surfaceCream,
                      borderColor: active ? colors.gold : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: active ? '#FFFFFF' : colors.text,
                      fontSize: 12.5,
                      fontFamily: 'PlusJakartaSans_700Bold',
                    }}
                  >
                    {mins ? `${mins}m` : t('player.off')}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </ScrollView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  emptyContainer: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  container: {
    paddingHorizontal: 22,
    paddingTop: 10,
    paddingBottom: 42,
    alignItems: 'center',
  },
  stageWrap: {
    width: 260,
    height: 260,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  auraRing: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  artworkShadow: {
    borderRadius: 96,
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.28,
    shadowRadius: 22,
    elevation: 10,
  },
  artwork: {
    width: 184,
    height: 184,
    borderRadius: 92,
    borderWidth: 2,
    padding: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  artworkInnerRing: {
    width: '100%',
    height: '100%',
    borderRadius: 84,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
    maxWidth: '94%',
  },
  offlineBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4.5,
    borderRadius: 999,
    borderWidth: 1,
  },
  offlineBadgeText: {
    fontSize: 10,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    letterSpacing: 0.6,
  },
  seriesBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    maxWidth: '100%',
  },
  playerLinksRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    marginTop: 14,
  },
  pdfActionGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  openLessonBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
    borderWidth: 1,
  },
  openLessonText: {
    fontSize: 12.5,
    fontFamily: 'PlusJakartaSans_700Bold',
  },
  seriesName: { fontSize: 12, flexShrink: 1 },
  title: { fontSize: 21, textAlign: 'center', lineHeight: 30, paddingHorizontal: 6 },
  attribution: { fontSize: 13.5, marginTop: 6, textAlign: 'center' },
  progressSection: { width: '100%', marginTop: 6 },
  trackBar: {
    height: 6,
    borderRadius: 3,
    position: 'relative',
    justifyContent: 'center',
  },
  trackFill: {
    height: 6,
    borderRadius: 3,
  },
  thumbKnob: {
    position: 'absolute',
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2.5,
    marginLeft: -8,
    top: -5,
  },
  timeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  timeText: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_600SemiBold',
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 24,
    marginTop: 22,
    marginBottom: 26,
  },
  skipBtn: {
    width: 54,
    height: 54,
    borderRadius: 27,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playHalo: {
    padding: 6,
    borderRadius: 48,
    borderWidth: 1.5,
  },
  mainPlayBtn: {
    width: 78,
    height: 78,
    borderRadius: 39,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.28,
    shadowRadius: 14,
    elevation: 8,
  },
  optionCard: {
    width: '100%',
    borderRadius: 20,
    borderWidth: 1,
    padding: 15,
    marginBottom: 12,
  },
  optionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginBottom: 11,
  },
  subLabel: {
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_700Bold',
    flex: 1,
  },
  activeValue: {
    fontSize: 12.5,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
  },
  optionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  pill: {
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 11,
    borderWidth: 1,
    minHeight: 38,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
