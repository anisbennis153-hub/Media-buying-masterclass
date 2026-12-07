/** Audio manifest for the recorded audiobook.
 *
 *  `content/audio.json` maps every chapter to its recorded parts and — this is
 *  the important part — to the *alignment* between the book's own text blocks
 *  and the recorded part that reads them. That alignment is what lets the
 *  listening window highlight the passage being spoken.
 */
import type { Lang } from './types';

export interface AudioPart {
  /** 1-based position inside the chapter */
  n: number;
  /** MBM-AR-CH10-P001 */
  id: string;
  /** path relative to the site root: audio/ar/CH10/MBM-AR-CH10-P001.mp3 */
  file: string;
  dur: number;
  /** the exact words that were recorded (the transcript) */
  text: string;
}

export interface ChapterAudio {
  chapter: string;           // MBM-C10
  num: string;               // CH10
  title: string;
  parts: AudioPart[];
  /** lessonId -> part numbers that read it */
  lessons: Record<string, number[]>;
  /** lessonId -> { blockIndex: partNumber } */
  blocks: Record<string, Record<string, number>>;
}

export type AudioManifest = Record<Lang, Record<string, ChapterAudio>>;

const cache: Record<string, AudioManifest> = {};

export async function getAudioManifest(): Promise<AudioManifest> {
  const url = `${import.meta.env.BASE_URL}content/audio.json`;
  if (cache[url]) return cache[url];
  const res = await fetch(url);
  if (!res.ok) throw new Error(`audio manifest ${res.status}`);
  const json = (await res.json()) as AudioManifest;
  cache[url] = json;
  return json;
}

export function chapterAudio(m: AudioManifest | null, lang: Lang, chapterId: string): ChapterAudio | null {
  if (!m) return null;
  return m[lang]?.[chapterId] ?? null;
}

/** URL of a part, honouring the deploy sub-folder. */
export function partUrl(p: AudioPart): string {
  return `${import.meta.env.BASE_URL}${p.file.replace(/^\//, '')}`;
}

export function clockTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function spokenMinutes(parts: AudioPart[]): number {
  const total = parts.reduce((n, p) => n + p.dur, 0);
  return Math.max(1, Math.round(total / 60));
}
