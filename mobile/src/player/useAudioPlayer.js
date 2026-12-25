import { useCallback, useEffect, useRef } from 'react';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import { NativeModules } from 'react-native';
import { useAppStore } from '../store/useAppStore';

const isExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;
const hasTrackPlayer = !isExpoGo && Boolean(NativeModules?.TrackPlayerModule);

let tpModule = null;
if (hasTrackPlayer) {
  try {
    tpModule = require('react-native-track-player');
  } catch (error) {
    console.warn('TrackPlayer load failed:', error?.message);
    tpModule = null;
  }
}

let playerInitialized = false;

export async function ensurePlayerSetup() {
  if (!tpModule) return false;
  if (playerInitialized) return true;
  const TrackPlayer = tpModule.default;
  const { AppKilledPlaybackBehavior, Capability } = tpModule;
  try {
    await TrackPlayer.setupPlayer();
  } catch (error) {
    const msg = String(error?.message || '').toLowerCase();
    // Ignore "player has already been initialized" errors
    if (!msg.includes('already') && !msg.includes('initialized')) {
      console.warn('TrackPlayer setup unavailable:', error?.message);
      return false;
    }
  }
  try {
    await TrackPlayer.updateOptions({
      android: {
        appKilledPlaybackBehavior: AppKilledPlaybackBehavior.ContinuePlayback,
      },
      capabilities: [
        Capability.Play,
        Capability.Pause,
        Capability.SeekTo,
        Capability.JumpForward,
        Capability.JumpBackward,
        Capability.Stop,
      ],
      compactCapabilities: [Capability.Play, Capability.Pause, Capability.JumpForward],
      forwardJumpInterval: 15,
      backwardJumpInterval: 15,
    });
  } catch {
    // non-fatal
  }
  playerInitialized = true;
  return true;
}

function useNativeTrackPlayer() {
  const TrackPlayer = tpModule.default;
  const { State, usePlaybackState, useProgress } = tpModule;
  const playbackState = usePlaybackState();
  const progress = useProgress(1000);
  const lastSavedAtRef = useRef(0);

  const currentTrack = useAppStore((s) => s.currentTrack);
  const playbackSpeed = useAppStore((s) => s.playbackSpeed);
  const positions = useAppStore((s) => s.positions);
  const downloads = useAppStore((s) => s.downloads);
  const setCurrentTrack = useAppStore((s) => s.setCurrentTrack);
  const setIsPlaying = useAppStore((s) => s.setIsPlaying);
  const savePosition = useAppStore((s) => s.savePosition);
  const setPlaybackSpeed = useAppStore((s) => s.setPlaybackSpeed);

  const isPlaying = playbackState?.state === State.Playing;

  useEffect(() => {
    setIsPlaying(isPlaying);
  }, [isPlaying, setIsPlaying]);

  useEffect(() => {
    if (!currentTrack || !isPlaying || progress.position <= 0) return;
    const now = Date.now();
    if (now - lastSavedAtRef.current >= 5000) {
      lastSavedAtRef.current = now;
      savePosition(currentTrack.id, progress.position, progress.duration || currentTrack.duration_sec || 0);
    }
  }, [currentTrack, isPlaying, progress.position, progress.duration, savePosition]);

  const playLesson = useCallback(
    async (lesson) => {
      if (!lesson) return;
      const localRecord = downloads[lesson.id];
      const mediaUrl =
        localRecord?.status === 'completed' && localRecord.localUri
          ? localRecord.localUri
          : lesson.audio_url;

      if (!mediaUrl) return;

      const ready = await ensurePlayerSetup();
      setCurrentTrack(lesson);
      if (!ready) return;

      await TrackPlayer.reset();
      await TrackPlayer.add({
        id: lesson.id,
        url: mediaUrl,
        title: lesson.title,
        artist: lesson.speaker || 'Sheikh Abu Nibras',
        album: lesson.series_title || lesson.category_name || 'Islamic Lessons',
        duration: lesson.duration_sec,
      });

      const saved = positions[lesson.id]?.positionSec || 0;
      if (saved > 3 && (!lesson.duration_sec || saved < lesson.duration_sec - 5)) {
        await TrackPlayer.seekTo(saved);
      }

      await TrackPlayer.setRate(playbackSpeed);
      await TrackPlayer.play();
    },
    [downloads, positions, playbackSpeed, setCurrentTrack, TrackPlayer]
  );

  const togglePlayPause = useCallback(async () => {
    const ready = await ensurePlayerSetup();
    if (!ready) return;
    if (isPlaying) {
      await TrackPlayer.pause();
      if (currentTrack) {
        savePosition(currentTrack.id, progress.position, progress.duration || currentTrack.duration_sec || 0);
      }
    } else {
      await TrackPlayer.play();
    }
  }, [isPlaying, currentTrack, progress.position, progress.duration, savePosition, TrackPlayer]);

  const seekBy = useCallback(
    async (deltaSeconds) => {
      const ready = await ensurePlayerSetup();
      if (!ready) return;
      const target = Math.max(0, (progress.position || 0) + deltaSeconds);
      await TrackPlayer.seekTo(target);
    },
    [progress.position, TrackPlayer]
  );

  const seekTo = useCallback(
    async (seconds) => {
      const ready = await ensurePlayerSetup();
      if (!ready) return;
      await TrackPlayer.seekTo(Math.max(0, seconds));
    },
    [TrackPlayer]
  );

  const changeSpeed = useCallback(
    async (rate) => {
      setPlaybackSpeed(rate);
      const ready = await ensurePlayerSetup();
      if (ready) {
        await TrackPlayer.setRate(rate);
      }
    },
    [setPlaybackSpeed, TrackPlayer]
  );

  const stopPlayback = useCallback(async () => {
    try {
      const ready = await ensurePlayerSetup();
      if (ready) {
        if (currentTrack) {
          savePosition(
            currentTrack.id,
            progress.position,
            progress.duration || currentTrack.duration_sec || 0
          );
        }
        await TrackPlayer.reset();
      }
    } catch {
      // ignore reset errors
    }
    setIsPlaying(false);
    setCurrentTrack(null);
  }, [currentTrack, progress.position, progress.duration, savePosition, setIsPlaying, setCurrentTrack, TrackPlayer]);

  const isOfflineTrack = Boolean(
    currentTrack &&
      downloads[currentTrack.id]?.status === 'completed' &&
      downloads[currentTrack.id]?.localUri
  );

  return {
    currentTrack,
    isPlaying,
    isOfflineTrack,
    position: progress.position,
    duration: progress.duration || currentTrack?.duration_sec || 0,
    playbackSpeed,
    playLesson,
    togglePlayPause,
    seekBy,
    seekTo,
    changeSpeed,
    stopPlayback,
  };
}

