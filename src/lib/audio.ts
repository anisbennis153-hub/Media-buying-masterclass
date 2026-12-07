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

/** A sentence of the book, with the exact moment it is spoken. */
export interface SentenceSync {
  /** start offset, in characters, inside the block text */
  s: number;
  /** end offset, in characters */
  e: number;
  /** part (track) number */
  p: number;
  /** beginning of the sentence inside that track, in seconds */
  t0: number;
  /** end of the sentence inside that track, in seconds */
  t1: number;
  /** how confident the alignment is, 0 to 1 */
  score?: number;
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
  /** lessonId -> { blockIndex: sentences } — the fine alignment */
  sync?: Record<string, Record<string, SentenceSync[]>>;
  /** lessonId -> where the reading of that lesson actually stops */
  ends?: Record<string, { part: number; t: number }>;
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

/** The sentence being spoken at `time` inside part `n`, if any. */
export function sentenceAt(
  sync: Record<string, SentenceSync[]> | undefined, part: number, time: number,
): { block: string; sentence: SentenceSync } | null {
  if (!sync) return null;
  const keys = Object.keys(sync).sort((a, b) => Number(a) - Number(b));
  for (const block of keys) {
    for (const s of sync[block]) {
      if (s.p === part && time >= s.t0 && time < s.t1) return { block, sentence: s };
    }
  }
  return null;
}

/** La dernière phrase prononcée dans une piste, pour une leçon donnée.
 *
 *  Sert à arrêter la lecture exactement à la fin du texte : sans cela, la piste
 *  continue sur la leçon suivante alors que la page n'a plus rien à surligner.
 */
/** La leçon que lit une piste donnée (la première du livre, en cas de partage). */
export function lessonForPart(ch: ChapterAudio | null, part: number): string | null {
  if (!ch) return null;
  for (const [lid, parts] of Object.entries(ch.lessons ?? {})) {
    if (parts.includes(part)) return lid;
  }
  return null;
}

export function lessonEnd(
  ch: ChapterAudio | null, lessonId: string | null, part: number,
): number | null {
  if (!ch || !lessonId) return null;
  const fixed = ch.ends?.[lessonId];
  if (fixed && fixed.part === part) return fixed.t;
  const rows = Object.values(ch.sync?.[lessonId] ?? {}).flat().filter(r => r.p === part);
  if (!rows.length) return null;
  return Math.max(...rows.map(r => r.t1));
}

export function spokenMinutes(parts: AudioPart[]): number {
  const total = parts.reduce((n, p) => n + p.dur, 0);
  return Math.max(1, Math.round(total / 60));
}
