import React, { useEffect, useState } from 'react';
import { Alert, Linking, Platform, Pressable, StyleSheet, Text } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system/legacy';
import { useAppStore } from '../store/useAppStore';
import { getThemeColors } from '../theme/colors';

const PDF_DIR = `${FileSystem.documentDirectory || ''}pdfs/`;

export function getSafePdfFilename(url = '') {
  const hash = String(url)
    .split('')
    .reduce((acc, ch) => ((acc << 5) - acc + ch.charCodeAt(0)) | 0, 0);
  return `kitab_${Math.abs(hash)}.pdf`;
}

export function PdfDownloadButton({ url, size = 32 }) {
  const theme = useAppStore((s) => s.theme);
  const colorStyle = useAppStore((s) => s.colorStyle);
  const colors = getThemeColors(theme, colorStyle);

  const [state, setState] = useState('idle'); // idle | downloading | completed
  const [pct, setPct] = useState(0);

  const localUri = url && Platform.OS !== 'web' ? `${PDF_DIR}${getSafePdfFilename(url)}` : '';

  useEffect(() => {
    if (!localUri) return;
    FileSystem.getInfoAsync(localUri)
      .then((info) => {
        if (info.exists && (info.size || 0) > 0) {
          setState('completed');
          setPct(100);
        }
      })
      .catch(() => {});
  }, [localUri]);

  const handlePress = async (e) => {
    e?.stopPropagation?.();
    if (!url) return;
    if (Platform.OS === 'web') {
      Linking.openURL(url);
      return;
    }

    if (state === 'completed') {
      Alert.alert('PDF Saved Offline', 'Remove this downloaded PDF from your device?', [
        { text: 'Keep', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            await FileSystem.deleteAsync(localUri, { idempotent: true });
            setState('idle');
            setPct(0);
          },
        },
      ]);
      return;
    }

    if (state === 'downloading') return;

    try {
      setState('downloading');
      setPct(0);
      const dirInfo = await FileSystem.getInfoAsync(PDF_DIR);
      if (!dirInfo.exists) {
        await FileSystem.makeDirectoryAsync(PDF_DIR, { intermediates: true });
      }
      const task = FileSystem.createDownloadResumable(url, localUri, {}, (prog) => {
        if (prog.totalBytesExpectedToWrite > 0) {
          setPct(Math.min(100, Math.round((prog.totalBytesWritten / prog.totalBytesExpectedToWrite) * 100)));
        }
      });
      const res = await task.downloadAsync();
      if (res?.status && (res.status < 200 || res.status >= 300)) {
        await FileSystem.deleteAsync(localUri, { idempotent: true });
        throw new Error(`HTTP_${res.status}`);
      }
      setState('completed');
      setPct(100);
    } catch {
      setState('idle');
      setPct(0);
      Alert.alert('Download Failed', 'Could not download this PDF right now.');
    }
  };

  return (
    <Pressable
      onPress={handlePress}
      hitSlop={6}
      accessibilityLabel={state === 'completed' ? 'PDF saved offline' : 'Download PDF'}
      style={[
        styles.btn,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor:
            state === 'completed'
              ? colors.primarySoft
              : state === 'downloading'
              ? colors.goldSoft
              : colors.surfaceMuted,
          borderColor: state === 'completed' ? colors.primary : colors.border,
        },
      ]}
    >
      {state === 'downloading' ? (
        <Text style={[styles.pct, { color: colors.goldText }]}>{pct}%</Text>
      ) : (
        <MaterialCommunityIcons
          name={state === 'completed' ? 'check-circle' : 'download-outline'}
          size={Math.round(size * 0.52)}
          color={state === 'completed' ? colors.primary : colors.text}
        />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pct: {
    fontSize: 9,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
  },
});
