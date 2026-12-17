import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Linking,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { fetchLessonById } from '../../src/api/endpoints';
import { dbSaveReadingProgress, dbToggleFavorite } from '../../src/db/database';
import { parseLessonBlocks } from '../../src/utils/lessonParser';
import { useAudioPlayer } from '../../src/player/useAudioPlayer';
import { useAppStore } from '../../src/store/useAppStore';
import { getThemeColors } from '../../src/theme/colors';

function BlockCard({ block, colors, fontScale }) {
  if (block.type === 'quran') {
    return (
      <View
        style={[
          styles.quranCard,
          {
            backgroundColor: colors.surface,
            borderColor: colors.gold,
          },
        ]}
      >
        {/* Ornamental Corners */}
        <View style={[styles.cornerTL, { borderColor: colors.gold }]} />
        <View style={[styles.cornerTR, { borderColor: colors.gold }]} />
        <View style={[styles.cornerBL, { borderColor: colors.gold }]} />
        <View style={[styles.cornerBR, { borderColor: colors.gold }]} />

        <View style={styles.blockLabelRow}>
          <MaterialCommunityIcons name="book-open-page-variant" size={16} color={colors.gold} />
          <Text style={[styles.blockLabel, { color: colors.gold }]}>QURAN / ቁርኣን</Text>
        </View>
        <Text style={[styles.quranText, { color: colors.text, fontSize: 16.5 * fontScale }]}>
          {block.text}
        </Text>
      </View>
    );
  }

  if (block.type === 'hadith') {
    return (
      <View
        style={[
          styles.hadithCard,
          {
            backgroundColor: colors.surfaceAlt,
            borderColor: colors.primary,
          },
        ]}
      >
        <View style={[styles.hadithBadge, { backgroundColor: colors.primary }]}>
          <MaterialCommunityIcons name="script-text-outline" size={14} color="#FFFFFF" />
          <Text style={styles.hadithBadgeText}>HADITH / ሐዲስ</Text>
        </View>
        <Text style={[styles.hadithText, { color: colors.text, fontSize: 15.5 * fontScale }]}>
          {block.text}
        </Text>
      </View>
    );
  }

  if (block.type === 'salaf') {
    return (
      <View
        style={[
          styles.salafCard,
          {
            backgroundColor: colors.surfaceCream,
            borderColor: colors.border,
          },
        ]}
      >
        <Text style={[styles.quoteMark, { color: colors.gold }]}>❝</Text>
        <Text style={[styles.salafLabel, { color: colors.primary }]}>SALAF SAYING / ከቀደምቶች</Text>
        <Text style={[styles.salafText, { color: colors.text, fontSize: 15 * fontScale }]}>
          {block.text}
        </Text>
      </View>
    );
  }

  if (block.type === 'reminder') {
    return (
      <View
        style={[
          styles.reminderCard,
          {
            backgroundColor: colors.reminderBg,
            borderLeftColor: colors.reminderBorder,
            borderColor: colors.border,
          },
        ]}
      >
        <View style={styles.blockLabelRow}>
          <MaterialCommunityIcons name="bell-ring-outline" size={17} color={colors.gold} />
          <Text style={[styles.blockLabel, { color: colors.primary }]}>
            WAKE-UP REMINDER / ማሳሰቢያ
          </Text>
        </View>
        <Text style={[styles.reminderText, { color: colors.text, fontSize: 15.5 * fontScale }]}>
          {block.text}
        </Text>
      </View>
    );
  }

  return (
    <Text style={[styles.proseText, { color: colors.text, fontSize: 15.5 * fontScale }]}>
      {block.text}
    </Text>
  );
}

