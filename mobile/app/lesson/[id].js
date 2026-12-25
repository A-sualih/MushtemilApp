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
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { fetchLessonById } from '../../src/api/endpoints';
import { dbSaveReadingProgress, dbToggleFavorite } from '../../src/db/database';
import { handleLessonDownloadTap } from '../../src/downloads/downloadActions';
import { parseLessonBlocks } from '../../src/utils/lessonParser';
import { useAudioPlayer } from '../../src/player/useAudioPlayer';
import { useAppStore } from '../../src/store/useAppStore';
import { getThemeColors } from '../../src/theme/colors';
import { getFontFamily, hasArabicScript, hasEthiopicScript } from '../../src/theme/typography';
import { MiniPlayer } from '../../src/components/MiniPlayer';
import {
  BismillahBanner,
  GeometricStar,
  GeometricWatermark,
  OrnamentDivider,
} from '../../src/components/IslamicDecor';

function formatPlayerTime(sec = 0) {
  if (!Number.isFinite(sec) || sec <= 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

function BlockCard({ block, colors, fontScale, fontStyle }) {
  if (block.type === 'quran') {
    const pureArabic = hasArabicScript(block.text) && !hasEthiopicScript(block.text);
    return (
      <View
        style={[
          styles.quranCard,
          {
            backgroundColor: colors.surface,
            borderColor: `${colors.gold}88`,
            shadowColor: colors.shadow,
          },
        ]}
      >
        <View style={[styles.quranInnerFrame, { borderColor: `${colors.gold}38` }]}>
          {/* Ornamental Corners */}
          <View style={[styles.cornerTL, { borderColor: colors.gold }]} />
          <View style={[styles.cornerTR, { borderColor: colors.gold }]} />
          <View style={[styles.cornerBL, { borderColor: colors.gold }]} />
          <View style={[styles.cornerBR, { borderColor: colors.gold }]} />

          <View style={styles.quranHeader}>
            <GeometricStar size={14} color={colors.gold} strokeWidth={1.2} centerDot />
            <Text style={[styles.quranLabel, { color: colors.goldText }]}>
              QURAN • ቁርኣን
            </Text>
            <GeometricStar size={14} color={colors.gold} strokeWidth={1.2} centerDot />
          </View>

          <Text
            style={[
              styles.quranText,
              {
                color: colors.text,
                fontSize: (pureArabic ? 20 : 17.5) * fontScale,
                lineHeight: (pureArabic ? 36 : 31) * fontScale,
                textAlign: pureArabic ? 'center' : 'left',
                fontFamily: getFontFamily(fontStyle, 'arabic', block.text),
              },
            ]}
          >
            {block.text}
          </Text>
        </View>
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
            borderColor: `${colors.primary}38`,
            borderLeftColor: colors.primary,
            shadowColor: colors.shadow,
          },
        ]}
      >
        <View style={[styles.hadithBadge, { backgroundColor: colors.primary }]}>
          <MaterialCommunityIcons name="script-text-outline" size={13} color="#FFFFFF" />
          <Text style={styles.hadithBadgeText}>HADITH • ሐዲስ</Text>
        </View>
        <Text
          style={[
            styles.hadithText,
            {
              color: colors.text,
              fontSize: 15.5 * fontScale,
              lineHeight: 27 * fontScale,
              fontFamily: getFontFamily(fontStyle, 'body', block.text),
            },
          ]}
        >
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
            shadowColor: colors.shadow,
          },
        ]}
      >
        <View style={styles.salafTop}>
          <Text style={[styles.quoteMark, { color: colors.gold }]}>❝</Text>
          <Text style={[styles.salafLabel, { color: colors.goldText }]}>
            SALAF SAYING • ከቀደምቶች
          </Text>
        </View>
        <Text
          style={[
            styles.salafText,
            {
              color: colors.text,
              fontSize: 15.5 * fontScale,
              lineHeight: 26 * fontScale,
              fontFamily: getFontFamily(fontStyle, 'quote', block.text),
            },
          ]}
        >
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
            borderColor: `${colors.gold}55`,
            shadowColor: colors.shadow,
          },
        ]}
      >
        <View style={styles.reminderHeader}>
          <View style={[styles.reminderIconWrap, { backgroundColor: colors.goldSoft }]}>
            <MaterialCommunityIcons name="bell-ring-outline" size={16} color={colors.goldText} />
          </View>
          <Text style={[styles.reminderLabel, { color: colors.goldText }]}>
            WAKE-UP REMINDER • ማሳሰቢያ
          </Text>
        </View>
        <Text
          style={[
            styles.reminderText,
            {
              color: colors.text,
              fontSize: 15.5 * fontScale,
              lineHeight: 26 * fontScale,
              fontFamily: getFontFamily(fontStyle, 'heading', block.text),
            },
          ]}
        >
          {block.text}
        </Text>
      </View>
    );
  }

  return (
    <Text
      style={[
        styles.proseText,
        {
          color: colors.text,
          fontSize: 15.5 * fontScale,
          lineHeight: 27 * fontScale,
          fontFamily: getFontFamily(fontStyle, 'body', block.text),
        },
      ]}
    >
      {block.text}
    </Text>
  );
}

