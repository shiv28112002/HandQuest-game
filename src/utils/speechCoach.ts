/**
 * SpeechCoach — Calm adult voice instruction engine for HandQuest gameplay.
 *
 * Guarantees:
 * - Uses browser Web Speech API (speechSynthesis) with calm adult voice selection.
 * - Prevents overlapping speech by cancelling any in-flight utterance before speaking.
 * - Prevents duplicate speech across repeated 20Hz/60fps camera frames via cue deduplication.
 * - Cancels pending speech immediately on mute, pause, stop, or unmount.
 * - Gracefully degrades to on-screen captions when muted or when speechSynthesis is unavailable.
 */

export interface SpeechLogEntry {
  text: string;
  key: string;
  timestamp: number;
  reason: 'event' | 'repeat' | 'resume';
  spoken: boolean;
}

declare global {
  interface Window {
    __HANDQUEST_SPEECH_LOG__?: SpeechLogEntry[];
  }
}

const AVOID_VOICE_PATTERNS = [
  /bubbles/i,
  /bells/i,
  /cellos/i,
  /zarvox/i,
  /trinoids/i,
  /albert/i,
  /bad news/i,
  /good news/i,
  /bahh/i,
  /boing/i,
  /junior/i,
  /whisper/i,
  /hysterical/i,
  /deranged/i,
  /pipe organ/i,
  /superstar/i,
  /wobble/i,
  /jester/i,
  /novelty/i,
  /child/i,
  /kid/i,
];

const PREFERRED_ADULT_VOICE_PATTERNS = [
  /samantha/i,
  /google us english/i,
  /google uk english female/i,
  /google uk english male/i,
  /aria/i,
  /jenny/i,
  /guy/i,
  /ava/i,
  /serena/i,
  /daniel/i,
  /karen/i,
  /moira/i,
  /alex/i,
  /natural/i,
  /neural/i,
];

export function isSpeechSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.speechSynthesis !== 'undefined' &&
    typeof SpeechSynthesisUtterance !== 'undefined'
  );
}

export function pickCalmAdultVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  if (!voices || voices.length === 0) return null;

  const englishVoices = voices.filter((v) => /^en([-_]|$)/i.test(v.lang || ''));
  const pool = englishVoices.length > 0 ? englishVoices : voices;

  let bestVoice: SpeechSynthesisVoice | null = null;
  let bestScore = -Infinity;

  for (const v of pool) {
    const name = v.name || '';
    if (AVOID_VOICE_PATTERNS.some((re) => re.test(name))) continue;

    let score = 0;
    if (/^en-US$/i.test(v.lang)) score += 30;
    else if (/^en-GB$/i.test(v.lang)) score += 24;
    else if (/^en/i.test(v.lang)) score += 16;

    if (v.localService) score += 8;
    if (v.default) score += 6;

    const prefIdx = PREFERRED_ADULT_VOICE_PATTERNS.findIndex((re) => re.test(name));
    if (prefIdx >= 0) {
      score += 50 - prefIdx * 2;
    }

    if (score > bestScore) {
      bestScore = score;
      bestVoice = v;
    }
  }

  return bestVoice || pool[0] || null;
}

export class SpeechCoach {
  private lastCueKey: string | null = null;
  private lastCueText: string | null = null;
  private cachedVoice: SpeechSynthesisVoice | null = null;
  private voiceListenerBound = false;

  constructor() {
    this.initVoiceSelection();
  }

  private initVoiceSelection(): void {
    if (!isSpeechSupported()) return;
    try {
      const synth = window.speechSynthesis;
      const updateVoice = () => {
        const list = synth.getVoices();
        if (list && list.length > 0) {
          this.cachedVoice = pickCalmAdultVoice(list);
        }
      };
      updateVoice();
      if (!this.voiceListenerBound && typeof synth.addEventListener === 'function') {
        synth.addEventListener('voiceschanged', updateVoice);
        this.voiceListenerBound = true;
      }
    } catch {
      // Ignore browser voice enumeration errors; captions remain visible.
    }
  }

  private recordLog(entry: SpeechLogEntry): void {
    if (typeof window === 'undefined') return;
    if (!Array.isArray(window.__HANDQUEST_SPEECH_LOG__)) {
      window.__HANDQUEST_SPEECH_LOG__ = [];
    }
    window.__HANDQUEST_SPEECH_LOG__.push(entry);
    if (window.__HANDQUEST_SPEECH_LOG__.length > 80) {
      window.__HANDQUEST_SPEECH_LOG__.shift();
    }
  }

  public resetHistory(): void {
    this.lastCueKey = null;
    this.lastCueText = null;
  }

  public cancel(): void {
    if (!isSpeechSupported()) return;
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Safe no-op
    }
  }

  /**
   * Speaks a single short instruction cue.
   * Deduplicates consecutive identical cues unless `force` is true (used for Repeat and Resume).
   */
  public speak(
    text: string,
    options: {
      key?: string;
      muted: boolean;
      force?: boolean;
      reason?: 'event' | 'repeat' | 'resume';
    }
  ): boolean {
    const cleanText = text.trim();
    if (!cleanText) return false;

    const cueKey = options.key ?? cleanText;
    const force = Boolean(options.force);
    const reason = options.reason ?? 'event';

    // Deduplicate repeated frames with the exact same cue
    if (!force && cueKey === this.lastCueKey && cleanText === this.lastCueText) {
      return false;
    }

    this.lastCueKey = cueKey;
    this.lastCueText = cleanText;

    if (options.muted || !isSpeechSupported()) {
      this.recordLog({
        text: cleanText,
        key: cueKey,
        timestamp: Date.now(),
        reason,
        spoken: false,
      });
      return false;
    }

    try {
      const synth = window.speechSynthesis;
      // Cancel any currently playing or queued speech so instructions never overlap
      synth.cancel();

      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.lang = 'en-US';
      utterance.rate = 0.94;
      utterance.pitch = 1.0;
      utterance.volume = 1.0;

      if (!this.cachedVoice) {
        this.cachedVoice = pickCalmAdultVoice(synth.getVoices());
      }
      if (this.cachedVoice) {
        utterance.voice = this.cachedVoice;
      }

      synth.speak(utterance);
      this.recordLog({
        text: cleanText,
        key: cueKey,
        timestamp: Date.now(),
        reason,
        spoken: true,
      });
      return true;
    } catch {
      this.recordLog({
        text: cleanText,
        key: cueKey,
        timestamp: Date.now(),
        reason,
        spoken: false,
      });
      return false;
    }
  }
}