function useExpoGoFallbackPlayer() {
  const currentTrack = useAppStore((s) => s.currentTrack);
  const isPlaying = useAppStore((s) => s.isPlaying);
  const playbackSpeed = useAppStore((s) => s.playbackSpeed);
  const downloads = useAppStore((s) => s.downloads);
  const setCurrentTrack = useAppStore((s) => s.setCurrentTrack);
  const setIsPlaying = useAppStore((s) => s.setIsPlaying);
  const setPlaybackSpeed = useAppStore((s) => s.setPlaybackSpeed);

  const playLesson = useCallback(
    async (lesson) => {
      if (!lesson) return;
      setCurrentTrack(lesson);
      setIsPlaying(false);
    },
    [setCurrentTrack, setIsPlaying]
  );

  const togglePlayPause = useCallback(async () => {
    setIsPlaying(!isPlaying);
  }, [isPlaying, setIsPlaying]);

  const seekBy = useCallback(async () => {}, []);
  const seekTo = useCallback(async () => {}, []);
  const changeSpeed = useCallback(async (rate) => setPlaybackSpeed(rate), [setPlaybackSpeed]);
  const stopPlayback = useCallback(async () => {
    setIsPlaying(false);
    setCurrentTrack(null);
  }, [setIsPlaying, setCurrentTrack]);

  const isOfflineTrack = Boolean(
    currentTrack &&
      downloads[currentTrack.id]?.status === 'completed' &&
      downloads[currentTrack.id]?.localUri
  );

  return {
    currentTrack,
    isPlaying,
    isOfflineTrack,
    position: 0,
    duration: currentTrack?.duration_sec || 0,
    playbackSpeed,
    playLesson,
    togglePlayPause,
    seekBy,
    seekTo,
    changeSpeed,
    stopPlayback,
  };
}

export const useAudioPlayer = tpModule ? useNativeTrackPlayer : useExpoGoFallbackPlayer;
