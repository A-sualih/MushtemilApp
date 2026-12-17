import React from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { dbToggleFavorite } from '../db/database';
import { useAppStore } from '../store/useAppStore';
import { getThemeColors } from '../theme/colors';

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
  const fontScale = useAppStore((s) => s.fontScale);
  const favoriteLessonIds = useAppStore((s) => s.favoriteLessonIds);
  const toggleFavoriteLesson = useAppStore((s) => s.toggleFavoriteLesson);
  const colors = getThemeColors(theme);

  const isFavorite = favoriteLessonIds.includes(lesson.id);
  const hasDirectAudio = Boolean(lesson.audio_url);

  const handleToggleFavorite = async (e) => {
    e?.stopPropagation?.();
    toggleFavoriteLesson(lesson.id);
    await dbToggleFavorite(lesson.id);
    queryClient.invalidateQueries({ queryKey: ['favorites'] });
  };

  const handleAudioAction = (e) => {
    e?.stopPropagation?.();
    if (hasDirectAudio && onPlay) {
      onPlay(lesson);
    } else if (lesson.telegram_url) {
      Linking.openURL(lesson.telegram_url);
    }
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
          opacity: pressed ? 0.92 : 1,
        },
      ]}
      accessibilityRole="button"
      accessibilityLabel={`Open lesson ${lesson.title}`}
    >
      <View style={styles.topRow}>
        <View style={styles.metaLeft}>
          {lesson.category_name ? (
            <Pressable
              onPress={(e) => {
                e.stopPropagation();
                router.push(`/category/${lesson.category_id}`);
              }}
              style={[styles.categoryChip, { backgroundColor: colors.surfaceAlt }]}
            >
              <Text style={[styles.categoryText, { color: colors.primary }]}>
                {lesson.category_name}
              </Text>
            </Pressable>
          ) : null}
          {lesson.part ? (
            <View style={[styles.partBadge, { borderColor: colors.gold }]}>
              <Text style={[styles.partText, { color: colors.gold }]}>ክፍል {lesson.part}</Text>
            </View>
          ) : null}
        </View>

        <View style={styles.actions}>
          {hasDirectAudio || lesson.telegram_url ? (
            <Pressable
              onPress={handleAudioAction}
              style={styles.iconBtn}
              accessibilityLabel={hasDirectAudio ? 'Play audio' : 'Open audio on Telegram'}
            >
              <MaterialCommunityIcons
                name={hasDirectAudio ? 'play-circle-outline' : 'headphones'}
                size={21}
                color={colors.primary}
              />
            </Pressable>
          ) : null}

          <Pressable
            onPress={handleToggleFavorite}
            style={styles.iconBtn}
            accessibilityLabel="Toggle favorite"
          >
            <MaterialCommunityIcons
              name={isFavorite ? 'heart' : 'heart-outline'}
              size={21}
              color={isFavorite ? colors.danger : colors.textSecondary}
            />
          </Pressable>
        </View>
      </View>

      <Text
        style={[styles.title, { color: colors.text, fontSize: 15.5 * fontScale }]}
        numberOfLines={2}
      >
        {lesson.title}
      </Text>

      {preview && preview !== lesson.title ? (
        <Text
          style={[styles.excerpt, { color: colors.textSecondary, fontSize: 13 * fontScale }]}
          numberOfLines={2}
        >
          {preview}
        </Text>
      ) : null}

      <View style={styles.footerRow}>
        <Text style={[styles.speaker, { color: colors.textSecondary }]} numberOfLines={1}>
          {lesson.speaker}
          {durText ? ` • ${durText}` : ''}
        </Text>
        <Text style={[styles.dateText, { color: colors.textSecondary }]}>
          {lesson.published_at?.slice(0, 10) || ''}
        </Text>
      </View>

      {progressRatio > 0 ? (
        <View style={[styles.progressTrack, { backgroundColor: colors.border }]}>
          <View
            style={[
              styles.progressFill,
              {
                width: `${Math.min(100, Math.round(progressRatio * 100))}%`,
                backgroundColor: colors.gold,
              },
            ]}
          />
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 15,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 12,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  metaLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  categoryChip: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  categoryText: {
    fontSize: 11,
    fontWeight: '700',
  },
  partBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    borderWidth: 1,
  },
  partText: {
    fontSize: 11,
    fontWeight: '700',
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconBtn: {
    minWidth: 40,
    minHeight: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontWeight: '700',
    lineHeight: 22,
  },
  excerpt: {
    marginTop: 5,
    lineHeight: 19,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
  },
  speaker: {
    fontSize: 12,
    fontWeight: '500',
    flex: 1,
  },
  dateText: {
    fontSize: 11,
  },
  progressTrack: {
    height: 3,
    borderRadius: 2,
    marginTop: 10,
    overflow: 'hidden',
  },
  progressFill: {
    height: 3,
    borderRadius: 2,
  },
});
