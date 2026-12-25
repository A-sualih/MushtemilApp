import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  FlatList,
  Linking,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import {
  fetchCategories,
  fetchContinueReading,
  fetchLatestLessons,
  fetchPdfs,
  fetchReadingProgressMap,
  fetchSeries,
} from '../../src/api/endpoints';
import { syncNewLessonsFromTelegram } from '../../src/services/telegramSync';
import { checkForAppUpdate } from '../../src/services/updateChecker';
import { getDownloadedStorageStats } from '../../src/downloads/downloadManager';
import { handleLessonDownloadTap } from '../../src/downloads/downloadActions';
import { useAudioPlayer } from '../../src/player/useAudioPlayer';
import { useAppStore } from '../../src/store/useAppStore';
import { CATEGORY_ACCENTS, getThemeColors } from '../../src/theme/colors';
import { getFontFamily } from '../../src/theme/typography';
import { AnimatedCard } from '../../src/components/AnimatedCard';
import { LessonCard } from '../../src/components/LessonCard';
import { CategoryCard } from '../../src/components/CategoryCard';
import { SeriesCard } from '../../src/components/SeriesCard';
import { PdfDownloadButton } from '../../src/components/PdfDownloadButton';
import {
  GeometricStar,
  GeometricWatermark,
  OrnamentDivider,
  SectionHeader,
} from '../../src/components/IslamicDecor';

function chunkPairs(list) {
  const rows = [];
  for (let i = 0; i < list.length; i += 2) {
    rows.push(list.slice(i, i + 2));
  }
  return rows;
}

