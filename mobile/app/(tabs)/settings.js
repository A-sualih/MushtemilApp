import React, { useMemo } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import Constants from 'expo-constants';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { SUPPORTED_LANGUAGES } from '../../src/i18n';
import { dbGetSyncState } from '../../src/db/database';
import {
  deleteAllDownloads,
  getDownloadedStorageStats,
} from '../../src/downloads/downloadManager';
import { syncNewLessonsFromTelegram } from '../../src/services/telegramSync';
import { useAppStore } from '../../src/store/useAppStore';
import { COLOR_STYLES, getThemeColors } from '../../src/theme/colors';
import { FONT_STYLES, getFontFamily } from '../../src/theme/typography';
import { GeometricStar, GeometricWatermark } from '../../src/components/IslamicDecor';

function chunkPairs(list) {
  const rows = [];
  for (let i = 0; i < list.length; i += 2) {
    rows.push(list.slice(i, i + 2));
  }
  return rows;
}

export default function SettingsScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();

  const language = useAppStore((s) => s.language);
  const theme = useAppStore((s) => s.theme);
  const colorStyle = useAppStore((s) => s.colorStyle);
  const fontStyle = useAppStore((s) => s.fontStyle);
  const fontScale = useAppStore((s) => s.fontScale);
  const autoSyncEnabled = useAppStore((s) => s.autoSyncEnabled);
  const wifiOnlyDownloads = useAppStore((s) => s.wifiOnlyDownloads);
  const downloads = useAppStore((s) => s.downloads);
  const syncStatus = useAppStore((s) => s.syncStatus);
  const setLanguage = useAppStore((s) => s.setLanguage);
  const setTheme = useAppStore((s) => s.setTheme);
  const setColorStyle = useAppStore((s) => s.setColorStyle);
  const setFontStyle = useAppStore((s) => s.setFontStyle);
  const setFontScale = useAppStore((s) => s.setFontScale);
  const setAutoSyncEnabled = useAppStore((s) => s.setAutoSyncEnabled);
  const setWifiOnlyDownloads = useAppStore((s) => s.setWifiOnlyDownloads);
  const setSyncStatus = useAppStore((s) => s.setSyncStatus);

  const colors = getThemeColors(theme, colorStyle);
  const colorStyleList = Array.isArray(COLOR_STYLES) ? COLOR_STYLES : Object.values(COLOR_STYLES);
  const colorRows = chunkPairs(colorStyleList);
  const fontStyleList = Array.isArray(FONT_STYLES) ? FONT_STYLES : Object.values(FONT_STYLES);
  const syncStateQuery = useQuery({ queryKey: ['syncState'], queryFn: dbGetSyncState });

  const handleSyncNow = async () => {
    if (syncStatus.isSyncing) return;
    setSyncStatus({
      isSyncing: true,
      fetchedCount: 0,
      totalEstimate: 0,
      statusText: 'Fetched 0 of 0 lessons',
    });

    const result = await syncNewLessonsFromTelegram({
      onProgress: (p) => setSyncStatus(p),
    });

    setSyncStatus({
      isSyncing: false,
      lastSyncedAt: Date.now(),
      failedPosts: result.failedPosts,
      statusText: `Completed: ${result.addedCount} new lessons synced`,
    });
    queryClient.invalidateQueries();
  };

  const failedPosts = syncStatus.failedPosts?.length
    ? syncStatus.failedPosts
    : syncStateQuery.data?.failedPosts || [];
  const totalSaved = syncStateQuery.data?.totalLessons || 0;
  const totalAudioLessons = syncStateQuery.data?.totalAudioLessons || 0;
  const storageStats = useMemo(() => getDownloadedStorageStats(downloads), [downloads]);

  const handleClearDownloads = () => {
    if (storageStats.count === 0 && storageStats.activeCount === 0) return;
    Alert.alert(
      'Clear Offline Audio',
      `Remove all ${storageStats.count} downloaded audio files (~${storageStats.totalMb} MB) from this device? Your favorites and reading progress stay safe.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear All',
          style: 'destructive',
          onPress: () => {
            deleteAllDownloads().catch(() => {});
          },
        },
      ]
    );
  };
  const pct =
    syncStatus.totalEstimate > 0
      ? Math.min(100, Math.round((syncStatus.fetchedCount / syncStatus.totalEstimate) * 100))
      : 0;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      {/* Editorial Header */}
      <View style={[styles.pageHeader, { paddingTop: Math.max(insets.top + 12, 20) }]}>
        <Text style={[styles.eyebrowAr, { color: colors.goldText }]}>الإعدادات والتخصيص</Text>
        <Text
          style={[
            styles.pageTitle,
            {
              color: colors.text,
              fontFamily: getFontFamily(fontStyle, 'heading', t('settings.title')),
            },
          ]}
        >
          {t('settings.title')}
        </Text>
      </View>

      {/* Gradient Offline Library Banner */}
      <LinearGradient
        colors={colors.heroGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.syncHero, { shadowColor: colors.shadow }]}
      >
        <GeometricWatermark
          color={colors.heroAccent}
          size={150}
          opacity={0.12}
          style={{ top: -35, right: -35 }}
        />

        <View style={styles.syncHeroTop}>
          <View style={styles.syncIconBox}>
            <MaterialCommunityIcons name="database-check-outline" size={24} color={colors.heroAccent} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.syncHeroLabel}>{t('settings.syncSection')}</Text>
            <Text style={styles.syncHeroCount}>
              {totalSaved} <Text style={styles.syncHeroCountSub}>offline lessons stored</Text>
            </Text>
            <Text style={styles.syncHeroMeta}>
              Last sync:{' '}
              {syncStatus.lastSyncedAt
                ? new Date(syncStatus.lastSyncedAt).toLocaleString()
                : 'Preloaded offline catalog'}
            </Text>
          </View>
        </View>

        {syncStatus.isSyncing || syncStatus.statusText ? (
          <View style={styles.syncStatusBox}>
            <Text style={[styles.syncStatusText, { color: colors.heroAccent }]}>
              {syncStatus.statusText ||
                `Fetched ${syncStatus.fetchedCount} of ${syncStatus.totalEstimate} lessons`}
            </Text>
            {syncStatus.isSyncing ? (
              <View style={styles.heroProgressTrack}>
                <View
                  style={[
                    styles.heroProgressFill,
                    { width: `${pct}%`, backgroundColor: colors.heroAccent },
                  ]}
                />
              </View>
            ) : null}
          </View>
        ) : null}

        <Pressable
          onPress={handleSyncNow}
          disabled={syncStatus.isSyncing}
          style={({ pressed }) => [
            styles.syncBtn,
            {
              backgroundColor: colors.heroAccent,
              opacity: syncStatus.isSyncing ? 0.72 : pressed ? 0.88 : 1,
            },
          ]}
        >
          <MaterialCommunityIcons
            name={syncStatus.isSyncing ? 'sync' : 'cloud-sync-outline'}
            size={18}
            color={colors.heroBg}
          />
          <Text style={[styles.syncBtnText, { color: colors.heroBg }]}>
            {syncStatus.isSyncing ? t('settings.syncing') : t('settings.syncNow')}
          </Text>
        </Pressable>
      </LinearGradient>

      {/* Sync Toggles & Failed Posts */}
      <View
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.border, shadowColor: colors.shadow },
        ]}
      >
        <View style={styles.toggleRow}>
          <View style={styles.toggleTextWrap}>
            <Text style={[styles.rowTitle, { color: colors.text }]}>{t('settings.autoSync')}</Text>
            <Text style={[styles.rowSub, { color: colors.textMuted }]}>
              Check Hugging Face library automatically
            </Text>
          </View>
          <Switch
            value={autoSyncEnabled}
            onValueChange={setAutoSyncEnabled}
            trackColor={{ false: colors.border, true: colors.primary }}
            thumbColor="#FFFFFF"
          />
        </View>

        <View style={[styles.hairline, { backgroundColor: colors.divider }]} />

        <View style={styles.toggleRow}>
          <View style={styles.toggleTextWrap}>
            <Text style={[styles.rowTitle, { color: colors.text }]}>Wi-Fi only downloads</Text>
            <Text style={[styles.rowSub, { color: colors.textMuted }]}>
              Save mobile data when caching audio files
            </Text>
          </View>
          <Switch
            value={wifiOnlyDownloads}
            onValueChange={setWifiOnlyDownloads}
            trackColor={{ false: colors.border, true: colors.primary }}
            thumbColor="#FFFFFF"
          />
        </View>

        <View style={[styles.hairline, { backgroundColor: colors.divider }]} />

        <View style={styles.toggleRow}>
          <View style={styles.toggleTextWrap}>
            <Text style={[styles.rowTitle, { color: colors.text }]}>Offline Audio Storage</Text>
            <Text style={[styles.rowSub, { color: colors.textMuted }]}>
              {storageStats.count} downloaded ({storageStats.totalMb} MB)
              {totalAudioLessons > 0 ? ` • ${totalAudioLessons} streamable` : ''}
            </Text>
          </View>
          <Pressable
            onPress={handleClearDownloads}
            disabled={storageStats.count === 0 && storageStats.activeCount === 0}
            style={[
              styles.clearStorageBtn,
              {
                backgroundColor:
                  storageStats.count > 0 ? colors.dangerSoft : colors.surfaceMuted,
                opacity: storageStats.count > 0 || storageStats.activeCount > 0 ? 1 : 0.5,
              },
            ]}
          >
            <Text
              style={[
                styles.clearStorageText,
                { color: storageStats.count > 0 ? colors.danger : colors.textMuted },
              ]}
            >
              Clear
            </Text>
          </Pressable>
        </View>

        <View style={[styles.failedBox, { backgroundColor: colors.surfaceCream, borderColor: colors.border }]}>
          <View style={styles.failedHeader}>
            <MaterialCommunityIcons
              name={failedPosts.length === 0 ? 'check-circle-outline' : 'alert-circle-outline'}
              size={15}
              color={failedPosts.length === 0 ? colors.primary : colors.danger}
            />
            <Text style={[styles.failedTitle, { color: colors.text }]}>
              {t('settings.failedPosts')} ({failedPosts.length})
            </Text>
          </View>
          {failedPosts.length === 0 ? (
            <Text style={{ color: colors.textSecondary, fontSize: 12 }}>
              All synced posts processed cleanly without errors.
            </Text>
          ) : (
            failedPosts.map((fp) => (
              <Text
                key={String(fp.post_id)}
                style={{ color: colors.danger, fontSize: 12, marginTop: 2 }}
              >
                • {fp.post_id}: {fp.reason}
              </Text>
            ))
          )}
        </View>
      </View>

      {/* Color Style 2x2 Palette Swatch Grid */}
      <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>COLOR PALETTE</Text>
      <View style={styles.paletteRows}>
        {colorRows.map((row, rowIdx) => (
          <View key={`pal-row-${rowIdx}`} style={styles.paletteRow}>
            {row.map((item) => {
              const active = colorStyle === item.id;
              const preview = item[theme] || item.light;
              return (
                <Pressable
                  key={item.id}
                  onPress={() => setColorStyle(item.id)}
                  style={({ pressed }) => [
                    styles.paletteCard,
                    {
                      backgroundColor: colors.surface,
                      borderColor: active ? colors.gold : colors.border,
                      borderWidth: active ? 2 : 1,
                      shadowColor: colors.shadow,
                      transform: [{ scale: pressed ? 0.97 : 1 }],
                    },
                  ]}
                >
                  <LinearGradient
                    colors={preview.heroGradient}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.paletteSwatchBanner}
                  >
                    <View
                      style={[
                        styles.paletteGoldDot,
                        { backgroundColor: preview.heroAccent },
                      ]}
                    />
                    {active ? (
                      <View style={[styles.paletteCheck, { backgroundColor: '#FFFFFF' }]}>
                        <MaterialCommunityIcons
                          name="check"
                          size={13}
                          color={preview.heroBg}
                        />
                      </View>
                    ) : null}
                  </LinearGradient>
                  <View style={styles.paletteInfo}>
                    <Text
                      style={[styles.paletteName, { color: colors.text }]}
                      numberOfLines={1}
                    >
                      {item.label}
                    </Text>
                    <Text
                      style={[styles.paletteSub, { color: colors.textMuted }]}
                      numberOfLines={1}
                    >
                      {item.subtitle || 'Classic Theme'}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
            {row.length === 1 ? <View style={{ flex: 1 }} /> : null}
          </View>
        ))}
      </View>

      {/* Appearance Mode */}
      <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>
        {t('settings.theme').toUpperCase()}
      </Text>
      <View style={styles.modeRow}>
        {[
          { id: 'light', icon: 'white-balance-sunny', label: t('settings.themeLight') },
          { id: 'dark', icon: 'moon-waning-crescent', label: t('settings.themeDark') },
        ].map((item) => {
          const active = theme === item.id;
          return (
            <Pressable
              key={item.id}
              onPress={() => setTheme(item.id)}
              style={[
                styles.modeCard,
                {
                  backgroundColor: active ? colors.primary : colors.surface,
                  borderColor: active ? colors.gold : colors.border,
                  borderWidth: active ? 1.5 : 1,
                  shadowColor: colors.shadow,
                },
              ]}
            >
              <MaterialCommunityIcons
                name={item.icon}
                size={20}
                color={active ? colors.heroAccent : colors.textSecondary}
              />
              <Text
                style={[
                  styles.modeLabel,
                  { color: active ? '#FFFFFF' : colors.text },
                ]}
                numberOfLines={2}
              >
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Font Style */}
      <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>TYPOGRAPHY STYLE</Text>
      <View
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.border, shadowColor: colors.shadow },
        ]}
      >
        <View style={{ gap: 9 }}>
          {fontStyleList.map((item) => {
            const active = fontStyle === item.id;
            return (
              <Pressable
                key={item.id}
                onPress={() => setFontStyle(item.id)}
                style={[
                  styles.fontOption,
                  {
                    backgroundColor: active ? colors.surfaceAlt : colors.surfaceCream,
                    borderColor: active ? colors.gold : colors.border,
                    borderWidth: active ? 1.5 : 1,
                  },
                ]}
              >
                <View style={{ flex: 1 }}>
                  <Text
                    style={{
                      color: colors.text,
                      fontSize: 14.5,
                      fontFamily: getFontFamily(item.id, 'heading', item.label),
                    }}
                  >
                    {item.label}
                  </Text>
                  <Text
                    style={{
                      color: colors.textSecondary,
                      fontSize: 12.5,
                      marginTop: 2,
                      fontFamily: getFontFamily(item.id, 'body', item.subtitle),
                    }}
                  >
                    {item.subtitle} • ኪታብ • بسم الله
                  </Text>
                </View>
                {active ? (
                  <MaterialCommunityIcons name="check-circle" size={20} color={colors.primary} />
                ) : (
                  <View style={[styles.radioRing, { borderColor: colors.border }]} />
                )}
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Language & Font Size */}
      <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>
        {t('settings.language').toUpperCase()}
      </Text>
      <View
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.border, shadowColor: colors.shadow },
        ]}
      >
        <View style={styles.chipRow}>
          {SUPPORTED_LANGUAGES.map((lang) => {
            const active = language === lang.code;
            return (
              <Pressable
                key={lang.code}
                onPress={() => setLanguage(lang.code)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? colors.primary : colors.surfaceCream,
                    borderColor: active ? colors.gold : colors.border,
                    borderWidth: active ? 1.5 : 1,
                  },
                ]}
              >
                <Text
                  style={{
                    color: active ? '#FFFFFF' : colors.text,
                    fontSize: 13,
                    fontFamily: getFontFamily(fontStyle, 'semibold', lang.label),
                  }}
                >
                  {lang.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>
        {t('settings.fontSize').toUpperCase()}
      </Text>
      <View
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.border, shadowColor: colors.shadow },
        ]}
      >
        <View style={styles.chipRow}>
          {[
            { val: 0.9, label: 'A-', size: 13 },
            { val: 1.0, label: 'A', size: 16 },
            { val: 1.2, label: 'A+', size: 20 },
          ].map((item) => {
            const active = fontScale === item.val;
            return (
              <Pressable
                key={item.label}
                onPress={() => setFontScale(item.val)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? colors.primary : colors.surfaceCream,
                    borderColor: active ? colors.gold : colors.border,
                    borderWidth: active ? 1.5 : 1,
                  },
                ]}
              >
                <Text
                  style={{
                    color: active ? '#FFFFFF' : colors.text,
                    fontSize: item.size,
                    fontFamily: getFontFamily(fontStyle, 'heading'),
                  }}
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
        <View style={[styles.previewBox, { backgroundColor: colors.surfaceCream, borderColor: colors.border }]}>
          <Text
            style={{
              color: colors.text,
              fontSize: 14 * fontScale,
              lineHeight: 22 * fontScale,
              fontFamily: getFontFamily(fontStyle, 'body', 'ጥቅምት'),
              textAlign: 'center',
            }}
          >
            የዕውቀት መፈለግ በእያንዳንዱ ሙስሊም ላይ ግዴታ ነው።
          </Text>
        </View>
      </View>

      {/* About Crest Card */}
      <View
        style={[
          styles.aboutCard,
          { backgroundColor: colors.surface, borderColor: colors.border, shadowColor: colors.shadow },
        ]}
      >
        <View style={styles.aboutCrest}>
          <GeometricStar size={54} color={colors.gold} strokeWidth={1.3} innerRing centerDot />
        </View>
        <View style={{ flex: 1 }}>
          <Text
            style={[
              styles.aboutTitle,
              { color: colors.text, fontFamily: getFontFamily(fontStyle, 'heading', 'የኪታብ') },
            ]}
          >
            የኪታብ ሪከርዶች ስብስብ
          </Text>
          <Text style={[styles.aboutSpeaker, { color: colors.textSecondary }]}>
            ሸይኽ አቡ ኒብራስ ሙስጦፋ
          </Text>
          <View style={styles.aboutPills}>
            <View style={[styles.aboutPill, { backgroundColor: colors.goldSoft }]}>
              <Text style={[styles.aboutPillText, { color: colors.goldText }]}>
                v{Constants.expoConfig?.version || '1.0.0'}
              </Text>
            </View>
            <View style={[styles.aboutPill, { backgroundColor: colors.primarySoft }]}>
              <Text style={[styles.aboutPillText, { color: colors.primary }]}>
                HF: ahmedSualih/abunibras-audio
              </Text>
            </View>
            <View style={[styles.aboutPill, { backgroundColor: colors.primarySoft }]}>
              <Text style={[styles.aboutPillText, { color: colors.primary }]}>
                t.me/abdelahyimer
              </Text>
            </View>
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingBottom: 156,
  },
  pageHeader: {
    paddingHorizontal: 2,
    paddingBottom: 14,
  },
  eyebrowAr: {
    fontFamily: 'Amiri_700Bold',
    fontSize: 14,
    lineHeight: 20,
  },
  pageTitle: {
    fontSize: 27,
    letterSpacing: -0.4,
    lineHeight: 34,
  },
  syncHero: {
    borderRadius: 24,
    padding: 18,
    marginBottom: 14,
    overflow: 'hidden',
    position: 'relative',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 16,
    elevation: 5,
  },
  syncHeroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    marginBottom: 14,
  },
  syncIconBox: {
    width: 48,
    height: 48,
    borderRadius: 15,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  syncHeroLabel: {
    color: 'rgba(255,250,236,0.74)',
    fontSize: 11.5,
    fontFamily: 'PlusJakartaSans_600SemiBold',
  },
  syncHeroCount: {
    color: '#FFFDF7',
    fontSize: 22,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    marginTop: 1,
  },
  syncHeroCountSub: {
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: 'rgba(255,250,236,0.82)',
  },
  syncHeroMeta: {
    color: 'rgba(255,250,236,0.68)',
    fontSize: 11.5,
    marginTop: 2,
    fontFamily: 'PlusJakartaSans_400Regular',
  },
  syncStatusBox: {
    backgroundColor: 'rgba(0,0,0,0.2)',
    borderRadius: 12,
    padding: 10,
    marginBottom: 12,
  },
  syncStatusText: {
    fontSize: 12.5,
    fontFamily: 'PlusJakartaSans_600SemiBold',
  },
  heroProgressTrack: {
    height: 5,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.2)',
    marginTop: 8,
    overflow: 'hidden',
  },
  heroProgressFill: {
    height: 5,
    borderRadius: 3,
  },
  syncBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 14,
  },
  syncBtnText: {
    fontSize: 14,
    fontFamily: 'PlusJakartaSans_700Bold',
  },
  sectionLabel: {
    fontSize: 11,
    fontFamily: 'PlusJakartaSans_700Bold',
    letterSpacing: 1.1,
    marginBottom: 8,
    marginTop: 12,
    paddingHorizontal: 4,
  },
  card: {
    padding: 15,
    borderRadius: 20,
    borderWidth: 1,
    marginBottom: 10,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 2,
  },
  toggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
    gap: 12,
  },
  toggleTextWrap: { flex: 1 },
  rowTitle: {
    fontSize: 14,
    fontFamily: 'PlusJakartaSans_600SemiBold',
  },
  rowSub: {
    fontSize: 11.5,
    fontFamily: 'PlusJakartaSans_400Regular',
    marginTop: 2,
  },
  hairline: {
    height: 1,
    marginVertical: 6,
  },
  clearStorageBtn: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 10,
  },
  clearStorageText: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_700Bold',
  },
  failedBox: {
    marginTop: 10,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  failedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 3,
  },
  failedTitle: {
    fontSize: 12.5,
    fontFamily: 'PlusJakartaSans_700Bold',
  },
  paletteRows: { gap: 10, marginBottom: 4 },
  paletteRow: { flexDirection: 'row', gap: 10 },
  paletteCard: {
    flex: 1,
    borderRadius: 18,
    overflow: 'hidden',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  paletteSwatchBanner: {
    height: 54,
    padding: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  paletteGoldDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
  },
  paletteCheck: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  paletteInfo: {
    paddingHorizontal: 11,
    paddingVertical: 9,
  },
  paletteName: {
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_700Bold',
  },
  paletteSub: {
    fontSize: 11,
    fontFamily: 'PlusJakartaSans_400Regular',
    marginTop: 1,
  },
  modeRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 4,
  },
  modeCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 13,
    paddingVertical: 14,
    borderRadius: 16,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  modeLabel: {
    flex: 1,
    fontSize: 12.5,
    fontFamily: 'PlusJakartaSans_600SemiBold',
  },
  fontOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 13,
    paddingVertical: 12,
    borderRadius: 14,
  },
  radioRing: {
    width: 19,
    height: 19,
    borderRadius: 10,
    borderWidth: 1.5,
  },
  chipRow: { flexDirection: 'row', gap: 9 },
  chip: {
    flex: 1,
    minHeight: 46,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  previewBox: {
    marginTop: 12,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  aboutCard: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 2,
  },
  aboutCrest: {
    width: 56,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
  },
  aboutTitle: {
    fontSize: 15,
    lineHeight: 22,
  },
  aboutSpeaker: {
    fontSize: 12.5,
    fontFamily: 'NotoSansEthiopic_400Regular',
    marginTop: 2,
  },
  aboutPills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
  },
  aboutPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  aboutPillText: {
    fontSize: 10.5,
    fontFamily: 'PlusJakartaSans_700Bold',
  },
});
