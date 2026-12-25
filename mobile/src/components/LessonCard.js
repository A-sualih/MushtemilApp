import React from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { dbToggleFavorite } from '../db/database';
import { handleLessonDownloadTap } from '../downloads/downloadActions';
import { MOCK_PDFS } from '../api/mockData';
import { useAppStore } from '../store/useAppStore';
import { CATEGORY_ACCENTS, getThemeColors } from '../theme/colors';
import { getFontFamily } from '../theme/typography';

function formatDuration(sec = 0) {
  if (!sec) return '';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function LessonCard({ lesson, progressRatio = 0, onPlay }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const theme = useAppStore((s) => s.theme);
  const colorStyle = useAppStore((s) => s.colorStyle);
  const fontStyle = useAppStore((s) => s.fontStyle);
  const fontScale = useAppStore((s) => s.fontScale);
  const favoriteLessonIds = useAppStore((s) => s.favoriteLessonIds);
  const toggleFavoriteLesson = useAppStore((s) => s.toggleFavoriteLesson);
  const downloadRecord = useAppStore((s) => s.downloads[lesson.id]);
  const colors = getThemeColors(theme, colorStyle);
  const accent = CATEGORY_ACCENTS[lesson.category_id] || colors.primary;

  const isFavorite = favoriteLessonIds.includes(lesson.id);
  const hasDirectAudio = Boolean(lesson.audio_url);
  const dlStatus = downloadRecord?.status;
  const dlProgress = downloadRecord?.progress || 0;
  const pct = Math.min(100, Math.round(progressRatio * 100));

  const handleToggleFavorite = async (e) => {
    e?.stopPropagation?.();
    toggleFavoriteLesson(lesson.id);
    await dbToggleFavorite(lesson.id);
    queryClient.invalidateQueries({ queryKey: ['favorites'] });
  };

  const handleAudioAction = (e) => {
    e?.stopPropagation?.();
    if (hasDirectAudio) {
      if (onPlay) {
        onPlay(lesson);
      }
      const seriesPdf = lesson.series_id
        ? MOCK_PDFS.find((p) => p.series_id === lesson.series_id)
        : null;
      if (seriesPdf) {
        router.push({
          pathname: '/pdf',
          params: { url: seriesPdf.url, title: seriesPdf.title },
        });
      } else if (dlStatus === 'completed') {
        router.push(`/lesson/${lesson.id}?autoplay=1`);
      }
    } else if (lesson.telegram_url) {
      Linking.openURL(lesson.telegram_url);
    }
  };

  const handleDownloadAction = (e) => {
    e?.stopPropagation?.();
    handleLessonDownloadTap(lesson);
  };

  const durText = formatDuration(lesson.duration_sec);
  const preview = (lesson.full_text || '').replace(/\s+/g, ' ').trim();

  return (
    <Pressable
      onPress={() => router.push(`/lesson/${lesson.id}`)}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          shadowColor: colors.shadow,
          transform: [{ scale: pressed ? 0.984 : 1 }],
        },
      ]}
      accessibilityRole="button"
      accessibilityLabel={`Open lesson ${lesson.title}`}
    >
      <View style={styles.inner}>
        <View style={styles.topRow}>
          <View style={styles.metaLeft}>
            <View style={[styles.bookmarkBar, { backgroundColor: accent }]} />
            {lesson.category_name ? (
              <Pressable
                onPress={(e) => {
                  e.stopPropagation();
                  router.push(`/category/${lesson.category_id}`);
                }}
                style={[styles.categoryChip, { backgroundColor: `${accent}16` }]}
              >
                <Text
                  style={[
                    styles.categoryText,
                    {
                      color: theme === 'dark' ? '#E9E4D4' : accent,
                      fontFamily: getFontFamily(fontStyle, 'semibold', lesson.category_name),
                    },
                  ]}
                  numberOfLines={1}
                >
                  {lesson.category_name}
                </Text>
              </Pressable>
            ) : null}
            {lesson.part ? (
              <View
                style={[
                  styles.partBadge,
                  { borderColor: `${colors.gold}66`, backgroundColor: colors.goldSoft },
                ]}
              >
                <Text style={[styles.partText, { color: colors.goldText }]}>ክፍል {lesson.part}</Text>
              </View>
            ) : null}
          </View>

          <View style={styles.actions}>
            {hasDirectAudio ? (
              <Pressable
                onPress={handleDownloadAction}
                style={({ pressed }) => [
                  styles.iconCircle,
                  {
                    backgroundColor:
                      dlStatus === 'completed'
                        ? colors.primarySoft
                        : dlStatus === 'error'
                        ? colors.dangerSoft
                        : dlStatus === 'downloading'
                        ? colors.goldSoft
                        : colors.surfaceMuted,
                    opacity: pressed ? 0.72 : 1,
                  },
                ]}
                accessibilityLabel={
                  dlStatus === 'completed'
                    ? 'Saved offline'
                    : dlStatus === 'downloading'
                    ? `Downloading ${dlProgress}%`
                    : 'Download for offline listening'
                }
              >
                {dlStatus === 'downloading' ? (
                  <Text style={[styles.dlPctText, { color: colors.goldText }]}>
                    {dlProgress}%
                  </Text>
                ) : (
                  <MaterialCommunityIcons
                    name={
                      dlStatus === 'completed'
                        ? 'check-circle'
                        : dlStatus === 'paused'
                        ? 'play-pause'
                        : dlStatus === 'error'
                        ? 'alert-circle-outline'
                        : 'download-outline'
                    }
                    size={16}
                    color={
                      dlStatus === 'completed'
                        ? colors.primary
                        : dlStatus === 'error'
                        ? colors.danger
                        : dlStatus === 'paused'
                        ? colors.goldText
                        : colors.textSecondary
                    }
                  />
                )}
              </Pressable>
            ) : null}

            {hasDirectAudio || lesson.telegram_url ? (
              <Pressable
                onPress={handleAudioAction}
                style={({ pressed }) => [
                  styles.iconCircle,
                  {
                    backgroundColor: hasDirectAudio ? `${accent}1A` : colors.surfaceMuted,
                    opacity: pressed ? 0.72 : 1,
                  },
                ]}
                accessibilityLabel={hasDirectAudio ? 'Play audio' : 'Open audio on Telegram'}
              >
                <MaterialCommunityIcons
                  name={hasDirectAudio ? 'play' : 'headphones'}
                  size={17}
                  color={theme === 'dark' ? colors.heroAccent : accent}
                />
              </Pressable>
            ) : null}

            <Pressable
              onPress={handleToggleFavorite}
              style={({ pressed }) => [
                styles.iconCircle,
                {
                  backgroundColor: isFavorite ? colors.dangerSoft : colors.surfaceMuted,
                  opacity: pressed ? 0.72 : 1,
                },
              ]}
              accessibilityLabel="Toggle favorite"
            >
              <MaterialCommunityIcons
                name={isFavorite ? 'heart' : 'heart-outline'}
                size={16}
                color={isFavorite ? colors.danger : colors.textSecondary}
              />
            </Pressable>
          </View>
        </View>

        <Text
          style={[
            styles.title,
            {
              color: colors.text,
              fontSize: 15.5 * fontScale,
              lineHeight: 23.5 * fontScale,
              fontFamily: getFontFamily(fontStyle, 'heading', lesson.title),
            },
          ]}
          numberOfLines={2}
        >
          {lesson.title}
        </Text>

        {preview && preview !== lesson.title ? (
          <Text
            style={[
              styles.excerpt,
              {
                color: colors.textSecondary,
                fontSize: 13.5 * fontScale,
                lineHeight: 21 * fontScale,
                fontFamily: getFontFamily(fontStyle, 'body', preview),
              },
            ]}
            numberOfLines={2}
          >
            {preview}
          </Text>
        ) : null}

        <View style={[styles.footerDivider, { backgroundColor: colors.divider }]} />

        <View style={styles.footerRow}>
          <View style={styles.speakerWrap}>
            <MaterialCommunityIcons name="microphone-outline" size={13} color={colors.goldText} />
            <Text style={[styles.speaker, { color: colors.textSecondary }]} numberOfLines={1}>
              {lesson.speaker}
            </Text>
          </View>

          <View style={styles.footerRight}>
            {lesson.size_mb > 0 && hasDirectAudio ? (
              <View style={[styles.metaPill, { backgroundColor: colors.surfaceMuted }]}>
                <Text style={[styles.metaPillText, { color: colors.textSecondary }]}>
                  {lesson.size_mb} MB
                </Text>
              </View>
            ) : null}
            {durText ? (
              <View style={[styles.metaPill, { backgroundColor: colors.surfaceMuted }]}>
                <MaterialCommunityIcons name="clock-outline" size={11} color={colors.textSecondary} />
                <Text style={[styles.metaPillText, { color: colors.textSecondary }]}>{durText}</Text>
              </View>
            ) : null}
            {lesson.published_at ? (
              <Text style={[styles.dateText, { color: colors.textMuted }]}>
                {lesson.published_at.slice(0, 10)}
              </Text>
            ) : null}
          </View>
        </View>

        {pct > 0 ? (
          <View style={styles.progressRow}>
            <View style={[styles.progressTrack, { backgroundColor: colors.surfaceMuted }]}>
              <View
                style={[
                  styles.progressFill,
                  {
                    width: `${pct}%`,
                    backgroundColor: pct >= 95 ? accent : colors.gold,
                  },
                ]}
              />
            </View>
            <Text style={[styles.progressLabel, { color: colors.goldText }]}>
              {pct >= 95 ? '✓' : `${pct}%`}
            </Text>
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 20,
    borderWidth: 1,
    marginBottom: 13,
    overflow: 'hidden',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 2,
  },
  inner: {
    paddingHorizontal: 16,
    paddingVertical: 15,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    gap: 8,
  },
  metaLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    flex: 1,
    minWidth: 0,
  },
  bookmarkBar: {
    width: 3.5,
    height: 18,
    borderRadius: 2,
  },
  categoryChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    flexShrink: 1,
  },
  categoryText: {
    fontSize: 11,
  },
  partBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
  },
  partText: {
    fontSize: 10.5,
    fontFamily: 'PlusJakartaSans_700Bold',
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  iconCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dlPctText: {
    fontSize: 9.5,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
  },
  title: {
    letterSpacing: -0.1,
  },
  excerpt: {
    marginTop: 6,
  },
  footerDivider: {
    height: 1,
    marginTop: 12,
    marginBottom: 10,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  speakerWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flex: 1,
    minWidth: 0,
  },
  speaker: {
    fontSize: 12,
    fontFamily: 'NotoSansEthiopic_400Regular',
    flexShrink: 1,
  },
  footerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  metaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 999,
  },
  metaPillText: {
    fontSize: 10.5,
    fontFamily: 'PlusJakartaSans_600SemiBold',
  },
  dateText: {
    fontSize: 11,
    fontFamily: 'PlusJakartaSans_400Regular',
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
  },
  progressTrack: {
    flex: 1,
    height: 3.5,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: 3.5,
    borderRadius: 2,
  },
  progressLabel: {
    fontSize: 10.5,
    fontFamily: 'PlusJakartaSans_700Bold',
    minWidth: 26,
    textAlign: 'right',
  },
});