export default function LessonDetailScreen() {
  const { id, autoplay } = useLocalSearchParams();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const [readRatio, setReadRatio] = useState(0);
  const [inlineBarWidth, setInlineBarWidth] = useState(0);
  const autoPlayedRef = useRef(false);
  const progressAnim = useRef(new Animated.Value(0)).current;
  const heroFade = useRef(new Animated.Value(0)).current;
  const heroSlide = useRef(new Animated.Value(12)).current;

  const theme = useAppStore((s) => s.theme);
  const colorStyle = useAppStore((s) => s.colorStyle);
  const fontStyle = useAppStore((s) => s.fontStyle);
  const fontScale = useAppStore((s) => s.fontScale);
  const favoriteLessonIds = useAppStore((s) => s.favoriteLessonIds);
  const toggleFavoriteLesson = useAppStore((s) => s.toggleFavoriteLesson);
  const downloadRecord = useAppStore((s) => (id ? s.downloads[String(id)] : null));
  const colors = getThemeColors(theme, colorStyle);
  const {
    currentTrack,
    isPlaying,
    position,
    duration,
    playLesson,
    togglePlayPause,
    seekBy,
    seekTo,
  } = useAudioPlayer();

  const { data: lesson } = useQuery({
    queryKey: ['lesson', id],
    queryFn: () => fetchLessonById(id),
    enabled: Boolean(id),
  });

  const isCurrentLesson = Boolean(lesson && currentTrack?.id === lesson.id);

  useEffect(() => {
    autoPlayedRef.current = false;
  }, [id]);

  useEffect(() => {
    if (
      autoplay === '1' &&
      lesson &&
      lesson.audio_url &&
      !autoPlayedRef.current &&
      currentTrack?.id !== lesson.id
    ) {
      autoPlayedRef.current = true;
      playLesson(lesson);
    }
  }, [autoplay, lesson, currentTrack?.id, playLesson]);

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
  const dlStatus = downloadRecord?.status;
  const dlProgress = downloadRecord?.progress || 0;
  const sizeLabel = downloadRecord?.sizeMb || lesson?.size_mb || 0;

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

  const handleShare = () => {
    if (!lesson) return;
    Share.share({
      message: `${lesson.title}\n\n${lesson.full_text}\n\n— ${lesson.speaker}`,
    });
  };

  if (!lesson) {
    return (
      <View style={[styles.loadingWrap, { backgroundColor: colors.background }]}>
        <GeometricStar size={44} color={colors.gold} opacity={0.5} innerRing />
        <Text style={{ color: colors.textSecondary, marginTop: 12 }}>Loading lesson...</Text>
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
      <View style={[styles.topProgressTrack, { backgroundColor: colors.divider }]}>
        <Animated.View
          style={[styles.topProgressFill, { width: barWidth, backgroundColor: colors.gold }]}
        />
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.container,
          currentTrack && currentTrack.id !== lesson.id && { paddingBottom: 112 },
        ]}
        onScroll={handleScroll}
        scrollEventThrottle={120}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View
          style={[
            styles.heroWrap,
            {
              shadowColor: colors.shadow,
              opacity: heroFade,
              transform: [{ translateY: heroSlide }],
            },
          ]}
        >
          <LinearGradient
            colors={colors.heroGradient}
            start={{ x: 0.05, y: 0 }}
            end={{ x: 0.95, y: 1 }}
            style={styles.heroCard}
          >
            <GeometricWatermark
              color={colors.heroAccent}
              size={180}
              opacity={0.12}
              style={{ top: -40, right: -45 }}
            />

            <View style={styles.heroBadges}>
              <Pressable
                onPress={() => router.push(`/category/${lesson.category_id}`)}
                style={[styles.topicPill, { backgroundColor: colors.glassBg, borderColor: colors.glassBorder }]}
              >
                <Text
                  style={[
                    styles.topicPillText,
                    { fontFamily: getFontFamily(fontStyle, 'semibold', lesson.category_name) },
                  ]}
                >
                  {lesson.category_name}
                </Text>
              </Pressable>
              {lesson.part ? (
                <View style={[styles.partPill, { borderColor: colors.heroAccent }]}>
                  <Text style={[styles.partPillText, { color: colors.heroAccent }]}>
                    ክፍል {lesson.part}
                  </Text>
                </View>
              ) : null}
            </View>

            <Text
              style={[
                styles.heroTitle,
                { fontFamily: getFontFamily(fontStyle, 'heading', lesson.title) },
              ]}
            >
              {lesson.title}
            </Text>

            <View style={styles.heroMetaRow}>
              <MaterialCommunityIcons name="account-voice" size={14} color={colors.heroAccent} />
              <Text
                style={[
                  styles.heroSpeaker,
                  { fontFamily: getFontFamily(fontStyle, 'semibold', lesson.speaker) },
                ]}
              >
                {lesson.speaker}
                {sizeLabel > 0 && lesson.audio_url ? ` • ${sizeLabel} MB` : ''}
              </Text>
            </View>

            {lesson.series_title ? (
              <Pressable
                onPress={() => router.push(`/series/${lesson.series_id}`)}
                style={[styles.seriesLinkPill, { backgroundColor: 'rgba(255,255,255,0.1)' }]}
              >
                <MaterialCommunityIcons name="book-open-page-variant" size={14} color={colors.heroAccent} />
                <Text
                  style={[
                    styles.heroSeries,
                    {
                      color: colors.heroAccent,
                      fontFamily: getFontFamily(fontStyle, 'semibold', lesson.series_title),
                    },
                  ]}
                  numberOfLines={1}
                >
                  {lesson.series_title}
                </Text>
                <MaterialCommunityIcons name="chevron-right" size={16} color={colors.heroAccent} />
              </Pressable>
            ) : null}

            <View style={styles.heroActions}>
              {lesson.audio_url ? (
                <Pressable
                  onPress={() => {
                    if (isCurrentLesson) {
                      togglePlayPause();
                    } else {
                      playLesson(lesson);
                    }
                  }}
                  style={[styles.primaryAction, { backgroundColor: colors.heroAccent }]}
                >
                  <MaterialCommunityIcons
                    name={isCurrentLesson && isPlaying ? 'pause' : 'play'}
                    size={18}
                    color={colors.heroBg}
                  />
                  <Text style={[styles.primaryActionText, { color: colors.heroBg }]}>
                    {isCurrentLesson && isPlaying
                      ? 'Pause'
                      : dlStatus === 'completed'
                      ? 'Play Offline'
                      : 'Play Audio'}
                  </Text>
                </Pressable>
              ) : lesson.telegram_url ? (
                <Pressable
                  onPress={() => Linking.openURL(lesson.telegram_url)}
                  style={[styles.primaryAction, { backgroundColor: colors.heroAccent }]}
                >
                  <MaterialCommunityIcons name="send" size={15} color={colors.heroBg} />
                  <Text style={[styles.primaryActionText, { color: colors.heroBg }]}>
                    Audio on Telegram
                  </Text>
                </Pressable>
              ) : null}

              {lesson.audio_url ? (
                <Pressable
                  onPress={() => handleLessonDownloadTap(lesson)}
                  style={[
                    styles.secondaryAction,
                    {
                      backgroundColor:
                        dlStatus === 'completed' ? 'rgba(255,255,255,0.22)' : colors.glassBg,
                      borderColor:
                        dlStatus === 'completed' ? colors.heroAccent : colors.glassBorder,
                    },
                  ]}
                  accessibilityLabel={
                    dlStatus === 'completed'
                      ? 'Saved offline'
                      : dlStatus === 'downloading'
                      ? `Downloading ${dlProgress}%`
                      : 'Download offline'
                  }
                >
                  {dlStatus === 'downloading' ? (
                    <Text style={[styles.dlBadgePct, { color: colors.heroAccent }]}>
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
                      size={19}
                      color={dlStatus === 'completed' ? colors.heroAccent : '#FFFFFF'}
                    />
                  )}
                </Pressable>
              ) : null}

              <Pressable
                onPress={handleToggleFavorite}
                style={[styles.secondaryAction, { backgroundColor: colors.glassBg, borderColor: colors.glassBorder }]}
              >
                <MaterialCommunityIcons
                  name={isFavorite ? 'heart' : 'heart-outline'}
                  size={19}
                  color={isFavorite ? colors.heroAccent : '#FFFFFF'}
                />
              </Pressable>

              <Pressable
                onPress={handleShare}
                style={[styles.secondaryAction, { backgroundColor: colors.glassBg, borderColor: colors.glassBorder }]}
              >
                <MaterialCommunityIcons name="share-variant-outline" size={19} color="#FFFFFF" />
              </Pressable>
            </View>

            {/* Inline Live Audio Controls when playing this lesson */}
            {isCurrentLesson ? (
              <View style={styles.inlinePlayer}>
                <Pressable
                  onLayout={(e) => setInlineBarWidth(e.nativeEvent.layout.width)}
                  onPress={(e) => {
                    if (inlineBarWidth <= 0 || duration <= 0) return;
                    const r = Math.min(1, Math.max(0, e.nativeEvent.locationX / inlineBarWidth));
                    seekTo(r * duration);
                  }}
                  hitSlop={{ top: 8, bottom: 8 }}
                  style={styles.inlineBarTrack}
                >
                  <View
                    style={[
                      styles.inlineBarFill,
                      {
                        width: `${duration > 0 ? Math.min(100, (position / duration) * 100) : 0}%`,
                        backgroundColor: colors.heroAccent,
                      },
                    ]}
                  />
                </Pressable>
                <View style={styles.inlinePlayerRow}>
                  <Text style={styles.inlineTime}>
                    {formatPlayerTime(position)} / {formatPlayerTime(duration)}
                  </Text>
                  <View style={styles.inlineControls}>
                    <Pressable onPress={() => seekBy(-15)} hitSlop={8}>
                      <MaterialCommunityIcons name="rewind-15" size={20} color="#FFFDF7" />
                    </Pressable>
                    <Pressable onPress={() => seekBy(15)} hitSlop={8}>
                      <MaterialCommunityIcons name="fast-forward-15" size={20} color="#FFFDF7" />
                    </Pressable>
                    <Pressable
                      onPress={() => router.push('/player')}
                      style={[styles.fullPlayerChip, { borderColor: colors.heroAccent }]}
                    >
                      <MaterialCommunityIcons name="arrow-expand" size={13} color={colors.heroAccent} />
                      <Text style={[styles.fullPlayerChipText, { color: colors.heroAccent }]}>
                        Player
                      </Text>
                    </Pressable>
                  </View>
                </View>
              </View>
            ) : null}
          </LinearGradient>
        </Animated.View>

        {/* Illuminating Bismillah Banner */}
        <BismillahBanner colors={colors} />

        {/* Full unshortened lesson content */}
        <View style={styles.body}>
          {blocks.map((block) => (
            <BlockCard
              key={block.id}
              block={block}
              colors={colors}
              fontScale={fontScale}
              fontStyle={fontStyle}
            />
          ))}
        </View>

        {/* Manuscript Closing Ornament & Footer Actions */}
        <OrnamentDivider
          color={colors.gold}
          lineColor={colors.border}
          label="تمّ بحمد الله"
          style={{ marginTop: 28, marginBottom: 16 }}
        />

        <View style={styles.footerActions}>
          <Pressable
            onPress={handleToggleFavorite}
            style={[
              styles.footerBtn,
              {
                backgroundColor: isFavorite ? colors.goldSoft : colors.surface,
                borderColor: isFavorite ? colors.gold : colors.border,
              },
            ]}
          >
            <MaterialCommunityIcons
              name={isFavorite ? 'heart' : 'heart-outline'}
              size={18}
              color={isFavorite ? colors.goldText : colors.text}
            />
            <Text style={[styles.footerBtnText, { color: isFavorite ? colors.goldText : colors.text }]}>
              {isFavorite ? 'Saved' : 'Save Lesson'}
            </Text>
          </Pressable>

          <Pressable
            onPress={handleShare}
            style={[
              styles.footerBtn,
              { backgroundColor: colors.primary, borderColor: colors.primary },
            ]}
          >
            <MaterialCommunityIcons name="share-variant-outline" size={18} color="#FFFFFF" />
            <Text style={[styles.footerBtnText, { color: '#FFFFFF' }]}>Share</Text>
          </Pressable>
        </View>
      </ScrollView>

      {currentTrack && currentTrack.id !== lesson.id ? (
        <View
          pointerEvents="box-none"
          style={[styles.miniPlayerDock, { paddingBottom: Math.max(insets.bottom, 10) }]}
        >
          <MiniPlayer />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  loadingWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  topProgressTrack: { height: 3.5, width: '100%' },
  topProgressFill: { height: 3.5 },
  container: { padding: 16, paddingBottom: 48 },
  heroWrap: {
    borderRadius: 26,
    marginBottom: 16,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 18,
    elevation: 6,
  },
  heroCard: {
    borderRadius: 26,
    padding: 20,
    overflow: 'hidden',
    position: 'relative',
  },
  heroBadges: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  topicPill: {
    paddingHorizontal: 11,
    paddingVertical: 4.5,
    borderRadius: 999,
    borderWidth: 1,
  },
  topicPillText: { color: '#FFFDF7', fontSize: 12 },
  partPill: {
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  partPillText: { fontSize: 11.5, fontFamily: 'PlusJakartaSans_700Bold' },
  heroTitle: { color: '#FFFFFF', fontSize: 21, lineHeight: 30 },
  heroMetaRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10 },
  heroSpeaker: { color: 'rgba(255,253,247,0.88)', fontSize: 13 },
  seriesLinkPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 10,
    marginTop: 10,
    maxWidth: '100%',
  },
  heroSeries: { fontSize: 12.5, flexShrink: 1 },
  heroActions: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 18 },
  primaryAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 14,
  },
  primaryActionText: { fontSize: 13.5, fontFamily: 'PlusJakartaSans_700Bold' },
  secondaryAction: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dlBadgePct: {
    fontSize: 10.5,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
  },
  inlinePlayer: {
    marginTop: 14,
    padding: 12,
    borderRadius: 14,
    backgroundColor: 'rgba(0,0,0,0.22)',
  },
  inlineBarTrack: {
    height: 5,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.2)',
    overflow: 'hidden',
  },
  inlineBarFill: {
    height: 5,
    borderRadius: 3,
  },
  inlinePlayerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 9,
  },
  inlineTime: {
    color: 'rgba(255,250,236,0.88)',
    fontSize: 11.5,
    fontFamily: 'PlusJakartaSans_600SemiBold',
  },
  inlineControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  fullPlayerChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 3.5,
  },
  fullPlayerChipText: {
    fontSize: 10.5,
    fontFamily: 'PlusJakartaSans_700Bold',
  },
  miniPlayerDock: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },
  body: { gap: 16 },

  // Illuminated Quran card
  quranCard: {
    padding: 5,
    borderRadius: 20,
    borderWidth: 1.5,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 2,
  },
  quranInnerFrame: {
    position: 'relative',
    paddingHorizontal: 18,
    paddingVertical: 18,
    borderRadius: 15,
    borderWidth: 1,
  },
  cornerTL: {
    position: 'absolute',
    top: 4,
    left: 4,
    width: 12,
    height: 12,
    borderTopWidth: 2.5,
    borderLeftWidth: 2.5,
    borderTopLeftRadius: 4,
  },
  cornerTR: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 12,
    height: 12,
    borderTopWidth: 2.5,
    borderRightWidth: 2.5,
    borderTopRightRadius: 4,
  },
  cornerBL: {
    position: 'absolute',
    bottom: 4,
    left: 4,
    width: 12,
    height: 12,
    borderBottomWidth: 2.5,
    borderLeftWidth: 2.5,
    borderBottomLeftRadius: 4,
  },
  cornerBR: {
    position: 'absolute',
    bottom: 4,
    right: 4,
    width: 12,
    height: 12,
    borderBottomWidth: 2.5,
    borderRightWidth: 2.5,
    borderBottomRightRadius: 4,
  },
  quranHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 10,
  },
  quranLabel: {
    fontSize: 10.5,
    fontFamily: 'PlusJakartaSans_700Bold',
    letterSpacing: 1.2,
  },
  quranText: { lineHeight: 32 },

  // Hadith scholarly card
  hadithCard: {
    padding: 17,
    borderRadius: 18,
    borderWidth: 1,
    borderLeftWidth: 4.5,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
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
  hadithBadgeText: {
    color: '#FFFFFF',
    fontSize: 10.5,
    fontFamily: 'PlusJakartaSans_700Bold',
    letterSpacing: 0.6,
  },
  hadithText: { lineHeight: 27 },

  // Salaf cream quote card
  salafCard: {
    padding: 17,
    borderRadius: 18,
    borderWidth: 1,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  salafTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  quoteMark: { fontSize: 28, lineHeight: 28 },
  salafLabel: {
    fontSize: 10.5,
    fontFamily: 'PlusJakartaSans_700Bold',
    letterSpacing: 0.8,
  },
  salafText: { lineHeight: 26 },

  // Wake-up reminder callout
  reminderCard: {
    padding: 16,
    borderRadius: 18,
    borderWidth: 1,
    borderLeftWidth: 5,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  reminderHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  reminderIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reminderLabel: {
    fontSize: 10.5,
    fontFamily: 'PlusJakartaSans_700Bold',
    letterSpacing: 0.8,
  },
  reminderText: { lineHeight: 26 },

  proseText: { lineHeight: 27 },
  footerActions: {
    flexDirection: 'row',
    gap: 10,
  },
  footerBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 13,
    borderRadius: 14,
    borderWidth: 1,
  },
  footerBtnText: {
    fontSize: 13.5,
    fontFamily: 'PlusJakartaSans_700Bold',
  },
});
