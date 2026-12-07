/** Local persistence. Progress is kept separately per language edition, as the
 *  brief requires, and never merged across editions. */
import type { Lang } from './types';

const PREFIX = 'mbm.v1';
const KEY = {
  lang: `${PREFIX}.lang`,
  theme: `${PREFIX}.theme`,
  reading: `${PREFIX}.reading`,
  progress: (l: Lang) => `${PREFIX}.progress.${l}`,
  bookmarks: (l: Lang) => `${PREFIX}.bookmarks.${l}`,
  notes: (l: Lang) => `${PREFIX}.notes.${l}`,
  quiz: (l: Lang) => `${PREFIX}.quiz.${l}`,
  last: (l: Lang) => `${PREFIX}.last.${l}`,
  seen: `${PREFIX}.langChosen`,
  sidebar: `${PREFIX}.sidebar`,
  cards: (l: Lang) => `${PREFIX}.cards.${l}`,
  exam: (l: Lang) => `${PREFIX}.exam.${l}`,
  projects: (l: Lang) => `${PREFIX}.projects.${l}`,
  audio: `${PREFIX}.audio`,
  listen: `${PREFIX}.listen`,
  listenPos: (l: Lang) => `${PREFIX}.listenPos.${l}`,
} as const;

/** Leitner boxes: a card moves forward when known, back to 1 when missed. */
export type CardState = { box: number; due: number; seen: number; lapses: number };
export type CardMap = Record<string, CardState>;
export type ExamResult = { best: number; total: number; at: number; tries: number; passed: boolean };
const DAY = 86_400_000;
const BOX_DAYS = [0, 1, 2, 4, 8, 16];

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch { return fallback; }
}
function write(key: string, value: unknown) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* quota / private mode */ }
}

