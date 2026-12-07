/** Read-aloud with the browser's own speech synthesis.
 *
 *  Nothing leaves the device: the text is spoken locally by the OS voice, so the
 *  feature works offline (PWA) and keeps the book's text private. Long lessons
 *  are cut into sentences because Chrome stops an utterance after ~15 s; each
 *  chunk is queued and the queue is what stop()/pause() act on.
 */
import type { Lang } from './types';

export type SpeechState = 'idle' | 'playing' | 'paused';

export interface SpeechEvents {
  onState?: (s: SpeechState) => void;
  onProgress?: (spokenChars: number, totalChars: number) => void;
  onEnd?: () => void;
  onError?: (reason: 'unsupported' | 'error') => void;
}

const supported = () => typeof window !== 'undefined' && 'speechSynthesis' in window;

function splitSentences(text: string): string[] {
  // keep the punctuation with its sentence, and cap the chunk length
  const parts = text
    .replace(/\s+/g, ' ')
    .split(/(?<=[.!?؟।;:])\s+(?![0-9]+[.)])/u)
    .flatMap(s => (s.length > 220 ? s.match(/.{1,200}(\s|$)/g) ?? [s] : [s]))
    .map(s => s.trim())
    .filter(Boolean);
  return parts;
}

export class Speech {
  private chunks: string[] = [];
  private index = 0;
  private utter: SpeechSynthesisUtterance | null = null;
  private chars = 0;
  private total = 0;
  private ev: SpeechEvents;
  private lang: Lang;
  private rate = 1;
  private voiceURI: string | null = null;
  private stopped = true;

  constructor(lang: Lang, ev: SpeechEvents, opts?: { rate?: number; voice?: string | null }) {
    this.lang = lang;
    this.ev = ev;
    if (opts?.rate) this.rate = opts.rate;
    if (opts?.voice) this.voiceURI = opts.voice;
  }

  static isSupported() { return supported(); }

  static voices(lang: Lang): SpeechSynthesisVoice[] {
    if (!supported()) return [];
    const want = lang === 'ar' ? 'ar' : 'fr';
    return window.speechSynthesis.getVoices()
      .filter(v => v.lang.toLowerCase().startsWith(want))
      .sort((a, b) => {
        // offline voices first, then the ones that look like OS voices
        const local = Number(b.localService) - Number(a.localService);
        if (local) return local;
        return a.name.localeCompare(b.name);
      });
  }

  /** Every voice the browser exposes, whatever the language. */
  static allVoices(): SpeechSynthesisVoice[] {
    if (!supported()) return [];
    return window.speechSynthesis.getVoices()
      .sort((a, b) => a.lang.localeCompare(b.lang) || a.name.localeCompare(b.name));
  }

  /** True when the engine exists and at least one voice (any language) is usable. */
  static engineReady(): boolean {
    if (!supported()) return false;
    return window.speechSynthesis.getVoices().length > 0;
  }

  static hasVoice(lang: Lang) { return Speech.voices(lang).length > 0; }

  /** Warm the voice list. Chrome fills it asynchronously; calling getVoices()
   *  early (and on voiceschanged) avoids an empty picker on first open. */
  static prime(onChange?: () => void) {
    if (!supported()) return () => {};
    const fire = () => onChange?.();
    window.speechSynthesis.getVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', fire);
    const t = window.setInterval(fire, 500);
    window.setTimeout(() => window.clearInterval(t), 4000);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', fire);
      window.clearInterval(t);
    };
  }

  setRate(rate: number) {
    this.rate = rate;
    if (this.utter) { /* applies to the next chunk */ }
  }

  setVoice(uri: string | null) { this.voiceURI = uri; }

  /** Start (or restart) from the top with a new text. */
  speak(text: string) {
    if (!supported()) { this.ev.onError?.('unsupported'); return; }
    this.stop();
    this.chunks = splitSentences(text);
    this.total = this.chunks.reduce((n, c) => n + c.length, 0);
    this.index = 0; this.chars = 0; this.stopped = false;
    this.ev.onProgress?.(0, this.total);
    this.ev.onState?.('playing');
    this.speakCurrent();
  }

  private speakCurrent() {
    const synth = window.speechSynthesis;
    if (this.stopped) return;
    if (this.index >= this.chunks.length) {
      this.stop();
      this.ev.onEnd?.();
      return;
    }
    const u = new SpeechSynthesisUtterance(this.chunks[this.index]);
    const want = this.lang === 'ar' ? 'ar' : 'fr';
    const voices = Speech.voices(this.lang);
    // no voice for this language on the device: use the chosen one, else any voice,
    // else the browser default. The text is spoken either way.
    const chosen = voices.find(v => v.voiceURI === this.voiceURI)
      ?? voices[0]
      ?? Speech.allVoices().find(v => v.voiceURI === this.voiceURI)
      ?? Speech.allVoices()[0];
    if (chosen) {
      // some engines expose voice objects that refuse assignment: never let that
      // abort the playback, the utterance still speaks with the default voice
      try { u.voice = chosen; } catch { /* keep the default voice */ }
    }
    u.lang = chosen?.lang ?? (want === 'ar' ? 'ar-MA' : 'fr-FR');
    u.rate = this.rate;
    u.pitch = 1;
    u.onend = () => {
      if (this.stopped) return;
      this.chars += this.chunks[this.index].length;
      this.index += 1;
      this.ev.onProgress?.(this.chars, this.total);
      this.speakCurrent();
    };
    u.onerror = (e) => {
      const kind = (e as SpeechSynthesisErrorEvent).error;
      // "interrupted" and "canceled" are raised by our own pause/stop calls
      if (kind === 'interrupted' || kind === 'canceled') return;
      this.ev.onError?.('error');
    };
    this.utter = u;
    synth.speak(u);
  }

  pause() {
    if (!supported() || this.stopped) return;
    window.speechSynthesis.pause();
    this.ev.onState?.('paused');
  }

  resume() {
    if (!supported() || this.stopped) return;
    window.speechSynthesis.resume();
    this.ev.onState?.('playing');
  }

  /** Full stop: cancels the queue and rewinds to the first sentence. */
  stop() {
    if (!supported()) return;
    this.stopped = true;
    this.chunks = []; this.index = 0; this.chars = 0;
    window.speechSynthesis.cancel();
    this.utter = null;
    this.ev.onState?.('idle');
  }

  get state(): SpeechState {
    if (this.stopped) return 'idle';
    return window.speechSynthesis.paused ? 'paused' : 'playing';
  }
}
