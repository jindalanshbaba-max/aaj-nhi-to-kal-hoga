const SOUND_MUTE_KEY = 'atk_sound_fx_muted_v1';

let sharedAudioCtx: AudioContext | null = null;
let cachedMuted: boolean | null = null;

export function isSoundMuted(): boolean {
  if (cachedMuted !== null) return cachedMuted;
  try {
    cachedMuted = localStorage.getItem(SOUND_MUTE_KEY) === '1';
  } catch {
    cachedMuted = false;
  }
  return cachedMuted;
}

export function setSoundMuted(muted: boolean): void {
  cachedMuted = muted;
  try {
    localStorage.setItem(SOUND_MUTE_KEY, muted ? '1' : '0');
  } catch {
    // ignore storage quota / privacy mode
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent<boolean>('atk-sound-mute-changed', { detail: muted }));
  }
}

export function subscribeSoundMuted(listener: (muted: boolean) => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const onMuteChanged = (e: Event) => {
    const custom = e as CustomEvent<boolean>;
    if (typeof custom.detail === 'boolean') {
      listener(custom.detail);
    } else {
      listener(isSoundMuted());
    }
  };
  const onStorage = (e: StorageEvent) => {
    if (e.key === SOUND_MUTE_KEY) {
      cachedMuted = e.newValue === '1';
      listener(cachedMuted);
    }
  };
  window.addEventListener('atk-sound-mute-changed', onMuteChanged);
  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener('atk-sound-mute-changed', onMuteChanged);
    window.removeEventListener('storage', onStorage);
  };
}

function getAudioContext(): AudioContext | null {
  if (isSoundMuted()) return null;
  try {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
      sharedAudioCtx = new Ctor();
    }
    if (sharedAudioCtx.state === 'suspended') {
      void sharedAudioCtx.resume().catch(() => {});
    }
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

function scheduleTone(
  ctx: AudioContext,
  freq: number,
  startOffsetSec: number,
  durationSec: number,
  peakGain: number,
  type: OscillatorType = 'sine',
  endFreq?: number
): void {
  const t0 = ctx.currentTime + startOffsetSec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (endFreq && endFreq !== freq) {
    osc.frequency.exponentialRampToValueAtTime(endFreq, t0 + durationSec);
  }
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.linearRampToValueAtTime(peakGain, t0 + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + durationSec);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + durationSec + 0.02);
}

/** Crisp upward two-tone chime when Live Poll starts */
export function playPollStartChime(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    scheduleTone(ctx, 587.33, 0, 0.14, 0.14, 'triangle'); // D5
    scheduleTone(ctx, 880, 0.085, 0.22, 0.16, 'sine'); // A5
  } catch {
    // ignore
  }
}

/** Crisp broadcast tick during final 5s countdown */
export function playCountdownTick(urgent = false): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    scheduleTone(ctx, urgent ? 1046.5 : 820, 0, 0.065, urgent ? 0.12 : 0.08, 'triangle');
  } catch {
    // ignore
  }
}

/** Clean studio bell when poll closes */
export function playPollEndChime(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    scheduleTone(ctx, 880, 0, 0.34, 0.16, 'sine', 587.33);
    scheduleTone(ctx, 440, 0.06, 0.32, 0.08, 'triangle');
  } catch {
    // ignore
  }
}

/** Sparkle triad when revealing answer / poll result */
export function playRevealChime(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    scheduleTone(ctx, 523.25, 0, 0.16, 0.12, 'triangle'); // C5
    scheduleTone(ctx, 659.25, 0.06, 0.18, 0.12, 'triangle'); // E5
    scheduleTone(ctx, 783.99, 0.12, 0.24, 0.14, 'sine'); // G5
    scheduleTone(ctx, 1046.5, 0.17, 0.32, 0.13, 'sine'); // C6
  } catch {
    // ignore
  }
}
