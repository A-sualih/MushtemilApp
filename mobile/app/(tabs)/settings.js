import React from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import Constants from 'expo-constants';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { SUPPORTED_LANGUAGES } from '../../src/i18n';
import { dbGetSyncState } from '../../src/db/database';
import { syncNewLessonsFromTelegram } from '../../src/services/telegramSync';
import { useAppStore } from '../../src/store/useAppStore';
import { COLOR_STYLES, getThemeColors } from '../../src/theme/colors';
import { FONT_STYLES, getFontFamily } from '../../src/theme/typography';

export default function SettingsScreen() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  const language = useAppStore((s) => s.language);
  const theme = useAppStore((s) => s.theme);
  const colorStyle = useAppStore((s) => s.colorStyle);
  const fontStyle = useAppStore((s) => s.fontStyle);
  const fontScale = useAppStore((s) => s.fontScale);
  const autoSyncEnabled = useAppStore((s) => s.autoSyncEnabled);
  const wifiOnlyDownloads = useAppStore((s) => s.wifiOnlyDownloads);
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
  const pct =
    syncStatus.totalEstimate > 0
      ? Math.min(100, Math.round((syncStatus.fetchedCount / syncStatus.totalEstimate) * 100))
      : 0;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={styles.container}
    >
      {/* Sync & Offline Database */}
      <Text
        style={[
          styles.sectionTitle,
          { color: colors.text, fontFamily: getFontFamily(fontStyle, 'heading', t('settings.syncSection')) },
        ]}
      >
        {t('settings.syncSection')}
      </Text>
      <View
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.border, shadowColor: colors.shadow },
        ]}
      >
        <Text
          style={{
            color: colors.text,
            marginBottom: 4,
            fontFamily: getFontFamily(fontStyle, 'semibold'),
          }}
        >
          Offline Lessons Stored: {totalSaved}
        </Text>
        <Text
          style={{
            color: colors.textSecondary,
            fontSize: 12,
            marginBottom: 12,
            fontFamily: getFontFamily(fontStyle, 'body'),
          }}
        >
          Last sync:{' '}
          {syncStatus.lastSyncedAt
            ? new Date(syncStatus.lastSyncedAt).toLocaleString()
            : 'Preloaded offline catalog'}
        </Text>

        <Pressable
          onPress={handleSyncNow}
          disabled={syncStatus.isSyncing}
          style={[styles.syncBtn, { backgroundColor: colors.primary }]}
        >
          <MaterialCommunityIcons name="sync" size={18} color="#FFFFFF" />
          <Text style={[styles.syncBtnText, { fontFamily: getFontFamily(fontStyle, 'semibold') }]}>
            {syncStatus.isSyncing ? t('settings.syncing') : t('settings.syncNow')}
          </Text>
        </Pressable>

        {syncStatus.isSyncing || syncStatus.statusText ? (
          <View style={styles.progressWrap}>
            <Text
              style={{
                color: colors.primary,
                fontSize: 13,
                fontFamily: getFontFamily(fontStyle, 'semibold', syncStatus.statusText),
              }}
            >
              {syncStatus.statusText ||
                `Fetched ${syncStatus.fetchedCount} of ${syncStatus.totalEstimate} lessons`}
            </Text>
            {syncStatus.isSyncing ? (
              <View style={[styles.progressTrack, { backgroundColor: colors.border }]}>
                <View
                  style={[styles.progressFill, { width: `${pct}%`, backgroundColor: colors.gold }]}
                />
              </View>
            ) : null}
          </View>
        ) : null}

        <View style={styles.toggleRow}>
          <Text style={{ color: colors.text, fontFamily: getFontFamily(fontStyle, 'body', t('settings.autoSync')) }}>
            {t('settings.autoSync')}
          </Text>
          <Switch
            value={autoSyncEnabled}
            onValueChange={setAutoSyncEnabled}
            trackColor={{ true: colors.primary }}
          />
        </View>

        <View style={styles.toggleRow}>
          <Text style={{ color: colors.text, fontFamily: getFontFamily(fontStyle, 'body') }}>
            Download over Wi-Fi only
          </Text>
          <Switch
            value={wifiOnlyDownloads}
            onValueChange={setWifiOnlyDownloads}
            trackColor={{ true: colors.primary }}
          />
        </View>

        {/* Failed Posts List */}
        <View style={[styles.failedBox, { backgroundColor: colors.surfaceCream, borderColor: colors.border }]}>
          <Text
            style={{
              color: colors.text,
              fontSize: 13,
              marginBottom: 4,
              fontFamily: getFontFamily(fontStyle, 'semibold', t('settings.failedPosts')),
            }}
          >
            {t('settings.failedPosts')} ({failedPosts.length})
          </Text>
          {failedPosts.length === 0 ? (
            <Text style={{ color: colors.textSecondary, fontSize: 12, fontFamily: getFontFamily(fontStyle, 'body') }}>
              All synced posts processed without errors.
            </Text>
          ) : (
            failedPosts.map((fp) => (
              <Text
                key={String(fp.post_id)}
                style={{ color: colors.danger, fontSize: 12, marginTop: 2, fontFamily: getFontFamily(fontStyle, 'body') }}
              >
                • {fp.post_id}: {fp.reason}
              </Text>
            ))
          )}
        </View>
      </View>

      {/* Color Style */}
      <Text
        style={[
          styles.sectionTitle,
          { color: colors.text, fontFamily: getFontFamily(fontStyle, 'heading') },
        ]}
      >
        Color Style
      </Text>
      <View
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.border, shadowColor: colors.shadow },
        ]}
      >
        <View style={styles.styleStack}>
          {colorStyleList.map((item) => {
            const active = colorStyle === item.id;
            const palette = item[theme] || item.light;
            return (
              <Pressable
                key={item.id}
                onPress={() => setColorStyle(item.id)}
                style={[
                  styles.styleOption,
                  {
                    backgroundColor: active ? colors.surfaceAlt : colors.surfaceCream,
                    borderColor: active ? colors.gold : colors.border,
                    borderWidth: active ? 1.5 : 1,
                  },
                ]}
              >
                <View style={styles.swatchRow}>
                  <View style={[styles.swatchDot, { backgroundColor: item.swatch || palette.primary }]} />
                  <View style={[styles.swatchDotSmall, { backgroundColor: palette.gold }]} />
                </View>
                <Text
                  style={{
                    flex: 1,
                    color: colors.text,
                    fontSize: 13.5,
                    fontFamily: getFontFamily(fontStyle, active ? 'heading' : 'semibold', item.label),
                  }}
                >
                  {item.label}
                </Text>
                {active ? (
                  <MaterialCommunityIcons name="check-circle" size={18} color={colors.primary} />
                ) : null}
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Font Style */}
      <Text
        style={[
          styles.sectionTitle,
          { color: colors.text, fontFamily: getFontFamily(fontStyle, 'heading') },
        ]}
      >
        Font Style
      </Text>
      <View
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.border, shadowColor: colors.shadow },
        ]}
      >
        <View style={styles.styleStack}>
          {fontStyleList.map((item) => {
            const active = fontStyle === item.id;
            return (
              <Pressable
                key={item.id}
                onPress={() => setFontStyle(item.id)}
                style={[
                  styles.styleOption,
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
                      fontSize: 14,
                      fontFamily: getFontFamily(item.id, 'heading', item.label),
                    }}
                  >
                    {item.label}
                  </Text>
                  <Text
                    style={{
                      color: colors.textSecondary,
                      fontSize: 12,
                      marginTop: 2,
                      fontFamily: getFontFamily(item.id, 'body', item.subtitle),
                    }}
                  >
                    {item.subtitle} • ኪታብ • بسم الله
                  </Text>
                </View>
                {active ? (
                  <MaterialCommunityIcons name="check-circle" size={18} color={colors.primary} />
                ) : null}
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Theme */}
      <Text
        style={[
          styles.sectionTitle,
          { color: colors.text, fontFamily: getFontFamily(fontStyle, 'heading', t('settings.theme')) },
        ]}
      >
        {t('settings.theme')}
      </Text>
      <View
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.border, shadowColor: colors.shadow },
        ]}
      >
        <View style={styles.chipRow}>
          {[
            { id: 'light', label: t('settings.themeLight') },
            { id: 'dark', label: t('settings.themeDark') },
          ].map((item) => {
            const active = theme === item.id;
            return (
              <Pressable
                key={item.id}
                onPress={() => setTheme(item.id)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? colors.primary : colors.surfaceCream,
                    borderColor: active ? colors.gold : colors.border,
                    borderWidth: 1,
                  },
                ]}
              >
                <Text
                  style={{
                    color: active ? '#FFFFFF' : colors.text,
                    fontSize: 12,
                    textAlign: 'center',
                    fontFamily: getFontFamily(fontStyle, 'semibold', item.label),
                  }}
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Language */}
      <Text
        style={[
          styles.sectionTitle,
          { color: colors.text, fontFamily: getFontFamily(fontStyle, 'heading', t('settings.language')) },
        ]}
      >
        {t('settings.language')}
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
                    borderWidth: 1,
                  },
                ]}
              >
                <Text
                  style={{
                    color: active ? '#FFFFFF' : colors.text,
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

      {/* Font Size */}
      <Text
        style={[
          styles.sectionTitle,
          { color: colors.text, fontFamily: getFontFamily(fontStyle, 'heading', t('settings.fontSize')) },
        ]}
      >
        {t('settings.fontSize')}
      </Text>
      <View
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.border, shadowColor: colors.shadow },
        ]}
      >
        <View style={styles.chipRow}>
          {[
            { val: 0.9, label: 'A-' },
            { val: 1.0, label: 'A' },
            { val: 1.2, label: 'A+' },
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
                    borderWidth: 1,
                  },
                ]}
              >
                <Text
                  style={{
                    color: active ? '#FFFFFF' : colors.text,
                    fontFamily: getFontFamily(fontStyle, 'heading'),
                  }}
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* About */}
      <Text
        style={[
          styles.sectionTitle,
          { color: colors.text, fontFamily: getFontFamily(fontStyle, 'heading', t('settings.about')) },
        ]}
      >
        {t('settings.about')}
      </Text>
      <View
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.border, shadowColor: colors.shadow },
        ]}
      >
        <Text
          style={{
            color: colors.text,
            fontFamily: getFontFamily(fontStyle, 'heading', 'የኪታብ ሪከርዶች ስብስብ'),
          }}
        >
          የኪታብ ሪከርዶች ስብስብ — ሸይኽ አቡ ኒብራስ ሙስጦፋ
        </Text>
        <Text
          style={{
            color: colors.textSecondary,
            marginTop: 4,
            fontSize: 12,
            fontFamily: getFontFamily(fontStyle, 'body'),
          }}
        >
          Source: t.me/AbuNibrase_and_Namuse • Version {Constants.expoConfig?.version || '1.0.0'}
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 36 },
  sectionTitle: { fontSize: 15, marginBottom: 8, marginTop: 8 },
  card: {
    padding: 15,
    borderRadius: 18,
    borderWidth: 1,
    marginBottom: 12,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  styleStack: { gap: 8 },
  styleOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderRadius: 12,
  },
  swatchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  swatchDot: {
    width: 22,
    height: 22,
    borderRadius: 11,
  },
  swatchDotSmall: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  syncBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 12,
    marginBottom: 10,
  },
  syncBtnText: { color: '#FFFFFF', fontSize: 14 },
  progressWrap: { marginBottom: 10 },
  progressTrack: { height: 6, borderRadius: 3, marginTop: 6, overflow: 'hidden' },
  progressFill: { height: 6, borderRadius: 3 },
  toggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
  },
  failedBox: {
    marginTop: 10,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  chipRow: { flexDirection: 'row', gap: 10 },
  chip: {
    flex: 1,
    minHeight: 44,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
});