export const store = {
  getLang(): Lang | null { return read<Lang | null>(KEY.lang, null); },
  setLang(l: Lang) { write(KEY.lang, l); write(KEY.seen, true); },
  hasChosenLang(): boolean { return read<boolean>(KEY.seen, false); },

  getTheme(): 'light' | 'dark' { return read<'light' | 'dark'>(KEY.theme, 'light'); },
  setTheme(t: 'light' | 'dark') { write(KEY.theme, t); },
  getReading(): 'sm' | 'md' | 'lg' | 'xl' { return read(KEY.reading, 'md'); },
  setReading(r: 'sm' | 'md' | 'lg' | 'xl') { write(KEY.reading, r); },

  getProgress(l: Lang): Record<string, number> { return read(KEY.progress(l), {}); },
  setProgress(l: Lang, v: Record<string, number>) { write(KEY.progress(l), v); },
  getBookmarks(l: Lang): string[] { return read(KEY.bookmarks(l), []); },
  setBookmarks(l: Lang, v: string[]) { write(KEY.bookmarks(l), v); },
  getNotes(l: Lang): Record<string, string> { return read(KEY.notes(l), {}); },
  setNotes(l: Lang, v: Record<string, string>) { write(KEY.notes(l), v); },
  getQuizResults(l: Lang): Record<string, { score: number; total: number; at: number }> {
    return read(KEY.quiz(l), {});
  },
  setQuizResults(l: Lang, v: Record<string, { score: number; total: number; at: number }>) {
    write(KEY.quiz(l), v);
  },
  /** manual week tick, on top of the derived progress */
  getWeeksDone(l: Lang): number[] { return read<number[]>(`${PREFIX}.weeks.${l}`, []); },
  setWeekDone(l: Lang, n: number, on: boolean) {
    const cur = new Set(this.getWeeksDone(l));
    on ? cur.add(n) : cur.delete(n);
    write(`${PREFIX}.weeks.${l}`, [...cur].sort((a, b) => a - b));
  },

  /* ---------- spaced repetition (Leitner) ---------- */
  getCards(l: Lang): CardMap { return read<CardMap>(KEY.cards(l), {}); },
  setCards(l: Lang, v: CardMap) { write(KEY.cards(l), v); },
  reviewCard(l: Lang, termId: string, known: boolean): CardMap {
    const map = this.getCards(l);
    const prev = map[termId] ?? { box: 0, due: 0, seen: 0, lapses: 0 };
    const box = known ? Math.min(prev.box + 1, BOX_DAYS.length - 1) : 1;
    map[termId] = {
      box,
      due: Date.now() + BOX_DAYS[box] * DAY,
      seen: prev.seen + 1,
      lapses: prev.lapses + (known ? 0 : 1),
    };
    this.setCards(l, map);
    return map;
  },
  resetCards(l: Lang) { write(KEY.cards(l), {}); },

  /* ---------- final exam ---------- */
  getExam(l: Lang): Record<string, ExamResult> { return read(KEY.exam(l), {}); },
  setExamResult(l: Lang, id: string, r: ExamResult) {
    const all = this.getExam(l);
    const prev = all[id];
    all[id] = prev && prev.best >= r.best
      ? { ...prev, tries: prev.tries + 1, at: r.at }
      : { ...r, tries: (prev?.tries ?? 0) + 1 };
    write(KEY.exam(l), all);
  },

  /* ---------- projects checklists ---------- */
  getProjectSteps(l: Lang): Record<string, string[]> { return read(KEY.projects(l), {}); },
  toggleProjectStep(l: Lang, project: string, stepId: string, on: boolean) {
    const all = this.getProjectSteps(l);
    const set = new Set(all[project] ?? []);
    on ? set.add(stepId) : set.delete(stepId);
    all[project] = [...set];
    write(KEY.projects(l), all);
  },
  resetProject(l: Lang, project: string) {
    const all = this.getProjectSteps(l);
    all[project] = [];
    write(KEY.projects(l), all);
  },

  /* ---------- audio preferences ---------- */
  getAudioPrefs(): { rate: number; voice: string | null; autoplay: boolean } {
    return read(KEY.audio, { rate: 1, voice: null, autoplay: false });
  },
  setAudioPrefs(p: { rate: number; voice: string | null; autoplay: boolean }) { write(KEY.audio, p); },

  /** Listening preferences for the recorded audiobook. */
  getListenPrefs(): {
    rate: number; volume: number; mode: 'section' | 'book';
    autoNext: boolean; showText: boolean; resume: boolean;
  } {
    return read(KEY.listen, {
      rate: 1, volume: 1, mode: 'section', autoNext: true, showText: true, resume: true,
    });
  },
  setListenPrefs(p: Partial<{
    rate: number; volume: number; mode: 'section' | 'book';
    autoNext: boolean; showText: boolean; resume: boolean;
  }>) {
    write(KEY.listen, { ...this.getListenPrefs(), ...p });
  },

  /** Last listening position, per language: where to resume from. */
  getListenPos(l: Lang): { chapterId: string; part: number; time: number; updatedAt: number } | null {
    return read(KEY.listenPos(l), null);
  },
  setListenPos(l: Lang, v: { chapterId: string; part: number; time: number }) {
    write(KEY.listenPos(l), { ...v, updatedAt: Date.now() });
  },

  /* ---------- backup ---------- */
  exportAll(): string {
    const data: Record<string, unknown> = { format: 'mbm-backup', version: 1, exportedAt: new Date().toISOString() };
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k?.startsWith(PREFIX)) {
        try { data[k] = JSON.parse(localStorage.getItem(k) ?? 'null'); } catch { data[k] = localStorage.getItem(k); }
      }
    }
    return JSON.stringify(data, null, 2);
  },
  importAll(json: string): number {
    const data = JSON.parse(json) as Record<string, unknown>;
    if (data.format !== 'mbm-backup') throw new Error('format');
    let n = 0;
    for (const [k, v] of Object.entries(data)) {
      if (!k.startsWith(PREFIX)) continue;
      write(k, v); n++;
    }
    return n;
  },
  clearLang(l: Lang) {
    for (const k of [KEY.progress(l), KEY.bookmarks(l), KEY.notes(l), KEY.quiz(l), KEY.last(l),
      KEY.cards(l), KEY.exam(l), KEY.projects(l), `${PREFIX}.weeks.${l}`]) {
      try { localStorage.removeItem(k); } catch { /* ignore */ }
    }
  },

  getSidebarCollapsed(): boolean { return read<boolean>(KEY.sidebar, false); },
  setSidebarCollapsed(v: boolean) { write(KEY.sidebar, v); },

  getLast(l: Lang): { lessonId: string; chapterId: string } | null {
    return read(KEY.last(l), null);
  },
  setLast(l: Lang, v: { lessonId: string; chapterId: string }) { write(KEY.last(l), v); },

  reset(l?: Lang) {
    const keys = Object.keys(localStorage).filter(k => k.startsWith(PREFIX));
    keys.forEach(k => { if (!l || k.includes(`.${l}`)) localStorage.removeItem(k); });
  },
};
