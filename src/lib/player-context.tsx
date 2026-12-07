/** The recorded audiobook player.
 *
 *  A single <audio> element lives in the provider so that playback survives
 *  navigation: leaving a lesson to read the curriculum does not stop the voice.
 *  Everything the UI needs is exposed through `usePlayer()`.
 */
import {
  createContext, useCallback, useContext, useEffect, useMemo, useRef, useState,
} from 'react';
import type { ReactNode } from 'react';
import { useApp } from './app-context';
import { getAudioManifest, chapterAudio, partUrl, lessonEnd, lessonForPart, type AudioManifest, type AudioPart, type ChapterAudio } from './audio';
import { store } from './storage';

export type PlayMode = 'section' | 'book';

export interface QueueItem {
  part: AudioPart;
  /** the section (lesson) that asked for it, when there is one */
  lessonId: string | null;
}

interface PlayerApi {
  manifest: AudioManifest | null;
  ready: boolean;
  /** what is loaded right now */
  chapter: ChapterAudio | null;
  current: QueueItem | null;
  queue: QueueItem[];
  playing: boolean;
  loading: boolean;
  error: string | null;
  time: number;
  duration: number;
  rate: number;
  volume: number;
  mode: PlayMode;
  autoNext: boolean;
  showText: boolean;
  /** the part number currently spoken, 1-based, or null */
  currentPart: number | null;
  /** true when a "section" run reached its end: nothing more will play */
  sectionEnded: boolean;

  playChapter(chapterId: string, opts?: { from?: number; mode?: PlayMode; lessonId?: string | null }): Promise<void>;
  playLesson(chapterId: string, lessonId: string): Promise<void>;
  toggle(): void;
  pause(): void;
  resume(): void;
  stop(): void;
  next(): void;
  prev(): void;
  seek(t: number): void;
  seekPart(n: number): void;
  skip(seconds: number): void;
  setRate(r: number): void;
  setVolume(v: number): void;
  setMode(m: PlayMode): void;
  setAutoNext(v: boolean): void;
  setShowText(v: boolean): void;
  /** the part number that reads a given text block, if known */
  partForBlock(lessonId: string, blockIndex: number): number | null;
}

const Ctx = createContext<PlayerApi | null>(null);

export function usePlayer() {
  const v = useContext(Ctx);
  if (!v) throw new Error('usePlayer outside AudioPlayerProvider');
  return v;
}

/** Optional hook: components that may render outside the provider. */
export function usePlayerOptional() { return useContext(Ctx); }

