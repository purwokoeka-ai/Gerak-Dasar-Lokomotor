import type { MovementId } from '../types';

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    audioCtx = new AudioCtx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playTone(
  freq: number,
  duration = 0.14,
  type: OscillatorType = 'triangle',
  gainPeak = 0.08,
  delay = 0,
): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playSelectChime(): void {
  playTone(523.25, 0.12, 'triangle', 0.07, 0); // C5
  playTone(659.25, 0.15, 'triangle', 0.07, 0.055); // E5
}

export function playStepSound(movement: MovementId, isJumpEvent: boolean): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  if (isJumpEvent) {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    const startF = movement === 'melompat' ? 210 : 280;
    const endF = movement === 'melompat' ? 460 : 520;
    osc.frequency.setValueAtTime(startF, now);
    osc.frequency.exponentialRampToValueAtTime(endF, now + 0.14);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.06, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.2);
    return;
  }

  const freqMap: Record<MovementId, number> = {
    berjalan: 145,
    berlari: 190,
    melompat: 120,
    meloncat: 165,
    berjinjit: 320,
    merangkak: 105,
  };
  const baseFreq = freqMap[movement] ?? 150;
  const jitter = (Math.random() - 0.5) * 18;
  playTone(baseFreq + jitter, 0.055, 'sine', movement === 'berjinjit' ? 0.022 : 0.032);
}

export function playCorrectFanfare(): void {
  playTone(523.25, 0.18, 'triangle', 0.09, 0); // C5
  playTone(659.25, 0.18, 'triangle', 0.09, 0.09); // E5
  playTone(783.99, 0.22, 'triangle', 0.09, 0.18); // G5
  playTone(1046.5, 0.36, 'sine', 0.08, 0.28); // C6
}

export function playTryAgainSound(): void {
  playTone(300, 0.16, 'sine', 0.06, 0);
  playTone(235, 0.22, 'sine', 0.06, 0.12);
}

export function speakIndonesian(text: string): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'id-ID';
    utter.rate = 0.92;
    utter.pitch = 1.08;
    const voices = window.speechSynthesis.getVoices();
    const idVoice = voices.find((v) => v.lang.toLowerCase().startsWith('id'));
    if (idVoice) utter.voice = idVoice;
    window.speechSynthesis.speak(utter);
  } catch {
    // Ignore synthesis errors in restricted environments
  }
}

export function stopSpeech(): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore
  }
}
