import { useCallback, useEffect, useRef, useState } from 'react';
import { useAppStore } from '../store/useAppStore';

let sharedAudio = null;

function getAudioElement() {
  if (!sharedAudio && typeof window !== 'undefined' && typeof window.Audio !== 'undefined') {
    sharedAudio = new window.Audio();
  }
  return sharedAudio;
}

export function useAudioPlayer() {
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(0);
  const lastSavedAtRef = useRef(0);
  const pendingSeekRef = useRef(0);

  const currentTrack = useAppStore((s) => s.currentTrack);
  const isPlaying = useAppStore((s) => s.isPlaying);
  const playbackSpeed = useAppStore((s) => s.playbackSpeed);
  const positions = useAppStore((s) => s.positions);
  const downloads = useAppStore((s) => s.downloads);
  const setCurrentTrack = useAppStore((s) => s.setCurrentTrack);
  const setIsPlaying = useAppStore((s) => s.setIsPlaying);
  const savePosition = useAppStore((s) => s.savePosition);
  const setPlaybackSpeed = useAppStore((s) => s.setPlaybackSpeed);

  useEffect(() => {
    const audio = getAudioElement();
    if (!audio) return undefined;

    const onLoadedMetadata = () => {
      const dur = Number.isFinite(audio.duration) ? audio.duration : 0;
      if (dur > 0) setDuration(dur);
      if (pendingSeekRef.current > 3 && (dur === 0 || pendingSeekRef.current < dur - 5)) {
        audio.currentTime = pendingSeekRef.current;
        pendingSeekRef.current = 0;
      }
    };

    const onTimeUpdate = () => {
      const pos = audio.currentTime || 0;
      const dur = Number.isFinite(audio.duration) ? audio.duration : 0;
      setPosition(pos);
      if (dur > 0) setDuration(dur);

      const track = useAppStore.getState().currentTrack;
      const now = Date.now();
      if (track && pos > 0 && now - lastSavedAtRef.current >= 5000) {
        lastSavedAtRef.current = now;
        savePosition(track.id, pos, dur || track.duration_sec || 0);
      }
    };
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);
    const onEnded = () => setIsPlaying(false);

    audio.addEventListener('loadedmetadata', onLoadedMetadata);
    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('ended', onEnded);

    return () => {
      audio.removeEventListener('loadedmetadata', onLoadedMetadata);
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('ended', onEnded);
    };
  }, [savePosition, setIsPlaying]);

  const playLesson = useCallback(
    async (lesson) => {
      if (!lesson || !lesson.audio_url) return;
      setCurrentTrack(lesson);
      const audio = getAudioElement();
      if (!audio) return;

      const saved = positions[lesson.id]?.positionSec || 0;
      const isSameSrc = audio.src === lesson.audio_url;

      if (!isSameSrc) {
        pendingSeekRef.current =
          saved > 3 && (!lesson.duration_sec || saved < lesson.duration_sec - 5) ? saved : 0;
        setPosition(pendingSeekRef.current);
        setDuration(lesson.duration_sec || 0);
        audio.src = lesson.audio_url;
      }

      audio.playbackRate = playbackSpeed;
      await audio.play().catch((err) => console.warn('Web audio play failed:', err?.message));
    },
    [playbackSpeed, positions, setCurrentTrack]
  );

  const togglePlayPause = useCallback(async () => {
    const audio = getAudioElement();
    if (!audio) return;
    if (!audio.src && currentTrack?.audio_url) {
      await playLesson(currentTrack);
      return;
    }
    if (audio.paused) {
      await audio.play().catch(() => {});
    } else {
      audio.pause();
    }
  }, [currentTrack, playLesson]);

  const seekBy = useCallback(async (deltaSeconds) => {
    const audio = getAudioElement();
    if (!audio) return;
    const dur = Number.isFinite(audio.duration) ? audio.duration : Infinity;
    audio.currentTime = Math.min(dur, Math.max(0, (audio.currentTime || 0) + deltaSeconds));
  }, []);

  const seekTo = useCallback(async (seconds) => {
    const audio = getAudioElement();
    if (!audio) return;
    const dur = Number.isFinite(audio.duration) ? audio.duration : Infinity;
    const target = Math.min(dur, Math.max(0, seconds));
    audio.currentTime = target;
    setPosition(target);
  }, []);

  const changeSpeed = useCallback(
    async (rate) => {
      setPlaybackSpeed(rate);
      const audio = getAudioElement();
      if (audio) audio.playbackRate = rate;
    },
    [setPlaybackSpeed]
  );

  const stopPlayback = useCallback(async () => {
    const audio = getAudioElement();
    if (audio) {
      if (currentTrack && audio.currentTime > 0) {
        const dur = Number.isFinite(audio.duration) ? audio.duration : currentTrack.duration_sec || 0;
        savePosition(currentTrack.id, audio.currentTime, dur);
      }
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
    }
    pendingSeekRef.current = 0;
    setPosition(0);
    setDuration(0);
    setIsPlaying(false);
    setCurrentTrack(null);
  }, [currentTrack, savePosition, setIsPlaying, setCurrentTrack]);

  const isOfflineTrack = Boolean(
    currentTrack &&
      downloads[currentTrack.id]?.status === 'completed' &&
      downloads[currentTrack.id]?.localUri
  );

  return {
    currentTrack,
    isPlaying,
    isOfflineTrack,
    position,
    duration: duration || currentTrack?.duration_sec || 0,
    playbackSpeed,
    playLesson,
    togglePlayPause,
    seekBy,
    seekTo,
    changeSpeed,
    stopPlayback,
  };
}
