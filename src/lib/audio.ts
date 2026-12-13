// Lecture audio : MP3 pré-générés (assets/audio), sinon voix du système en secours (SPEC § 3, plan B).
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import * as Speech from 'expo-speech';
import { AUDIO } from '@/audio/manifest';
import type { Speakable } from '@/content';

let player: AudioPlayer | null = null;
let modeSet = false;
let fallbackListeners: ((v: boolean) => void)[] = [];

export function hasRecordedAudio(id: string): boolean {
  return !!AUDIO[id];
}

/** Vrai si au moins un fichier audio manque (=> voix de secours utilisée). */
export function onFallback(cb: (v: boolean) => void) {
  fallbackListeners.push(cb);
  return () => {
    fallbackListeners = fallbackListeners.filter((x) => x !== cb);
  };
}

function getPlayer(): AudioPlayer {
  if (!player) player = createAudioPlayer(null);
  return player;
}

export function stopAudio() {
  try {
    player?.pause();
  } catch {}
  Speech.stop();
}

/**
 * Joue une phrase. Résout la promesse à la fin de la lecture (approximativement) et renvoie la durée en secondes.
 */
export async function play(s: Speakable, slow = false): Promise<number> {
  stopAudio();
  if (!modeSet) {
    modeSet = true;
    setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
  }
  const entry = AUDIO[s.id];
  if (entry) {
    const p = getPlayer();
    const src = slow && entry.slow ? entry.slow : entry.normal;
    p.replace(src);
    // Si la version lente n'existe pas, on ralentit le fichier normal.
    try {
      p.setPlaybackRate(slow && !entry.slow ? 0.75 : 1);
    } catch {}
    p.play();
    return new Promise((resolve) => {
      const start = Date.now();
      const sub = p.addListener('playbackStatusUpdate', (st) => {
        if (st.didJustFinish) {
          sub.remove();
          resolve(st.duration || (Date.now() - start) / 1000);
        }
      });
      setTimeout(() => {
        sub.remove();
        resolve((Date.now() - start) / 1000);
      }, 15000);
    });
  }
  fallbackListeners.forEach((cb) => cb(true));
  return new Promise((resolve) => {
    const start = Date.now();
    const done = () => resolve((Date.now() - start) / 1000);
    Speech.speak(s.ar_tts, {
      language: 'ar',
      rate: slow ? 0.6 : 0.9,
      onDone: done,
      onStopped: done,
      onError: done,
    });
    setTimeout(done, 12000);
  });
}
