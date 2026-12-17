import { registerPlayback } from './src/player/registerPlayback';

// Register background playback service before loading Expo Router entry (SRS 10.1)
registerPlayback();

import 'expo-router/entry';
