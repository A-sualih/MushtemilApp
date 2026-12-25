import Constants, { ExecutionEnvironment } from 'expo-constants';
import { NativeModules } from 'react-native';

export function registerPlayback() {
  const isExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;
  if (isExpoGo || !NativeModules?.TrackPlayerModule) {
    return;
  }

  try {
    const TrackPlayer = require('react-native-track-player').default;
    const { playbackService } = require('./playbackService');
    if (TrackPlayer && typeof TrackPlayer.registerPlaybackService === 'function') {
      TrackPlayer.registerPlaybackService(() => playbackService);
    }
  } catch (error) {
    console.warn('TrackPlayer registration skipped:', error?.message);
  }
}