export function AudioPlayerProvider({ children }: { children: ReactNode }) {
  const { lang } = useApp();
  const [manifest, setManifest] = useState<AudioManifest | null>(null);
  const [ready, setReady] = useState(false);
  const [chapter, setChapter] = useState<ChapterAudio | null>(null);
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [sectionEnded, setSectionEnded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);

  const prefs = useRef(store.getListenPrefs());
  const [rate, setRateState] = useState(prefs.current.rate);
  const [volume, setVolumeState] = useState(prefs.current.volume);
  const [mode, setModeState] = useState<PlayMode>(prefs.current.mode);
  const [autoNext, setAutoNextState] = useState(prefs.current.autoNext);
  const [showText, setShowTextState] = useState(prefs.current.showText);

  const el = useRef<HTMLAudioElement | null>(null);
  const saveTick = useRef(0);

  /* ---------- manifest ---------- */
  useEffect(() => {
    let alive = true;
    getAudioManifest()
      .then(m => { if (alive) { setManifest(m); setReady(true); } })
      .catch(() => { if (alive) { setReady(true); setError('manifest'); } });
    return () => { alive = false; };
  }, []);

  /* ---------- the single audio element ---------- */
  useEffect(() => {
    const a = new Audio();
    a.preload = 'metadata';
    a.setAttribute('playsinline', '');
    a.setAttribute('data-player-engine', 'audiobook');
    a.style.display = 'none';
    // attached to the document: background playback and media keys are more
    // reliable that way, and the element stays inspectable
    document.body.appendChild(a);
    a.volume = volume;
    a.playbackRate = rate;
    el.current = a;

    const onTime = () => {
      setTime(a.currentTime);
      // fin du texte de la section : la piste est coupée net, on ne déborde pas
      // sur la leçon suivante
      // en mode « section », on recale la limite sur la leçon réellement lue par
      // la piste en cours : la narration s'arrête avec le texte, pas après
      if (modeRef.current === 'section' && stopFor.current !== (queueRef.current[indexRef.current]?.part.n ?? null)) {
        const q = queueRef.current[indexRef.current];
        if (q) {
          const lid = q.lessonId ?? lessonForPart(chapterRef.current, q.part.n);
          stopAtRef.current = lid ? lessonEnd(chapterRef.current, lid, q.part.n) : null;
          stopFor.current = q.part.n;
        }
      }
      const stop = stopAtRef.current;
      if (stop != null && a.currentTime >= stop - 0.15) {
        stopAtRef.current = null;
        a.pause();
        setPlaying(false);
        setSectionEnded(true);
        return;
      }
      // remember the place, at most every 3 s
      const now = Date.now();
      if (now - saveTick.current > 3000 && chapterRef.current && indexRef.current >= 0) {
        saveTick.current = now;
        const q = queueRef.current[indexRef.current];
        if (q) store.setListenPos(langRef.current, {
          chapterId: chapterRef.current.chapter, part: q.part.n, time: a.currentTime,
        });
      }
    };
    const onMeta = () => setDuration(a.duration || 0);
    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);
    const onWaiting = () => setLoading(true);
    const onCanPlay = () => setLoading(false);
    const onEnd = () => { advance(1, true); };
    const onErr = () => { setError('playback'); setPlaying(false); setLoading(false); };

    a.addEventListener('timeupdate', onTime);
    a.addEventListener('loadedmetadata', onMeta);
    a.addEventListener('play', onPlay);
    a.addEventListener('pause', onPause);
    a.addEventListener('waiting', onWaiting);
    a.addEventListener('playing', onCanPlay);
    a.addEventListener('canplay', onCanPlay);
    a.addEventListener('ended', onEnd);
    a.addEventListener('error', onErr);
    return () => {
      a.pause();
      a.remove();
      a.removeEventListener('timeupdate', onTime);
      a.removeEventListener('loadedmetadata', onMeta);
      a.removeEventListener('play', onPlay);
      a.removeEventListener('pause', onPause);
      a.removeEventListener('waiting', onWaiting);
      a.removeEventListener('playing', onCanPlay);
      a.removeEventListener('canplay', onCanPlay);
      a.removeEventListener('ended', onEnd);
      a.removeEventListener('error', onErr);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // refs mirroring state, for the event handlers above
  const chapterRef = useRef<ChapterAudio | null>(null);
  const stopAtRef = useRef<number | null>(null);
  const stopFor = useRef<number | null>(null);   // piste pour laquelle la limite est calculée
  const queueRef = useRef<QueueItem[]>([]);
  const indexRef = useRef(0);
  const langRef = useRef(lang);
  const autoNextRef = useRef(autoNext);
  const modeRef = useRef<PlayMode>(mode);
  useEffect(() => { chapterRef.current = chapter; }, [chapter]);
  useEffect(() => { queueRef.current = queue; }, [queue]);
  useEffect(() => { indexRef.current = index; }, [index]);
  useEffect(() => { langRef.current = lang; }, [lang]);
  useEffect(() => { autoNextRef.current = autoNext; }, [autoNext]);
  useEffect(() => { modeRef.current = mode; }, [mode]);

  /* ---------- queue driving ---------- */
  const load = useCallback((q: QueueItem[], i: number, autoplay: boolean, seekTo = 0) => {
    const a = el.current;
    const item = q[i];
    if (!a || !item) return;
    setQueue(q);
    setIndex(i);
    setTime(seekTo);
    setDuration(item.part.dur);
    setError(null);
    setSectionEnded(false);
    setLoading(true);
    // en mode « section », la piste s'arrête à la dernière phrase de la leçon
    const isLast = i === q.length - 1;
    const lid = item.lessonId ?? (isLast ? lessonForPart(chapterRef.current, item.part.n) : null);
    const fixed = lid ? lessonEnd(chapterRef.current, lid, item.part.n) : null;
    stopAtRef.current = (modeRef.current === 'section' && fixed != null) ? fixed : null;
    stopFor.current = item.part.n;
    a.src = partUrl(item.part);
    a.playbackRate = rate;
    a.volume = volume;
    if (seekTo > 0) {
      const onLoaded = () => { a.currentTime = Math.min(seekTo, (a.duration || item.part.dur) - 0.3); a.removeEventListener('loadedmetadata', onLoaded); };
      a.addEventListener('loadedmetadata', onLoaded);
    }
    if (autoplay) {
      const p = a.play();
      if (p && typeof p.catch === 'function') p.catch(() => { setPlaying(false); setLoading(false); });
    }
  }, [rate, volume]);

  /** move by `dir` parts; at the end either continue the chapter or stop.
   *
   *  In "section" mode the queue is exactly the section: when it ends we STOP,
   *  we never slide into the next lesson. Only "book" mode chains on, and only
   *  when the listener asked for it (autoNext). */
  const advance = useCallback((dir: 1 | -1, fromEnd = false) => {
    const q = queueRef.current;
    const i = indexRef.current;
    const target = i + dir;
    if (target >= 0 && target < q.length) {
      load(q, target, true);
      return;
    }
    const sectionOnly = modeRef.current === 'section';
    if (fromEnd && autoNextRef.current && !sectionOnly) {
      // the book goes on: continue with the next part of the chapter
      const ch = chapterRef.current;
      if (ch) {
        const last = q[q.length - 1];
        const nextPart = last ? last.part.n + 1 : 1;
        const next = ch.parts.find(p => p.n === nextPart);
        if (next) { load([{ part: next, lessonId: null }], 0, true); return; }
      }
    }
    const a = el.current;
    a?.pause();
    setPlaying(false);
    if (fromEnd && sectionOnly) setSectionEnded(true);
  }, [load]);

  /* ---------- public API ---------- */
  const playChapter = useCallback(async (
    chapterId: string,
    opts?: { from?: number; mode?: PlayMode; lessonId?: string | null },
  ) => {
    const m = manifest ?? await getAudioManifest();
    const ch = chapterAudio(m, lang, chapterId);
    if (!ch || !ch.parts.length) { setError('noaudio'); return; }
    // the requested mode must be in place before the first track is loaded,
    // otherwise the end-of-track rule uses the previous mode
    const wanted: PlayMode = opts?.mode ?? modeRef.current;
    setModeState(wanted);
    store.setListenPrefs({ mode: wanted });
    modeRef.current = wanted;
    const prefs = store.getListenPrefs();
    const pos = prefs.resume ? store.getListenPos(lang) : null;
    // no explicit starting part: pick up where the listener stopped
    let startAt = opts?.from ?? null;
    if (startAt == null && pos && pos.chapterId === chapterId) startAt = pos.part;
    if (startAt == null) startAt = 1;
    const idx = Math.max(0, ch.parts.findIndex(p => p.n === startAt));
    // "section" started from the chapter button = this track only
    const rest = wanted === 'section' ? ch.parts.slice(idx, idx + 1) : ch.parts.slice(idx);
    const q: QueueItem[] = rest.map(p => ({ part: p, lessonId: opts?.lessonId ?? null }));
    setChapter(ch);
    chapterRef.current = ch;
    // an explicitly requested part always starts at once; a resumed one at its saved second
    const seekTo = (opts?.from == null && pos && pos.chapterId === chapterId && pos.part === startAt)
      ? Math.max(0, pos.time - 1) : 0;
    load(q, 0, true, seekTo);
  }, [manifest, lang, load]);

  const playLesson = useCallback(async (chapterId: string, lessonId: string) => {
    // reading a single lesson is by definition the "section" mode
    setModeState('section');
    store.setListenPrefs({ mode: 'section' });
    modeRef.current = 'section';
    const m = manifest ?? await getAudioManifest();
    const ch = chapterAudio(m, lang, chapterId);
    if (!ch) { setError('noaudio'); return; }
    const nums = ch.lessons[lessonId] ?? [];
    if (!nums.length) {
      // no alignment for this reading: fall back to the whole chapter
      await playChapter(chapterId, { lessonId });
      return;
    }
    const q: QueueItem[] = nums
      .map(n => ch.parts.find(p => p.n === n))
      .filter((p): p is AudioPart => Boolean(p))
      .map(p => ({ part: p, lessonId }));
    setChapter(ch);
    chapterRef.current = ch;
    load(q, 0, true);
  }, [manifest, lang, load, playChapter]);

  const toggle = useCallback(() => {
    const a = el.current;
    if (!a) return;
    if (a.paused) {
      if (!a.src) return;
      const p = a.play();
      if (p && typeof p.catch === 'function') p.catch(() => setPlaying(false));
    } else a.pause();
  }, []);

  const pause = useCallback(() => el.current?.pause(), []);
  const resume = useCallback(() => { el.current?.play().catch(() => setPlaying(false)); }, []);
  const stop = useCallback(() => {
    const a = el.current;
    if (!a) return;
    a.pause();
    a.currentTime = 0;
    a.removeAttribute('src');
    a.load();                       // release the buffer completely
    setPlaying(false);
    setTime(0);
    setQueue([]); setIndex(0); setChapter(null); chapterRef.current = null;
  }, []);

  const next = useCallback(() => advance(1), [advance]);
  const prev = useCallback(() => {
    const a = el.current;
    // "previous" restarts the part when we are more than 3 s in
    if (a && a.currentTime > 3) { a.currentTime = 0; return; }
    advance(-1);
  }, [advance]);

  const seek = useCallback((t: number) => {
    const a = el.current;
    if (!a) return;
    a.currentTime = Math.max(0, Math.min(t, (a.duration || duration) - 0.2));
    setTime(a.currentTime);
  }, [duration]);

  const seekPart = useCallback((n: number) => {
    const i = queueRef.current.findIndex(q => q.part.n === n);
    if (i >= 0) load(queueRef.current, i, !el.current?.paused);
  }, [load]);

  const skip = useCallback((seconds: number) => {
    const a = el.current;
    if (!a) return;
    a.currentTime = Math.max(0, Math.min(a.currentTime + seconds, (a.duration || duration) - 0.2));
  }, [duration]);

  const setRate = useCallback((r: number) => {
    setRateState(r);
    store.setListenPrefs({ rate: r });
    const a = el.current;
    if (a) { a.playbackRate = r; a.preservesPitch = true; (a as HTMLAudioElement & { mozPreservesPitch?: boolean }).mozPreservesPitch = true; }
  }, []);

  const setVolume = useCallback((v: number) => {
    const clamped = Math.max(0, Math.min(1, v));
    setVolumeState(clamped);
    store.setListenPrefs({ volume: clamped });
    if (el.current) el.current.volume = clamped;
  }, []);

  const setMode = useCallback((m: PlayMode) => { setModeState(m); store.setListenPrefs({ mode: m }); }, []);
  const setAutoNext = useCallback((v: boolean) => { setAutoNextState(v); store.setListenPrefs({ autoNext: v }); }, []);
  const setShowText = useCallback((v: boolean) => { setShowTextState(v); store.setListenPrefs({ showText: v }); }, []);

  const partForBlock = useCallback((lessonId: string, blockIndex: number): number | null => {
    const map = chapter?.blocks?.[lessonId];
    if (!map) return null;
    const v = map[String(blockIndex)];
    return typeof v === 'number' ? v : null;
  }, [chapter]);

  /* ---------- media session (lock screen / hardware keys) ---------- */
  useEffect(() => {
    if (!('mediaSession' in navigator)) return;
    const item = queue[index];
    if (!item) return;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: item.part.id,
        artist: chapter?.title ?? '',
        album: lang === 'ar' ? 'MEDIA BUYING MASTERCLASS — النسخة الصوتية' : 'Media Buying Masterclass — édition française',
      });
      navigator.mediaSession.setActionHandler('play', () => resume());
      navigator.mediaSession.setActionHandler('pause', () => pause());
      navigator.mediaSession.setActionHandler('nexttrack', () => next());
      navigator.mediaSession.setActionHandler('previoustrack', () => prev());
      navigator.mediaSession.setActionHandler('seekbackward', () => skip(-15));
      navigator.mediaSession.setActionHandler('seekforward', () => skip(15));
    } catch { /* not supported */ }
  }, [queue, index, chapter, lang, resume, pause, next, prev, skip]);

  /* ---------- keyboard: ← → seek, space toggles when the window has the hand ---------- */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      const tag = t?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || t?.isContentEditable) return;
      if (!queueRef.current.length) return;
      if (e.key === 'ArrowLeft' && e.altKey) { e.preventDefault(); skip(-10); }
      else if (e.key === 'ArrowRight' && e.altKey) { e.preventDefault(); skip(10); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [skip]);

  const api = useMemo<PlayerApi>(() => ({
    manifest, ready, chapter, current: queue[index] ?? null, queue, playing, loading, error,
    time, duration, rate, volume, mode, autoNext, showText,
    currentPart: queue[index]?.part.n ?? null,
    sectionEnded,
    playChapter, playLesson, toggle, pause, resume, stop, next, prev, seek, seekPart, skip,
    setRate, setVolume, setMode, setAutoNext, setShowText, partForBlock,
  }), [manifest, ready, chapter, queue, index, playing, loading, error, time, duration, rate,
    volume, mode, autoNext, showText, sectionEnded, playChapter, playLesson, toggle, pause, resume, stop, next,
    prev, seek, seekPart, skip, setRate, setVolume, setMode, setAutoNext, setShowText, partForBlock]);

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}