export default function LessonDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [readRatio, setReadRatio] = useState(0);
  const progressAnim = useRef(new Animated.Value(0)).current;
  const heroFade = useRef(new Animated.Value(0)).current;
  const heroSlide = useRef(new Animated.Value(12)).current;

  const theme = useAppStore((s) => s.theme);
  const fontScale = useAppStore((s) => s.fontScale);
  const favoriteLessonIds = useAppStore((s) => s.favoriteLessonIds);
  const toggleFavoriteLesson = useAppStore((s) => s.toggleFavoriteLesson);
  const colors = getThemeColors(theme);
  const { playLesson } = useAudioPlayer();

  const { data: lesson } = useQuery({
    queryKey: ['lesson', id],
    queryFn: () => fetchLessonById(id),
    enabled: Boolean(id),
  });

  useEffect(() => {
    Animated.parallel([
      Animated.timing(heroFade, { toValue: 1, duration: 300, useNativeDriver: true }),
      Animated.timing(heroSlide, { toValue: 0, duration: 300, useNativeDriver: true }),
    ]).start();
  }, [heroFade, heroSlide]);

  useEffect(() => {
    Animated.timing(progressAnim, {
      toValue: readRatio,
      duration: 150,
      useNativeDriver: false,
    }).start();
  }, [readRatio, progressAnim]);

  useEffect(() => {
    if (!id) return;
    dbSaveReadingProgress(id, Math.max(0.1, readRatio));
    queryClient.invalidateQueries({ queryKey: ['continueReading'] });
  }, [id, readRatio, queryClient]);

  const blocks = useMemo(() => parseLessonBlocks(lesson?.full_text || ''), [lesson?.full_text]);
  const isFavorite = lesson ? favoriteLessonIds.includes(lesson.id) : false;

  const handleScroll = (event) => {
    const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
    const maxScroll = Math.max(1, contentSize.height - layoutMeasurement.height);
    const ratio = Math.min(1, Math.max(0.1, contentOffset.y / maxScroll));
    setReadRatio((prev) => (Math.abs(ratio - prev) > 0.05 ? ratio : prev));
  };

  const handleToggleFavorite = async () => {
    if (!lesson) return;
    toggleFavoriteLesson(lesson.id);
    await dbToggleFavorite(lesson.id);
    queryClient.invalidateQueries({ queryKey: ['favorites'] });
  };

  if (!lesson) {
    return (
      <View style={[styles.loadingWrap, { backgroundColor: colors.background }]}>
        <Text style={{ color: colors.textSecondary }}>Loading lesson...</Text>
      </View>
    );
  }

  const barWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {/* Live Reading Progress Bar */}
      <View style={[styles.topProgressTrack, { backgroundColor: colors.border }]}>
        <Animated.View
          style={[styles.topProgressFill, { width: barWidth, backgroundColor: colors.gold }]}
        />
      </View>

      <ScrollView
        contentContainerStyle={styles.container}
        onScroll={handleScroll}
        scrollEventThrottle={120}
      >
        <Animated.View
          style={[
            styles.heroCard,
            {
              backgroundColor: colors.heroBg,
              opacity: heroFade,
              transform: [{ translateY: heroSlide }],
            },
          ]}
        >
          <View style={styles.heroBadges}>
            <Pressable
              onPress={() => router.push(`/category/${lesson.category_id}`)}
              style={styles.topicPill}
            >
              <Text style={styles.topicPillText}>{lesson.category_name}</Text>
            </Pressable>
            {lesson.part ? (
              <View style={styles.partPill}>
                <Text style={styles.partPillText}>ክፍል {lesson.part}</Text>
              </View>
            ) : null}
          </View>

          <Text style={styles.heroTitle}>{lesson.title}</Text>
          <Text style={styles.heroSpeaker}>{lesson.speaker}</Text>
          {lesson.series_title ? (
            <Pressable onPress={() => router.push(`/series/${lesson.series_id}`)}>
              <Text style={styles.heroSeries}>{lesson.series_title} →</Text>
            </Pressable>
          ) : null}

          <View style={styles.heroActions}>
            {lesson.audio_url ? (
              <Pressable onPress={() => playLesson(lesson)} style={styles.primaryAction}>
                <MaterialCommunityIcons name="play" size={18} color="#0B5D4B" />
                <Text style={styles.primaryActionText}>Play Audio</Text>
              </Pressable>
            ) : lesson.telegram_url ? (
              <Pressable
                onPress={() => Linking.openURL(lesson.telegram_url)}
                style={styles.primaryAction}
              >
                <MaterialCommunityIcons name="send" size={16} color="#0B5D4B" />
                <Text style={styles.primaryActionText}>Audio on Telegram</Text>
              </Pressable>
            ) : null}

            <Pressable onPress={handleToggleFavorite} style={styles.secondaryAction}>
              <MaterialCommunityIcons
                name={isFavorite ? 'heart' : 'heart-outline'}
                size={18}
                color="#FFFFFF"
              />
            </Pressable>

            <Pressable
              onPress={() =>
                Share.share({
                  message: `${lesson.title}\n\n${lesson.full_text}\n\n— ${lesson.speaker}`,
                })
              }
              style={styles.secondaryAction}
            >
              <MaterialCommunityIcons name="share-variant-outline" size={18} color="#FFFFFF" />
            </Pressable>
          </View>
        </Animated.View>

        {/* Full unshortened lesson content */}
        <View style={styles.body}>
          {blocks.map((block) => (
            <BlockCard key={block.id} block={block} colors={colors} fontScale={fontScale} />
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  loadingWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  topProgressTrack: { height: 4, width: '100%' },
  topProgressFill: { height: 4 },
  container: { padding: 16, paddingBottom: 48 },
  heroCard: {
    borderRadius: 20,
    padding: 20,
    marginBottom: 20,
  },
  heroBadges: { flexDirection: 'row', gap: 8, marginBottom: 10 },
  topicPill: {
    backgroundColor: 'rgba(255,255,255,0.16)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  topicPillText: { color: '#FBF7EC', fontSize: 12, fontWeight: '700' },
  partPill: {
    borderWidth: 1,
    borderColor: '#C9A227',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  partPillText: { color: '#C9A227', fontSize: 12, fontWeight: '700' },
  heroTitle: { color: '#FFFFFF', fontSize: 20, fontWeight: '800', lineHeight: 27 },
  heroSpeaker: { color: '#D3EBE2', fontSize: 13, marginTop: 8, fontWeight: '600' },
  heroSeries: { color: '#C9A227', fontSize: 13, marginTop: 4, fontWeight: '700' },
  heroActions: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 16 },
  primaryAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FBF7EC',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
  },
  primaryActionText: { color: '#0B5D4B', fontWeight: '700', fontSize: 13 },
  secondaryAction: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: { gap: 14 },
  blockLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 },
  blockLabel: { fontSize: 11, fontWeight: '800', letterSpacing: 0.7 },

  // Quran card with gold border & ornamental corners
  quranCard: {
    position: 'relative',
    padding: 18,
    borderRadius: 16,
    borderWidth: 1.5,
  },
  cornerTL: {
    position: 'absolute',
    top: 6,
    left: 6,
    width: 14,
    height: 14,
    borderTopWidth: 3,
    borderLeftWidth: 3,
    borderTopLeftRadius: 6,
  },
  cornerTR: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 14,
    height: 14,
    borderTopWidth: 3,
    borderRightWidth: 3,
    borderTopRightRadius: 6,
  },
  cornerBL: {
    position: 'absolute',
    bottom: 6,
    left: 6,
    width: 14,
    height: 14,
    borderBottomWidth: 3,
    borderLeftWidth: 3,
    borderBottomLeftRadius: 6,
  },
  cornerBR: {
    position: 'absolute',
    bottom: 6,
    right: 6,
    width: 14,
    height: 14,
    borderBottomWidth: 3,
    borderRightWidth: 3,
    borderBottomRightRadius: 6,
  },
  quranText: { lineHeight: 28, fontWeight: '600' },

  // Hadith green-tinted card with label
  hadithCard: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
  },
  hadithBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    marginBottom: 10,
  },
  hadithBadgeText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },
  hadithText: { lineHeight: 25, fontWeight: '500' },

  // Salaf soft cream card with quote mark
  salafCard: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
  },
  quoteMark: { fontSize: 32, lineHeight: 34, fontWeight: '800' },
  salafLabel: { fontSize: 11, fontWeight: '800', marginBottom: 6, letterSpacing: 0.6 },
  salafText: { lineHeight: 24, fontStyle: 'italic' },

  // Wake-up reminder bold highlighted callout
  reminderCard: {
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderLeftWidth: 5,
  },
  reminderText: { lineHeight: 24, fontWeight: '700' },

  proseText: { lineHeight: 25 },
});
