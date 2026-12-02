let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioCtx) {
      audioCtx = new AudioCtx();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playChime(frequency = 523.25, duration = 0.28, volume = 0.12): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(frequency, now);

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playSuccessChord(): void {
  const notes = [523.25, 659.25, 783.99]; // C5, E5, G5
  notes.forEach((freq, idx) => {
    setTimeout(() => playChime(freq, 0.35, 0.09), idx * 70);
  });
}

export function playSoftCue(): void {
  playChime(440, 0.16, 0.07);
}

export function playGearClick(): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  // Crisp mechanical brass gear latch click
  const clickOsc = ctx.createOscillator();
  const clickGain = ctx.createGain();
  clickOsc.type = 'triangle';
  clickOsc.frequency.setValueAtTime(240, now);
  clickOsc.frequency.exponentialRampToValueAtTime(95, now + 0.045);

  clickGain.gain.setValueAtTime(0.001, now);
  clickGain.gain.linearRampToValueAtTime(0.14, now + 0.006);
  clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);

  clickOsc.connect(clickGain);
  clickGain.connect(ctx.destination);
  clickOsc.start(now);
  clickOsc.stop(now + 0.06);

  // Warm confirming water-chime resonance
  setTimeout(() => playChime(587.33, 0.24, 0.08), 55);
  setTimeout(() => playChime(783.99, 0.3, 0.07), 125);
}

export const FINGER_NOTE_FREQUENCIES: Record<'thumb' | 'index' | 'middle' | 'ring' | 'pinky', { note: string; freq: number }> = {
  thumb: { note: 'C4', freq: 261.63 },
  index: { note: 'D4', freq: 293.66 },
  middle: { note: 'E4', freq: 329.63 },
  ring: { note: 'G4', freq: 392.0 },
  pinky: { note: 'A4', freq: 440.0 },
};
