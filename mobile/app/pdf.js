import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useLocalSearchParams, useNavigation, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as FileSystem from 'expo-file-system/legacy';
import { useAudioPlayer } from '../src/player/useAudioPlayer';
import { useAppStore } from '../src/store/useAppStore';

const SPEED_CYCLE = [0.75, 1.0, 1.25, 1.5, 1.75, 2.0];
const PDF_DIR = `${FileSystem.documentDirectory || ''}pdfs/`;

function formatTime(sec = 0) {
  if (!Number.isFinite(sec) || sec <= 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

function getSafePdfFilename(url = '') {
  const hash = String(url)
    .split('')
    .reduce((acc, ch) => ((acc << 5) - acc + ch.charCodeAt(0)) | 0, 0);
  return `kitab_${Math.abs(hash)}.pdf`;
}

export default function PdfViewerScreen() {
  const { url, title } = useLocalSearchParams();
  const navigation = useNavigation();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [useGoogleViewer, setUseGoogleViewer] = useState(false);
  const [zoom, setZoom] = useState(100);
  const [barWidth, setBarWidth] = useState(0);
  const [pdfDlState, setPdfDlState] = useState('idle'); // idle | downloading | completed
  const [pdfDlPct, setPdfDlPct] = useState(0);

  const {
    currentTrack,
    isPlaying,
    position,
    duration,
    playbackSpeed,
    togglePlayPause,
    seekBy,
    seekTo,
    changeSpeed,
  } = useAudioPlayer();

  const rawUrl = typeof url === 'string' ? url : '';
  const displayTitle = typeof title === 'string' && title ? title : 'PDF Viewer';
  const localPdfUri = rawUrl && Platform.OS !== 'web' ? `${PDF_DIR}${getSafePdfFilename(rawUrl)}` : '';

  React.useLayoutEffect(() => {
    navigation.setOptions({ headerShown: false });
  }, [navigation]);

  // Check if PDF is already downloaded offline
  useEffect(() => {
    if (!localPdfUri) return;
    FileSystem.getInfoAsync(localPdfUri)
      .then((info) => {
        if (info.exists && (info.size || 0) > 0) {
          setPdfDlState('completed');
          setPdfDlPct(100);
        }
      })
      .catch(() => {});
  }, [localPdfUri]);

  // Never stay stuck in loading forever
  useEffect(() => {
    if (!loading) return undefined;
    const timer = setTimeout(() => setLoading(false), 10000);
    return () => clearTimeout(timer);
  }, [loading, useGoogleViewer]);

  const handleDownloadPdf = async () => {
    if (!rawUrl) return;
    if (Platform.OS === 'web') {
      Linking.openURL(rawUrl);
      return;
    }

    if (pdfDlState === 'completed') {
      Alert.alert('PDF Saved Offline', 'This PDF is already downloaded. Remove it?', [
        { text: 'Keep', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            await FileSystem.deleteAsync(localPdfUri, { idempotent: true });
            setPdfDlState('idle');
            setPdfDlPct(0);
          },
        },
      ]);
      return;
    }

    if (pdfDlState === 'downloading') return;

    try {
      setPdfDlState('downloading');
      setPdfDlPct(0);
      const dirInfo = await FileSystem.getInfoAsync(PDF_DIR);
      if (!dirInfo.exists) {
        await FileSystem.makeDirectoryAsync(PDF_DIR, { intermediates: true });
      }
      const task = FileSystem.createDownloadResumable(rawUrl, localPdfUri, {}, (prog) => {
        if (prog.totalBytesExpectedToWrite > 0) {
          setPdfDlPct(
            Math.min(100, Math.round((prog.totalBytesWritten / prog.totalBytesExpectedToWrite) * 100))
          );
        }
      });
      const res = await task.downloadAsync();
      if (res?.status && (res.status < 200 || res.status >= 300)) {
        await FileSystem.deleteAsync(localPdfUri, { idempotent: true });
        throw new Error(`HTTP_${res.status}`);
      }
      setPdfDlState('completed');
      setPdfDlPct(100);
    } catch {
      setPdfDlState('idle');
      setPdfDlPct(0);
      Alert.alert('Download Failed', 'Could not download this PDF right now. Please try again.');
    }
  };

  const handleCycleSpeed = () => {
    const idx = SPEED_CYCLE.indexOf(playbackSpeed);
    const next = SPEED_CYCLE[(idx + 1) % SPEED_CYCLE.length];
    changeSpeed(next);
  };

  const viewerUrl = useGoogleViewer
    ? `https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(rawUrl)}`
    : `https://mozilla.github.io/pdf.js/web/viewer.html?file=${encodeURIComponent(rawUrl)}`;

  const ratio = duration > 0 ? Math.min(1, Math.max(0, position / duration)) : 0;

  return (
    <View style={[styles.screen, { backgroundColor: '#0A1614' }]}>
      {/* Top Dark Emerald Header */}
      <View style={[styles.topHeader, { paddingTop: Math.max(insets.top + 8, 14) }]}>
        <View style={styles.headerRow}>
          <Pressable onPress={() => router.back()} hitSlop={10} style={styles.backBtn}>
            <MaterialCommunityIcons name="arrow-left" size={23} color="#FFFFFF" />
          </Pressable>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {displayTitle}
          </Text>
        </View>

        {/* Compact Control Bar: Zoom | Mushaf | Audio | Download PDF */}
        <View style={styles.toolbarRow}>
          <View style={styles.zoomPill}>
            <Pressable
              onPress={() => setZoom((z) => Math.max(60, z - 20))}
              hitSlop={6}
              style={styles.zoomBtn}
            >
              <MaterialCommunityIcons name="minus" size={16} color="#FFFFFF" />
            </Pressable>
            <Text style={styles.zoomText}>{zoom}%</Text>
            <Pressable
              onPress={() => setZoom((z) => Math.min(200, z + 20))}
              hitSlop={6}
              style={styles.zoomBtn}
            >
              <MaterialCommunityIcons name="plus" size={16} color="#FFFFFF" />
            </Pressable>
          </View>

          <Pressable
            onPress={() => {
              setUseGoogleViewer((v) => !v);
              setLoading(true);
              setError(false);
            }}
            style={styles.modeChip}
          >
            <MaterialCommunityIcons name="book-open-variant" size={14} color="#22C55E" />
            <Text style={styles.modeChipText}>{useGoogleViewer ? 'Google' : 'PDF.js'}</Text>
          </Pressable>

          <Pressable
            onPress={() => router.push('/player')}
            style={styles.modeChip}
          >
            <MaterialCommunityIcons name="headphones" size={14} color="#22C55E" />
            <Text style={styles.modeChipText}>Audio</Text>
          </Pressable>

          <Pressable
            onPress={handleDownloadPdf}
            style={[
              styles.dlChip,
              pdfDlState === 'completed' && {
                backgroundColor: 'rgba(34,197,94,0.22)',
                borderColor: '#22C55E',
              },
            ]}
            accessibilityLabel="Download PDF offline"
          >
            {pdfDlState === 'downloading' ? (
              <Text style={styles.dlPct}>{pdfDlPct}%</Text>
            ) : (
              <MaterialCommunityIcons
                name={pdfDlState === 'completed' ? 'check-circle' : 'download-outline'}
                size={17}
                color={pdfDlState === 'completed' ? '#4ADE80' : '#FFFFFF'}
              />
            )}
          </Pressable>
        </View>
      </View>

      {/* Center PDF Area */}
      <View style={styles.viewerWrap}>
        {rawUrl ? (
          <WebView
            key={viewerUrl}
            source={{ uri: viewerUrl }}
            style={{ flex: 1, backgroundColor: '#E5E7EB' }}
            textZoom={zoom}
            onLoadStart={() => {
              setLoading(true);
              setError(false);
            }}
            onLoadEnd={() => setLoading(false)}
            onError={() => {
              setLoading(false);
              setError(true);
            }}
            onHttpError={() => {
              setLoading(false);
              setError(true);
            }}
            javaScriptEnabled
            domStorageEnabled
            scalesPageToFit
            mixedContentMode="always"
          />
        ) : (
          <View style={styles.centerState}>
            <MaterialCommunityIcons name="file-alert-outline" size={44} color="#64748B" />
            <Text style={styles.stateText}>PDF link unavailable.</Text>
          </View>
        )}

        {loading ? (
          <View style={styles.loadingOverlay}>
            <ActivityIndicator size="large" color="#16A34A" />
            <Text style={styles.stateText}>Loading PDF...</Text>
          </View>
        ) : null}

        {error ? (
          <View style={styles.loadingOverlay}>
            <MaterialCommunityIcons name="file-document-alert-outline" size={44} color="#64748B" />
            <Text style={styles.stateText}>Could not load preview.</Text>
            <Pressable
              onPress={() => {
                setUseGoogleViewer((v) => !v);
                setLoading(true);
                setError(false);
              }}
              style={styles.retryBtn}
            >
              <Text style={styles.retryBtnText}>Switch Viewer</Text>
            </Pressable>
          </View>
        ) : null}

        {/* Floating "Open Tab" Pill */}
        {rawUrl ? (
          <Pressable
            onPress={() => Linking.openURL(rawUrl)}
            style={styles.openTabBtn}
          >
            <MaterialCommunityIcons name="open-in-new" size={16} color="#FFFFFF" />
            <Text style={styles.openTabText}>Open Tab</Text>
          </Pressable>
        ) : null}
      </View>

      {/* Bottom Dark Emerald Integrated Audio Player Deck */}
      {currentTrack ? (
        <LinearGradient
          colors={['#072E20', '#061F18', '#071412']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[
            styles.playerDeck,
            { paddingBottom: Math.max(insets.bottom + 8, 14) },
          ]}
        >
          {/* Top Row: Music icon | Title + Status | Speed | List | Play/Pause */}
          <View style={styles.playerTopRow}>
            <View style={styles.musicCircle}>
              <MaterialCommunityIcons name="music-note" size={22} color="#FFFFFF" />
            </View>

            <Pressable
              onPress={() => router.push(`/lesson/${currentTrack.id}`)}
              style={styles.trackMeta}
            >
              <Text style={styles.trackTitle} numberOfLines={1}>
                {currentTrack.title}
              </Text>
              <Text style={styles.trackStatus}>
                {isPlaying ? 'Playing' : 'Paused'}
              </Text>
            </Pressable>

            <Pressable onPress={handleCycleSpeed} style={styles.speedPill}>
              <Text style={styles.speedText}>{playbackSpeed}x</Text>
            </Pressable>

            <Pressable
              onPress={() =>
                currentTrack.series_id
                  ? router.push(`/series/${currentTrack.series_id}`)
                  : router.push('/player')
              }
              style={styles.iconActionBtn}
            >
              <MaterialCommunityIcons name="playlist-music-outline" size={21} color="#FFFFFF" />
            </Pressable>

            <Pressable onPress={togglePlayPause} style={styles.bigPlayBtn}>
              <MaterialCommunityIcons
                name={isPlaying ? 'pause' : 'play'}
                size={28}
                color="#FFFFFF"
              />
            </Pressable>
          </View>

          {/* Scrubber Bar */}
          <View style={styles.scrubberWrap}>
            <Pressable
              onLayout={(e) => setBarWidth(e.nativeEvent.layout.width)}
              onPress={(e) => {
                if (barWidth <= 0 || duration <= 0) return;
                const r = Math.min(1, Math.max(0, e.nativeEvent.locationX / barWidth));
                seekTo(r * duration);
              }}
              hitSlop={{ top: 10, bottom: 10 }}
              style={styles.scrubberTrack}
            >
              <View style={[styles.scrubberFill, { width: `${ratio * 100}%` }]} />
              <View style={[styles.scrubberThumb, { left: `${ratio * 100}%` }]} />
            </Pressable>
            <View style={styles.timeRow}>
              <Text style={styles.timeText}>{formatTime(position)}</Text>
              <Text style={styles.timeText}>{formatTime(duration)}</Text>
            </View>
          </View>

          {/* Bottom Skip Controls */}
          <View style={styles.skipRow}>
            <View style={styles.skipGroup}>
              <Pressable onPress={() => seekTo(0)} style={styles.skipCircle}>
                <MaterialCommunityIcons name="skip-previous" size={21} color="#4ADE80" />
              </Pressable>
              <Pressable onPress={() => seekBy(-10)} style={styles.skipCircle}>
                <MaterialCommunityIcons name="rewind" size={18} color="#4ADE80" />
                <Text style={styles.skipSubText}>-10s</Text>
              </Pressable>
            </View>

            <View style={styles.skipGroup}>
              <Pressable onPress={() => seekBy(10)} style={styles.skipCircle}>
                <MaterialCommunityIcons name="fast-forward" size={18} color="#4ADE80" />
                <Text style={styles.skipSubText}>+10s</Text>
              </Pressable>
              <Pressable onPress={() => router.push('/player')} style={styles.skipCircle}>
                <MaterialCommunityIcons name="skip-next" size={21} color="#4ADE80" />
              </Pressable>
            </View>
          </View>
        </LinearGradient>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  topHeader: {
    backgroundColor: '#0E1719',
    paddingHorizontal: 14,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.08)',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
  },
  backBtn: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 17,
    fontFamily: 'PlusJakartaSans_700Bold',
  },
  toolbarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  zoomPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#162129',
    borderRadius: 999,
    paddingHorizontal: 6,
    paddingVertical: 5,
    gap: 6,
  },
  zoomBtn: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  zoomText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_700Bold',
    minWidth: 36,
    textAlign: 'center',
  },
  modeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#102A24',
    borderWidth: 1,
    borderColor: 'rgba(34,197,94,0.28)',
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 7,
  },
  modeChipText: {
    color: '#4ADE80',
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_700Bold',
  },
  dlChip: {
    marginLeft: 'auto',
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#162129',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dlPct: {
    color: '#4ADE80',
    fontSize: 10,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
  },
  viewerWrap: {
    flex: 1,
    backgroundColor: '#E5E7EB',
    position: 'relative',
  },
  centerState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  stateText: {
    color: '#334155',
    fontSize: 13.5,
    fontFamily: 'PlusJakartaSans_600SemiBold',
  },
  retryBtn: {
    marginTop: 6,
    backgroundColor: '#166534',
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 10,
  },
  retryBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_700Bold',
  },
  openTabBtn: {
    position: 'absolute',
    right: 14,
    bottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#1E6B45',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
    elevation: 5,
  },
  openTabText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_700Bold',
  },
  playerDeck: {
    paddingHorizontal: 14,
    paddingTop: 14,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
  },
  playerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  musicCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#16A34A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  trackMeta: {
    flex: 1,
    minWidth: 0,
  },
  trackTitle: {
    color: '#FFFFFF',
    fontSize: 14,
    fontFamily: 'NotoSansEthiopic_700Bold',
  },
  trackStatus: {
    color: '#4ADE80',
    fontSize: 11.5,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    marginTop: 1,
  },
  speedPill: {
    backgroundColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  speedText: {
    color: '#4ADE80',
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
  },
  iconActionBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bigPlayBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#22C55E',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
  },
  scrubberWrap: {
    marginTop: 14,
  },
  scrubberTrack: {
    height: 4,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 2,
    justifyContent: 'center',
  },
  scrubberFill: {
    height: 4,
    backgroundColor: '#22C55E',
    borderRadius: 2,
  },
  scrubberThumb: {
    position: 'absolute',
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#4ADE80',
    marginLeft: -8,
    top: -6,
  },
  timeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  timeText: {
    color: '#4ADE80',
    fontSize: 11,
    fontFamily: 'PlusJakartaSans_700Bold',
  },
  skipRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
  },
  skipGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  skipCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(34,197,94,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipSubText: {
    color: '#4ADE80',
    fontSize: 9,
    fontFamily: 'PlusJakartaSans_700Bold',
    marginTop: -2,
  },
});
