import React, { useMemo, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import {
  fetchReadingProgressMap,
  fetchSeries,
  fetchSeriesLessons,
  fetchSeriesPdfs,
} from '../../src/api/endpoints';
import {
  cancelSeriesDownload,
  startSeriesDownload,
} from '../../src/downloads/downloadManager';
import { showDownloadErrorAlert } from '../../src/downloads/downloadActions';
import { useAppStore } from '../../src/store/useAppStore';
import { CATEGORY_ACCENTS, getThemeColors } from '../../src/theme/colors';
import { getFontFamily } from '../../src/theme/typography';
import { AnimatedCard } from '../../src/components/AnimatedCard';
import { LessonCard } from '../../src/components/LessonCard';
import { MiniPlayer } from '../../src/components/MiniPlayer';
import { PdfDownloadButton } from '../../src/components/PdfDownloadButton';
import { GeometricWatermark, SectionHeader } from '../../src/components/IslamicDecor';
import { useAudioPlayer } from '../../src/player/useAudioPlayer';

export default function SeriesDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const [batchDownloading, setBatchDownloading] = useState(false);
  const theme = useAppStore((s) => s.theme);
  const colorStyle = useAppStore((s) => s.colorStyle);
  const fontStyle = useAppStore((s) => s.fontStyle);
  const language = useAppStore((s) => s.language);
  const positions = useAppStore((s) => s.positions);
  const downloads = useAppStore((s) => s.downloads);
  const colors = getThemeColors(theme, colorStyle);
  const { currentTrack, playLesson } = useAudioPlayer();

  const seriesQuery = useQuery({ queryKey: ['series'], queryFn: () => fetchSeries() });
  const lessonsQuery = useQuery({
    queryKey: ['seriesLessons', id],
    queryFn: () => fetchSeriesLessons(id),
    enabled: Boolean(id),
  });
  const pdfsQuery = useQuery({
    queryKey: ['seriesPdfs', id],
    queryFn: () => fetchSeriesPdfs(id),
    enabled: Boolean(id),
  });
  const progressMapQuery = useQuery({ queryKey: ['progressMap'], queryFn: fetchReadingProgressMap });

  const series = (seriesQuery.data || []).find((s) => s.id === id);
  const lessons = lessonsQuery.data || [];
  const seriesPdfs = pdfsQuery.data || [];
  const showSeriesMiniPlayer = Boolean(currentTrack && currentTrack.series_id === String(id));
  const progressMap = progressMapQuery.data || {};
  const total = series?.total_parts || lessons.length;
  const playedCount = lessons.filter(
    (l) => positions[l.id]?.completed || (progressMap[l.id] || 0) >= 0.85
  ).length;
  const pct = total > 0 ? Math.min(100, Math.round((playedCount / total) * 100)) : 0;
  const accent = CATEGORY_ACCENTS[series?.category_id] || colors.primary;

  const audioStats = useMemo(() => {
    let audioTotal = 0;
    let downloadedCount = 0;
    let remainingMb = 0;
    for (const l of lessons) {
      if (!l.audio_url) continue;
      audioTotal++;
      if (downloads[l.id]?.status === 'completed') {
        downloadedCount++;
      } else {
        remainingMb += Number(l.size_mb) || 0;
      }
    }
    return {
      audioTotal,
      downloadedCount,
      remaining: Math.max(0, audioTotal - downloadedCount),
      remainingMb: Number(remainingMb.toFixed(1)),
    };
  }, [lessons, downloads]);

  const handleBatchDownload = async () => {
    if (!id || audioStats.audioTotal === 0) return;

    if (batchDownloading) {
      await cancelSeriesDownload(String(id), lessons);
      setBatchDownloading(false);
      return;
    }

    if (audioStats.remaining === 0) {
      Alert.alert('All Saved Offline', 'Every audio lesson in this Kitab is already saved on your device.');
      return;
    }

    const sizeHint = audioStats.remainingMb > 0 ? ` (~${audioStats.remainingMb} MB)` : '';
    Alert.alert(
      'Download Series Offline',
      `Download ${audioStats.remaining} remaining audio lessons${sizeHint}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Download All',
          onPress: async () => {
            setBatchDownloading(true);
            try {
              const res = await startSeriesDownload(String(id), lessons);
              if (res.failed > 0 && !res.cancelled) {
                Alert.alert(
                  'Batch Finished',
                  `Downloaded ${res.completed} lessons. ${res.failed} failed — tap again to retry.`
                );
              }
            } catch (err) {
              showDownloadErrorAlert(err);
            } finally {
              setBatchDownloading(false);
            }
          },
        },
      ]
    );
  };

  const primaryTitle = series ? (language === 'ar' ? series.title_ar : series.title_am) : '';
  const secondaryTitle = series ? (language === 'ar' ? series.title_am : series.title_ar) : '';
  const offlinePct =
    audioStats.audioTotal > 0
      ? Math.round((audioStats.downloadedCount / audioStats.audioTotal) * 100)
      : 0;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <FlatList
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.container, showSeriesMiniPlayer && { paddingBottom: 112 }]}
        initialNumToRender={10}
        maxToRenderPerBatch={10}
        windowSize={7}
        removeClippedSubviews
        ListHeaderComponent={
          series ? (
            <>
              <View style={[styles.headerWrap, { shadowColor: colors.shadow }]}>
                <LinearGradient
                  colors={[accent, colors.heroGradient[0]]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.header}
                >
                  <GeometricWatermark
                    color={colors.heroAccent}
                    size={170}
                    opacity={0.14}
                    style={{ top: -40, right: -40 }}
                  />

                  <View style={styles.topMeta}>
                    <View style={styles.bookCrest}>
                      <MaterialCommunityIcons name="book-open-page-variant" size={22} color={colors.heroAccent} />
                    </View>
                    <View style={[styles.partsPill, { borderColor: colors.heroAccent }]}>
                      <Text style={[styles.partsPillText, { color: colors.heroAccent }]}>
                        {total} ክፍሎች
                      </Text>
                    </View>
                  </View>

                  <Text
                    style={[
                      styles.title,
                      { fontFamily: getFontFamily(fontStyle, 'heading', primaryTitle) },
                    ]}
                  >
                    {primaryTitle}
                  </Text>
                  {secondaryTitle && secondaryTitle !== primaryTitle ? (
                    <Text
                      style={[
                        styles.subTitle,
                        { fontFamily: getFontFamily(fontStyle, 'arabic', secondaryTitle) },
                      ]}
                    >
                      {secondaryTitle}
                    </Text>
                  ) : null}

                  <View style={styles.authorRow}>
                    <MaterialCommunityIcons name="account-voice" size={14} color={colors.heroAccent} />
                    <Text
                      style={[
                        styles.author,
                        { fontFamily: getFontFamily(fontStyle, 'body', series.author) },
                      ]}
                    >
                      {series.author}
                      {series.book_author ? ` • ${series.book_author}` : ''}
                    </Text>
                  </View>

                  <View style={styles.progressBox}>
                    <View style={styles.progressLabelRow}>
                      <Text style={styles.progressText}>
                        {t('library.progress', { played: playedCount, total })}
                      </Text>
                      <Text style={[styles.progressPct, { color: colors.heroAccent }]}>
                        {pct}%
                      </Text>
                    </View>
                    <View style={styles.progressTrack}>
                      <View
                        style={[
                          styles.progressFill,
                          { width: `${pct}%`, backgroundColor: colors.heroAccent },
                        ]}
                      />
                    </View>
                  </View>

                  {/* Series Offline Audio Batch Download */}
                  {audioStats.audioTotal > 0 ? (
                    <View style={styles.downloadBox}>
                      <View style={styles.progressLabelRow}>
                        <Text style={styles.progressText}>
                          Offline Audio: {audioStats.downloadedCount} / {audioStats.audioTotal}
                        </Text>
                        <Text style={[styles.progressPct, { color: colors.heroAccent }]}>
                          {offlinePct}%
                        </Text>
                      </View>
                      <Pressable
                        onPress={handleBatchDownload}
                        style={({ pressed }) => [
                          styles.batchBtn,
                          {
                            backgroundColor:
                              audioStats.remaining === 0 && !batchDownloading
                                ? 'rgba(255,255,255,0.18)'
                                : colors.heroAccent,
                            opacity: pressed ? 0.85 : 1,
                          },
                        ]}
                      >
                        <MaterialCommunityIcons
                          name={
                            batchDownloading
                              ? 'pause-circle-outline'
                              : audioStats.remaining === 0
                              ? 'check-circle'
                              : 'download-multiple'
                          }
                          size={18}
                          color={
                            audioStats.remaining === 0 && !batchDownloading
                              ? colors.heroAccent
                              : colors.heroBg
                          }
                        />
                        <Text
                          style={[
                            styles.batchBtnText,
                            {
                              color:
                                audioStats.remaining === 0 && !batchDownloading
                                  ? '#FFFDF7'
                                  : colors.heroBg,
                            },
                          ]}
                        >
                          {batchDownloading
                            ? 'Pause Batch Download'
                            : audioStats.remaining === 0
                            ? 'All Saved Offline'
                            : `Download All (${audioStats.remaining}${
                                audioStats.remainingMb > 0 ? ` • ${audioStats.remainingMb} MB` : ''
                              })`}
                        </Text>
                      </Pressable>
                    </View>
                  ) : null}
                </LinearGradient>
              </View>

              {seriesPdfs.length > 0 ? (
                <View style={{ marginBottom: 18 }}>
                  <SectionHeader
                    title="Kitab PDF"
                    count={seriesPdfs.length}
                    colors={colors}
                    titleFontFamily={getFontFamily(fontStyle, 'heading')}
                  />
                  {seriesPdfs.map((pdf) => (
                    <Pressable
                      key={pdf.id}
                      onPress={() =>
                        router.push({
                          pathname: '/pdf',
                          params: { url: pdf.url, title: pdf.title },
                        })
                      }
                      style={({ pressed }) => [
                        styles.pdfBannerCard,
                        {
                          backgroundColor: colors.surface,
                          borderColor: `${colors.gold}66`,
                          opacity: pressed ? 0.85 : 1,
                        },
                      ]}
                    >
                      <View style={styles.pdfIconWrap}>
                        <MaterialCommunityIcons name="file-pdf-box" size={24} color="#B42318" />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text
                          style={{
                            color: colors.text,
                            fontSize: 13.5,
                            fontFamily: getFontFamily(fontStyle, 'heading', pdf.title),
                          }}
                          numberOfLines={1}
                        >
                          {pdf.title}
                        </Text>
                        <Text style={{ color: colors.textSecondary, fontSize: 11.5, marginTop: 2 }}>
                          {pdf.size_mb > 0 ? `${pdf.size_mb} MB • ` : ''}Open PDF inside app
                        </Text>
                      </View>
                      <PdfDownloadButton url={pdf.url} size={34} />
                    </Pressable>
                  ))}
                </View>
              ) : null}

              <SectionHeader
                title="Lessons in this Kitab"
                count={lessons.length}
                colors={colors}
                titleFontFamily={getFontFamily(fontStyle, 'heading')}
              />
            </>
          ) : null
        }
        data={lessons}
        keyExtractor={(item) => item.id}
        renderItem={({ item, index }) =>
          index < 12 ? (
            <AnimatedCard index={index}>
              <LessonCard
                lesson={item}
                progressRatio={progressMap[item.id] || 0}
                onPlay={playLesson}
              />
            </AnimatedCard>
          ) : (
            <LessonCard
              lesson={item}
              progressRatio={progressMap[item.id] || 0}
              onPlay={playLesson}
            />
          )
        }
      />
      {showSeriesMiniPlayer ? (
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
  container: { padding: 16, paddingBottom: 40 },
  headerWrap: {
    borderRadius: 24,
    marginBottom: 20,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 16,
    elevation: 5,
  },
  header: {
    padding: 20,
    borderRadius: 24,
    overflow: 'hidden',
    position: 'relative',
  },
  topMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  bookCrest: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  partsPill: {
    borderWidth: 1,
    paddingHorizontal: 11,
    paddingVertical: 4,
    borderRadius: 999,
  },
  partsPillText: {
    fontSize: 11.5,
    fontFamily: 'PlusJakartaSans_700Bold',
  },
  title: { color: '#FFFFFF', fontSize: 21, lineHeight: 29 },
  subTitle: { color: 'rgba(255,250,236,0.82)', fontSize: 16, marginTop: 3, lineHeight: 25 },
  authorRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10 },
  author: { color: 'rgba(255,253,247,0.86)', fontSize: 12.5, flex: 1 },
  progressBox: {
    marginTop: 16,
    backgroundColor: 'rgba(0,0,0,0.2)',
    borderRadius: 14,
    padding: 12,
  },
  downloadBox: {
    marginTop: 10,
    backgroundColor: 'rgba(0,0,0,0.18)',
    borderRadius: 14,
    padding: 12,
  },
  progressLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 7,
  },
  progressText: { color: '#FFFDF7', fontSize: 12, fontFamily: 'PlusJakartaSans_600SemiBold' },
  progressPct: { fontSize: 12.5, fontFamily: 'PlusJakartaSans_800ExtraBold' },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.22)',
    overflow: 'hidden',
  },
  progressFill: {
    height: 6,
    borderRadius: 3,
  },
  batchBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 11,
    borderRadius: 12,
  },
  batchBtnText: {
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_700Bold',
  },
  miniPlayerDock: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },
  pdfBannerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 8,
  },
  pdfIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#9F2B2B1A',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