export default function HomeScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const scrollRef = useRef(null);
  const bodyYRef = useRef(0);
  const pdfSectionYRef = useRef(0);
  const queryClient = useQueryClient();
  const [updateInfo, setUpdateInfo] = useState(null);

  useEffect(() => {
    let mounted = true;
    checkForAppUpdate()
      .then((res) => {
        if (mounted && res?.hasUpdate) {
          setUpdateInfo(res);
        }
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  const handleUpdatePress = () => {
    if (!updateInfo) return;
    Alert.alert(
      `Update Available (v${updateInfo.latestVersion})`,
      updateInfo.notes || 'A newer version of the app is ready to download.',
      [
        { text: 'Later', style: 'cancel' },
        {
          text: updateInfo.downloadUrl ? 'Download Update' : 'OK',
          onPress: () => {
            if (updateInfo.downloadUrl) {
              Linking.openURL(updateInfo.downloadUrl);
            }
          },
        },
      ]
    );
  };

  const theme = useAppStore((s) => s.theme);
  const setTheme = useAppStore((s) => s.setTheme);
  const colorStyle = useAppStore((s) => s.colorStyle);
  const fontStyle = useAppStore((s) => s.fontStyle);
  const language = useAppStore((s) => s.language);
  const setLanguage = useAppStore((s) => s.setLanguage);
  const downloads = useAppStore((s) => s.downloads);
  const syncStatus = useAppStore((s) => s.syncStatus);
  const setSyncStatus = useAppStore((s) => s.setSyncStatus);
  const colors = getThemeColors(theme, colorStyle);
  const isDark = theme === 'dark';
  const { playLesson } = useAudioPlayer();

  const categoriesQuery = useQuery({ queryKey: ['categories'], queryFn: fetchCategories });
  const seriesQuery = useQuery({ queryKey: ['series'], queryFn: () => fetchSeries() });
  const pdfsQuery = useQuery({ queryKey: ['pdfs'], queryFn: () => fetchPdfs() });
  const latestQuery = useQuery({ queryKey: ['latestLessons'], queryFn: () => fetchLatestLessons(20) });
  const continueQuery = useQuery({ queryKey: ['continueReading'], queryFn: fetchContinueReading });
  const progressMapQuery = useQuery({ queryKey: ['progressMap'], queryFn: fetchReadingProgressMap });

  const categories = categoriesQuery.data || [];
  const seriesList = seriesQuery.data || [];
  const pdfs = pdfsQuery.data || [];
  const latestLessons = latestQuery.data || [];
  const continueList = continueQuery.data || [];
  const progressMap = progressMapQuery.data || {};
  const totalLessonsCount = categories.reduce((sum, cat) => sum + (cat.item_count || 0), 0);
  const storageStats = useMemo(() => getDownloadedStorageStats(downloads), [downloads]);

  // Deterministic daily spotlight audio lesson
  const dayIdx = new Date().getDate() % Math.max(1, latestLessons.length);
  const featuredLesson = latestLessons[dayIdx] || null;
  const featuredDl = featuredLesson ? downloads[featuredLesson.id] : null;
  const topicRows = chunkPairs(categories);

  const handleManualSync = async () => {
    if (syncStatus.isSyncing) return;
    setSyncStatus({ isSyncing: true, statusText: 'Checking Hugging Face...' });
    try {
      const res = await syncNewLessonsFromTelegram({ onProgress: (p) => setSyncStatus(p) });
      setSyncStatus({
        isSyncing: false,
        lastSyncedAt: Date.now(),
        failedPosts: res.failedPosts,
        statusText: res.statusText || 'Up to date',
      });
      queryClient.invalidateQueries();
    } catch {
      setSyncStatus({ isSyncing: false, statusText: 'Offline — using saved catalog' });
    }
  };

  const scrollToPdfs = () => {
    const targetY = bodyYRef.current + pdfSectionYRef.current;
    if (targetY > 0) {
      scrollRef.current?.scrollTo({ y: Math.max(0, targetY - 16), animated: true });
    }
  };

  return (
    <ScrollView
      ref={scrollRef}
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={syncStatus.isSyncing}
          onRefresh={handleManualSync}
          tintColor={colors.heroAccent}
          colors={[colors.primary]}
        />
      }
    >
      {/* Curved Jewel Islamic Hero Header */}
      <LinearGradient
        colors={colors.heroGradient}
        start={{ x: 0.02, y: 0 }}
        end={{ x: 0.98, y: 1 }}
        style={[
          styles.headerBanner,
          { paddingTop: Math.max(insets.top + 14, 24) },
        ]}
      >
        <GeometricWatermark
          color={colors.heroAccent}
          size={230}
          opacity={0.13}
          style={styles.headerWatermarkRight}
        />
        <GeometricStar
          size={110}
          color={colors.heroAccent}
          opacity={0.08}
          strokeWidth={1.1}
          innerRing
          style={styles.headerStarLeft}
        />

        {/* Brand Crest Row */}
        <View style={styles.greetingRow}>
          <View style={styles.brandRow}>
            <View
              style={[
                styles.brandCrest,
                { backgroundColor: 'rgba(255,255,255,0.12)', borderColor: `${colors.heroAccent}66` },
              ]}
            >
              <MaterialCommunityIcons name="mosque" size={24} color={colors.heroAccent} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.greetingAr, { color: colors.heroAccent }]}>
                السَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللَّهِ
              </Text>
              <Text
                style={[
                  styles.greetingTitle,
                  { fontFamily: getFontFamily(fontStyle, 'heading', t('home.greeting')) },
                ]}
              >
                {t('home.greeting')}
              </Text>
              <Text style={styles.greetingSub}>ሸይኽ አቡ ኒብራስ ሙስጦፋ • Audio Library</Text>
            </View>
          </View>

          <View style={styles.headerRightCol}>
            <View style={styles.headerTopActions}>
              {updateInfo?.hasUpdate ? (
                <Pressable
                  onPress={handleUpdatePress}
                  style={({ pressed }) => [
                    styles.updateBadgeBtn,
                    {
                      backgroundColor: colors.heroAccent,
                      opacity: pressed ? 0.8 : 1,
                    },
                  ]}
                  accessibilityLabel={`Update available version ${updateInfo.latestVersion}`}
                >
                  <MaterialCommunityIcons
                    name="arrow-down-bold-circle-outline"
                    size={15}
                    color={colors.heroBg}
                  />
                  <Text style={[styles.updateBadgeText, { color: colors.heroBg }]}>
                    Update
                  </Text>
                </Pressable>
              ) : null}

              <Pressable
                onPress={() => setTheme(isDark ? 'light' : 'dark')}
                style={({ pressed }) => [
                  styles.themeToggleBtn,
                  {
                    backgroundColor: colors.glassBg,
                    borderColor: colors.glassBorder,
                    opacity: pressed ? 0.78 : 1,
                  },
                ]}
                accessibilityLabel={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              >
                <MaterialCommunityIcons
                  name={isDark ? 'white-balance-sunny' : 'moon-waning-crescent'}
                  size={15}
                  color={colors.heroAccent}
                />
              </Pressable>

              <Pressable
                onPress={handleManualSync}
                style={({ pressed }) => [
                  styles.syncPill,
                  {
                    backgroundColor: colors.glassBg,
                    borderColor: colors.glassBorder,
                    opacity: pressed ? 0.78 : 1,
                  },
                ]}
              >
                <MaterialCommunityIcons
                  name={syncStatus.isSyncing ? 'sync' : 'cloud-check-outline'}
                  size={15}
                  color={colors.heroAccent}
                />
                <Text style={styles.syncPillText}>
                  {syncStatus.isSyncing ? 'Sync...' : 'Live'}
                </Text>
              </Pressable>
            </View>

            <View
              style={[
                styles.langSwitch,
                { backgroundColor: 'rgba(255,255,255,0.1)', borderColor: colors.glassBorder },
              ]}
            >
              {[
                { code: 'am', label: 'አማ' },
                { code: 'ar', label: 'ع' },
                { code: 'en', label: 'EN' },
              ].map((opt) => {
                const active = language === opt.code;
                return (
                  <Pressable
                    key={opt.code}
                    onPress={() => setLanguage(opt.code)}
                    style={[
                      styles.langChip,
                      active && { backgroundColor: colors.heroAccent },
                    ]}
                  >
                    <Text
                      style={[
                        styles.langChipText,
                        { color: active ? colors.heroBg : 'rgba(255,253,247,0.88)' },
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>

        {/* Live 4-Column Hugging Face Library Stats */}
        <View
          style={[
            styles.statsStrip,
            {
              backgroundColor: 'rgba(255,255,255,0.09)',
              borderColor: 'rgba(255,255,255,0.16)',
            },
          ]}
        >
          <View style={styles.statCell}>
            <MaterialCommunityIcons name="headphones" size={14} color={colors.heroAccent} />
            <Text style={styles.statValue}>{totalLessonsCount || latestLessons.length}</Text>
            <Text style={styles.statLabel}>Audio</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statCell}>
            <MaterialCommunityIcons name="bookshelf" size={14} color={colors.heroAccent} />
            <Text style={styles.statValue}>{seriesList.length}</Text>
            <Text style={styles.statLabel}>Kitabs</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statCell}>
            <MaterialCommunityIcons name="shape-outline" size={14} color={colors.heroAccent} />
            <Text style={styles.statValue}>{categories.length}</Text>
            <Text style={styles.statLabel}>Topics</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statCell}>
            <MaterialCommunityIcons name="file-pdf-box" size={14} color={colors.heroAccent} />
            <Text style={styles.statValue}>{pdfs.length}</Text>
            <Text style={styles.statLabel}>PDFs</Text>
          </View>
        </View>
      </LinearGradient>

      {/* Main Content Body */}
      <View
        style={styles.body}
        onLayout={(e) => {
          bodyYRef.current = e.nativeEvent.layout.y;
        }}
      >
        {/* Floating Quick Action Hub */}
        <View
          style={[
            styles.quickHub,
            {
              backgroundColor: colors.surface,
              borderColor: isDark ? `${colors.gold}38` : colors.border,
              shadowColor: colors.shadow,
            },
          ]}
        >
          {[
            {
              key: 'kitabs',
              label: 'Kitabs',
              icon: 'bookshelf',
              color: '#0B634E',
              onPress: () => router.push('/(tabs)/topics'),
            },
            {
              key: 'search',
              label: 'Search',
              icon: 'magnify',
              color: '#1D4F91',
              onPress: () => router.push('/(tabs)/search'),
            },
            {
              key: 'offline',
              label: storageStats.count > 0 ? `Offline (${storageStats.count})` : 'Offline',
              icon: 'download-circle-outline',
              color: '#A16207',
              onPress: () => router.push('/(tabs)/favorites'),
            },
            {
              key: 'pdfs',
              label: 'PDFs',
              icon: 'file-pdf-box',
              color: '#9F2B2B',
              onPress: scrollToPdfs,
            },
          ].map((item) => (
            <Pressable
              key={item.key}
              onPress={item.onPress}
              style={({ pressed }) => [
                styles.quickHubItem,
                { opacity: pressed ? 0.72 : 1, transform: [{ scale: pressed ? 0.95 : 1 }] },
              ]}
            >
              <View style={[styles.quickHubIcon, { backgroundColor: `${item.color}18`, borderColor: `${item.color}34` }]}>
                <MaterialCommunityIcons name={item.icon} size={21} color={isDark ? colors.heroAccent : item.color} />
              </View>
              <Text style={[styles.quickHubLabel, { color: colors.text }]} numberOfLines={1}>
                {item.label}
              </Text>
            </Pressable>
          ))}
        </View>

        {syncStatus.isSyncing && syncStatus.statusText ? (
          <View
            style={[
              styles.syncBanner,
              { backgroundColor: colors.surfaceAlt, borderColor: `${colors.primary}40` },
            ]}
          >
            <MaterialCommunityIcons name="progress-clock" size={16} color={colors.primary} />
            <Text style={{ color: colors.primary, fontSize: 12.5, flex: 1 }}>
              {syncStatus.statusText}
            </Text>
          </View>
        ) : null}

        {/* Featured Audio Spotlight Card */}
        {featuredLesson ? (
          <AnimatedCard index={0}>
            <Pressable
              onPress={() => router.push(`/lesson/${featuredLesson.id}`)}
              style={({ pressed }) => [
                styles.spotlightWrap,
                {
                  shadowColor: colors.shadow,
                  transform: [{ scale: pressed ? 0.985 : 1 }],
                },
              ]}
            >
              <LinearGradient
                colors={isDark ? ['#0F3328', '#0B231B'] : [colors.surface, colors.surfaceCream]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={[
                  styles.spotlightCard,
                  { borderColor: `${colors.gold}75` },
                ]}
              >
                <GeometricStar
                  size={120}
                  color={colors.gold}
                  opacity={isDark ? 0.12 : 0.09}
                  strokeWidth={1.1}
                  style={styles.featuredWatermark}
                />

                <View style={styles.heroBadgeRow}>
                  <View
                    style={[
                      styles.heroGoldBadge,
                      { backgroundColor: colors.goldSoft, borderColor: `${colors.gold}66` },
                    ]}
                  >
                    <MaterialCommunityIcons name="creation" size={13} color={colors.goldText} />
                    <Text
                      style={[
                        styles.heroGoldText,
                        { color: colors.goldText },
                      ]}
                    >
                      FEATURED AUDIO
                    </Text>
                  </View>

                  {featuredLesson.size_mb > 0 ? (
                    <View style={[styles.sizeBadge, { backgroundColor: colors.primarySoft }]}>
                      <MaterialCommunityIcons name="headphones" size={11} color={colors.primary} />
                      <Text style={[styles.sizeBadgeText, { color: colors.primary }]}>
                        {featuredLesson.size_mb} MB
                      </Text>
                    </View>
                  ) : null}
                </View>

                <Text
                  style={[
                    styles.heroTitle,
                    {
                      color: colors.text,
                      fontFamily: getFontFamily(fontStyle, 'heading', featuredLesson.title),
                    },
                  ]}
                  numberOfLines={2}
                >
                  {featuredLesson.title}
                </Text>

                {featuredLesson.series_title ? (
                  <View style={styles.seriesTagRow}>
                    <MaterialCommunityIcons
                      name="book-open-page-variant"
                      size={13}
                      color={colors.primary}
                    />
                    <Text
                      style={[
                        styles.seriesTagText,
                        {
                          color: colors.primary,
                          fontFamily: getFontFamily(fontStyle, 'semibold', featuredLesson.series_title),
                        },
                      ]}
                      numberOfLines={1}
                    >
                      {featuredLesson.series_title}
                      {featuredLesson.part ? ` • ክፍል ${featuredLesson.part}` : ''}
                    </Text>
                  </View>
                ) : null}

                <OrnamentDivider
                  color={colors.gold}
                  lineColor={colors.border}
                  style={{ marginTop: 14, marginBottom: 12 }}
                />

                <View style={styles.heroFooter}>
                  <View style={styles.speakerBadge}>
                    <MaterialCommunityIcons name="account-voice" size={14} color={colors.goldText} />
                    <Text style={[styles.heroSpeaker, { color: colors.textSecondary }]} numberOfLines={1}>
                      {featuredLesson.speaker}
                    </Text>
                  </View>

                  <View style={styles.heroCtaGroup}>
                    <Pressable
                      onPress={(e) => {
                        e.stopPropagation();
                        handleLessonDownloadTap(featuredLesson);
                      }}
                      style={[
                        styles.heroDlIcon,
                        {
                          backgroundColor:
                            featuredDl?.status === 'completed'
                              ? colors.primarySoft
                              : colors.surfaceMuted,
                          borderColor:
                            featuredDl?.status === 'completed' ? colors.primary : colors.border,
                        },
                      ]}
                      accessibilityLabel="Download audio"
                    >
                      <MaterialCommunityIcons
                        name={
                          featuredDl?.status === 'completed'
                            ? 'check-circle'
                            : featuredDl?.status === 'downloading'
                            ? 'progress-download'
                            : 'download-outline'
                        }
                        size={18}
                        color={featuredDl?.status === 'completed' ? colors.primary : colors.text}
                      />
                    </Pressable>

                    <Pressable
                      onPress={(e) => {
                        e.stopPropagation();
                        playLesson(featuredLesson);
                        if (featuredDl?.status === 'completed') {
                          router.push(`/lesson/${featuredLesson.id}?autoplay=1`);
                        }
                      }}
                      style={[styles.readBtn, { backgroundColor: colors.primary }]}
                    >
                      <MaterialCommunityIcons name="play" size={16} color="#FFFFFF" />
                      <Text style={styles.readBtnText}>
                        {featuredDl?.status === 'completed' ? 'Play Offline' : 'Play Now'}
                      </Text>
                    </Pressable>
                  </View>
                </View>
              </LinearGradient>
            </Pressable>
          </AnimatedCard>
        ) : null}

        {/* Continue Listening Row */}
        {continueList.length > 0 ? (
          <View style={styles.section}>
            <SectionHeader
              title="Continue Listening"
              count={continueList.length}
              colors={colors}
              titleFontFamily={getFontFamily(fontStyle, 'heading')}
            />
            <FlatList
              horizontal
              showsHorizontalScrollIndicator={false}
              data={continueList}
              keyExtractor={(item) => item.id}
              contentContainerStyle={{ gap: 12, paddingVertical: 2 }}
              renderItem={({ item }) => {
                const catAccent = CATEGORY_ACCENTS[item.category_id] || colors.gold;
                const pct = Math.min(100, Math.round((item.scroll_ratio || 0) * 100));
                return (
                  <Pressable
                    onPress={() => router.push(`/lesson/${item.id}`)}
                    style={({ pressed }) => [
                      styles.continueCard,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                        shadowColor: colors.shadow,
                        transform: [{ scale: pressed ? 0.975 : 1 }],
                      },
                    ]}
                  >
                    <View style={[styles.continueAccentStrip, { backgroundColor: catAccent }]} />
                    <View style={styles.continueInner}>
                      <View style={styles.continueTopRow}>
                        <Text style={[styles.continueTopic, { color: colors.goldText }]} numberOfLines={1}>
                          {item.category_name}
                        </Text>
                        <View style={[styles.pctChip, { backgroundColor: colors.goldSoft }]}>
                          <Text style={[styles.pctChipText, { color: colors.goldText }]}>{pct}%</Text>
                        </View>
                      </View>
                      <Text
                        style={[
                          styles.continueTitle,
                          { color: colors.text, fontFamily: getFontFamily(fontStyle, 'heading', item.title) },
                        ]}
                        numberOfLines={2}
                      >
                        {item.title}
                      </Text>
                      <View style={[styles.miniTrack, { backgroundColor: colors.surfaceMuted }]}>
                        <View
                          style={[styles.miniFill, { width: `${pct}%`, backgroundColor: colors.primary }]}
                        />
                      </View>
                    </View>
                  </Pressable>
                );
              }}
            />
          </View>
        ) : null}

        {/* Symmetrical 4x2 Category Grid with Jewel Icon Medallions */}
        <View style={styles.section}>
          <SectionHeader
            title={t('home.topics')}
            count={categories.length}
            actionLabel={t('home.seeAll')}
            onAction={() => router.push('/(tabs)/topics')}
            colors={colors}
            titleFontFamily={getFontFamily(fontStyle, 'heading', t('home.topics'))}
            actionFontFamily={getFontFamily(fontStyle, 'semibold', t('home.seeAll'))}
          />
          <View style={styles.topicRows}>
            {topicRows.map((row, rowIdx) => (
              <View key={`row-${rowIdx}`} style={styles.topicRow}>
                {row.map((cat, colIdx) => (
                  <View key={cat.id} style={{ flex: 1 }}>
                    <AnimatedCard index={rowIdx * 2 + colIdx} style={{ flex: 1 }}>
                      <CategoryCard
                        category={cat}
                        onPress={(c) => router.push(`/category/${c.id}`)}
                      />
                    </AnimatedCard>
                  </View>
                ))}
                {row.length === 1 ? <View style={{ flex: 1 }} /> : null}
              </View>
            ))}
          </View>
        </View>

        {/* Featured Kitab Series */}
        {seriesList.length > 0 ? (
          <View style={styles.section}>
            <SectionHeader
              title={t('home.featuredSeries')}
              count={seriesList.length}
              actionLabel={t('home.seeAll')}
              onAction={() => router.push('/(tabs)/topics')}
              colors={colors}
              titleFontFamily={getFontFamily(fontStyle, 'heading', t('home.featuredSeries'))}
              actionFontFamily={getFontFamily(fontStyle, 'semibold', t('home.seeAll'))}
            />
            <FlatList
              horizontal
              showsHorizontalScrollIndicator={false}
              data={seriesList.slice(0, 18)}
              keyExtractor={(item) => item.id}
              contentContainerStyle={{ gap: 12, paddingVertical: 2 }}
              renderItem={({ item }) => (
                <SeriesCard
                  series={item}
                  horizontal
                  onPress={(s) => router.push(`/series/${s.id}`)}
                />
              )}
            />
          </View>
        ) : null}

        {/* Companion Kitab PDFs Shelf (48 live PDFs on Hugging Face) */}
        {pdfs.length > 0 ? (
          <View
            style={styles.section}
            onLayout={(e) => {
              pdfSectionYRef.current = e.nativeEvent.layout.y;
            }}
          >
            <SectionHeader
              title="Kitab PDFs"
              count={pdfs.length}
              colors={colors}
              titleFontFamily={getFontFamily(fontStyle, 'heading')}
            />
            <FlatList
              horizontal
              showsHorizontalScrollIndicator={false}
              data={pdfs}
              keyExtractor={(item) => item.id}
              contentContainerStyle={{ gap: 11, paddingVertical: 2 }}
              renderItem={({ item }) => {
                const catAccent = CATEGORY_ACCENTS[item.category_id] || colors.primary;
                return (
                  <Pressable
                    onPress={() =>
                      router.push({
                        pathname: '/pdf',
                        params: { url: item.url, title: item.title },
                      })
                    }
                    style={({ pressed }) => [
                      styles.pdfCard,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                        shadowColor: colors.shadow,
                        transform: [{ scale: pressed ? 0.97 : 1 }],
                      },
                    ]}
                  >
                    <View style={styles.pdfTopRow}>
                      <View style={[styles.pdfIconBox, { backgroundColor: '#9F2B2B1A' }]}>
                        <MaterialCommunityIcons name="file-pdf-box" size={22} color="#B42318" />
                      </View>
                      {item.size_mb > 0 ? (
                        <Text style={[styles.pdfSize, { color: colors.textMuted }]}>
                          {item.size_mb} MB
                        </Text>
                      ) : null}
                    </View>
                    <Text
                      style={[
                        styles.pdfTitle,
                        { color: colors.text, fontFamily: getFontFamily(fontStyle, 'heading', item.title) },
                      ]}
                      numberOfLines={2}
                    >
                      {item.title}
                    </Text>
                    <View style={styles.pdfFooter}>
                      <View style={[styles.pdfCatDot, { backgroundColor: catAccent }]} />
                      <Text style={[styles.pdfCatText, { color: colors.textSecondary }]} numberOfLines={1}>
                        {item.category_name}
                      </Text>
                      <PdfDownloadButton url={item.url} size={28} />
                    </View>
                  </Pressable>
                );
              }}
            />
          </View>
        ) : null}

        {/* Latest Audio Lessons */}
        <View style={styles.section}>
          <SectionHeader
            title="Latest Audio Lessons"
            count={latestLessons.length}
            colors={colors}
            titleFontFamily={getFontFamily(fontStyle, 'heading')}
          />
          {latestLessons.map((lesson, idx) =>
            idx < 10 ? (
              <AnimatedCard key={lesson.id} index={idx}>
                <LessonCard
                  lesson={lesson}
                  progressRatio={progressMap[lesson.id] || 0}
                  onPlay={playLesson}
                />
              </AnimatedCard>
            ) : (
              <LessonCard
                key={lesson.id}
                lesson={lesson}
                progressRatio={progressMap[lesson.id] || 0}
                onPlay={playLesson}
              />
            )
          )}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingBottom: 156,
  },
  headerBanner: {
    paddingHorizontal: 18,
    paddingBottom: 58,
    borderBottomLeftRadius: 34,
    borderBottomRightRadius: 34,
    overflow: 'hidden',
    position: 'relative',
  },
  headerWatermarkRight: {
    top: -48,
    right: -52,
  },
  headerStarLeft: {
    position: 'absolute',
    bottom: 6,
    left: -28,
  },
  greetingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 18,
    gap: 10,
  },
  brandRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  brandCrest: {
    width: 48,
    height: 48,
    borderRadius: 16,
    borderWidth: 1.2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  greetingAr: {
    fontFamily: 'Amiri_700Bold',
    fontSize: 15,
    lineHeight: 23,
  },
  greetingTitle: {
    color: '#FFFDF7',
    fontSize: 22,
    lineHeight: 28,
    letterSpacing: -0.3,
  },
  greetingSub: {
    color: 'rgba(255, 250, 236, 0.72)',
    fontFamily: 'NotoSansEthiopic_400Regular',
    fontSize: 11.5,
    marginTop: 1,
  },
  syncPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    marginTop: 2,
  },
  syncPillText: {
    color: '#FFFDF7',
    fontSize: 11.5,
    fontFamily: 'PlusJakartaSans_700Bold',
  },
  headerRightCol: {
    alignItems: 'flex-end',
    gap: 7,
  },
  headerTopActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  themeToggleBtn: {
    width: 31,
    height: 31,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  updateBadgeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 999,
    marginTop: 2,
  },
  updateBadgeText: {
    fontSize: 11,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
  },
  langSwitch: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 999,
    borderWidth: 1,
    padding: 2,
    gap: 2,
  },
  langChip: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 999,
  },
  langChipText: {
    fontSize: 10,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
  },
  statsStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 18,
    borderWidth: 1,
    paddingVertical: 11,
  },
  statCell: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  statValue: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 16.5,
    lineHeight: 20,
    color: '#FFFDF7',
  },
  statLabel: {
    color: 'rgba(255, 250, 236, 0.74)',
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 10.5,
    letterSpacing: 0.2,
  },
  statDivider: {
    width: 1,
    height: 30,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
  },
  body: {
    paddingHorizontal: 16,
    marginTop: -38,
  },
  quickHub: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 22,
    borderWidth: 1,
    paddingVertical: 13,
    paddingHorizontal: 8,
    marginBottom: 18,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.11,
    shadowRadius: 16,
    elevation: 6,
  },
  quickHubItem: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
  },
  quickHubIcon: {
    width: 44,
    height: 44,
    borderRadius: 15,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickHubLabel: {
    fontSize: 11,
    fontFamily: 'PlusJakartaSans_700Bold',
  },
  syncBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 14,
  },
  spotlightWrap: {
    borderRadius: 24,
    marginBottom: 24,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.12,
    shadowRadius: 18,
    elevation: 5,
  },
  spotlightCard: {
    borderRadius: 24,
    borderWidth: 1.3,
    padding: 18,
    overflow: 'hidden',
    position: 'relative',
  },
  featuredWatermark: {
    position: 'absolute',
    right: -30,
    top: -18,
  },
  heroBadgeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    gap: 8,
  },
  heroGoldBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  heroGoldText: {
    fontSize: 10.5,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    letterSpacing: 0.6,
  },
  sizeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  sizeBadgeText: {
    fontSize: 11,
    fontFamily: 'PlusJakartaSans_700Bold',
  },
  heroTitle: {
    fontSize: 19,
    lineHeight: 27,
  },
  seriesTagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 7,
  },
  seriesTagText: {
    fontSize: 12.5,
    flexShrink: 1,
  },
  heroFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  speakerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
    minWidth: 0,
  },
  heroSpeaker: {
    fontSize: 12,
    fontFamily: 'NotoSansEthiopic_400Regular',
    flexShrink: 1,
  },
  heroCtaGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  heroDlIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  readBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 9.5,
    borderRadius: 13,
  },
  readBtnText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontFamily: 'PlusJakartaSans_700Bold',
  },
  section: {
    marginBottom: 24,
  },
  continueCard: {
    width: 230,
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 2,
  },
  continueAccentStrip: {
    height: 3.5,
    width: '100%',
  },
  continueInner: {
    padding: 14,
  },
  continueTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 6,
  },
  continueTopic: {
    fontSize: 11,
    fontFamily: 'PlusJakartaSans_700Bold',
    flex: 1,
  },
  pctChip: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  pctChipText: {
    fontSize: 10.5,
    fontFamily: 'PlusJakartaSans_700Bold',
  },
  continueTitle: {
    fontSize: 14,
    lineHeight: 20,
    minHeight: 40,
  },
  miniTrack: {
    height: 5,
    borderRadius: 3,
    marginTop: 10,
    overflow: 'hidden',
  },
  miniFill: {
    height: 5,
    borderRadius: 3,
  },
  topicRows: {
    gap: 12,
  },
  topicRow: {
    flexDirection: 'row',
    gap: 12,
  },
  pdfCard: {
    width: 176,
    borderRadius: 18,
    borderWidth: 1,
    padding: 13,
    justifyContent: 'space-between',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 2,
  },
  pdfTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 9,
  },
  pdfIconBox: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pdfSize: {
    fontSize: 10.5,
    fontFamily: 'PlusJakartaSans_700Bold',
  },
  pdfTitle: {
    fontSize: 13.5,
    lineHeight: 19,
    minHeight: 38,
  },
  pdfFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 9,
  },
  pdfCatDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  pdfCatText: {
    fontSize: 11,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    flex: 1,
  },
});
