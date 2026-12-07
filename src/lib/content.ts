import { useCallback, useEffect, useState } from 'react';
import type { Content, GlossaryTerm, QuizChapter, Lang, LessonBodies, LessonFile, LearningGuide,
  ExamFile, PracticeFile, MetricsFile, TermIndexFile, InfographicItem, Figure } from './types';

type Status = 'loading' | 'ready' | 'error';
const cache: Record<string, unknown> = {};

/** Base URL for content + figures. Works at the domain root and inside a
 *  sub-folder (Vite's BASE_URL already ends with a slash). */
export const assetUrl = (path: string) => `${import.meta.env.BASE_URL}${path.replace(/^\//, '')}`;

async function get<T>(url: string): Promise<T> {
  if (cache[url]) return cache[url] as T;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  const json = (await res.json()) as T;
  cache[url] = json;
  return json;
}

/** The content index, synchronously, from the cache (null on first paint). */
export function useAppContent(): Content | null {
  const { content } = useContent();
  return content;
}

/** Light index: parts, chapters, lesson metadata, front matter. ~165 KB. */
export function useContent() {
  const [data, setData] = useState<Content | null>((cache['index'] as Content) ?? null);
  const [status, setStatus] = useState<Status>(data ? 'ready' : 'loading');
  useEffect(() => {
    if (data) return;
    let alive = true;
    get<Content>(assetUrl('content/index.json'))
      .then(c => { cache['index'] = c; if (alive) { setData(c); setStatus('ready'); } })
      .catch(() => alive && setStatus('error'));
    return () => { alive = false; };
  }, [data]);
  return { content: data, status };
}

/** Bodies for one lesson, both editions in a single request. */
export function useLessonBody(lessonId: string) {
  const url = assetUrl(`content/lessons/${lessonId}.json`);
  const [data, setData] = useState<LessonFile | null>((cache[url] as LessonFile) ?? null);
  const [status, setStatus] = useState<Status>(data ? 'ready' : 'loading');
  useEffect(() => {
    if (!lessonId) return;
    if (cache[url]) { setData(cache[url] as LessonFile); setStatus('ready'); return; }
    let alive = true;
    setStatus('loading');
    get<LessonFile>(url)
      .then(f => { if (alive) { setData(f); setStatus('ready'); } })
      .catch(() => alive && setStatus('error'));
    return () => { alive = false; };
  }, [url, lessonId]);
  return { body: data, status };
}

export function useGlossary() {
  const [data, setData] = useState<Record<Lang, GlossaryTerm[]> | null>(null);
  const [status, setStatus] = useState<Status>('loading');
  useEffect(() => {
    let alive = true;
    get<Record<Lang, GlossaryTerm[]>>(assetUrl('content/glossary.json'))
      .then(g => { if (alive) { setData(g); setStatus('ready'); } })
      .catch(() => alive && setStatus('error'));
    return () => { alive = false; };
  }, []);
  return { glossary: data, status };
}

export function useQuizzes() {
  const [data, setData] = useState<Record<Lang, QuizChapter[]> | null>(null);
  const [status, setStatus] = useState<Status>('loading');
  useEffect(() => {
    let alive = true;
    get<Record<Lang, QuizChapter[]>>(assetUrl('content/quizzes.json'))
      .then(q => { if (alive) { setData(q); setStatus('ready'); } })
      .catch(() => alive && setStatus('error'));
    return () => { alive = false; };
  }, []);
  return { quizzes: data, status };
}

/** The 12-week guided programme, derived from the book's front matter. */
export function useLearning() {
  const [data, setData] = useState<LearningGuide | null>(
    (cache['learning'] as LearningGuide) ?? null);
  const [status, setStatus] = useState<Status>(data ? 'ready' : 'loading');
  useEffect(() => {
    if (data) return;
    let alive = true;
    get<LearningGuide>(assetUrl('content/learning.json'))
      .then(g => { cache['learning'] = g; if (alive) { setData(g); setStatus('ready'); } })
      .catch(() => alive && setStatus('error'));
    return () => { alive = false; };
  }, [data]);
  return { learning: data, status };
}

/** Fetched the first time the search overlay opens. */
export function useSearchIndex() {
  const [load, setLoad] = useState(false);
  const [data, setData] = useState<Record<Lang, [string, string, string, string][]> | null>(
    (cache['search'] as Record<Lang, [string, string, string, string][]>) ?? null);
  const [status, setStatus] = useState<Status>(data ? 'ready' : 'idle' as Status);

  const ensure = useCallback(() => { setLoad(true); }, []);

  useEffect(() => {
    if (!load || data) return;
    let alive = true;
    setStatus('loading');
    get<Record<Lang, [string, string, string, string][]>>(assetUrl('content/search.json'))
      .then(s => { cache['search'] = s; if (alive) { setData(s); setStatus('ready'); } })
      .catch(() => alive && setStatus('error'));
    return () => { alive = false; };
  }, [load, data]);

  return { index: data, status, ensure };
}

/* ---------- derived helpers (index only) ---------- */
export const chapterOfLesson = (content: Content, lang: Lang, lessonId: string) =>
  content[lang].chapters.find(c => c.lessons.some(l => l.id === lessonId));

export const lessonById = (content: Content, lang: Lang, lessonId: string) => {
  for (const c of content[lang].chapters) {
    const l = c.lessons.find(x => x.id === lessonId);
    if (l) return { chapter: c, lesson: l };
  }
  return null;
};

export function flatLessons(content: Content, lang: Lang) {
  return content[lang].chapters.flatMap(c =>
    c.lessons.map(l => ({ chapter: c, lesson: l })));
}

export function neighbours(content: Content, lang: Lang, lessonId: string) {
  const all = flatLessons(content, lang);
  const i = all.findIndex(x => x.lesson.id === lessonId);
  return {
    prev: i > 0 ? all[i - 1] : null,
    next: i >= 0 && i < all.length - 1 ? all[i + 1] : null,
    index: i, total: all.length,
  };
}

/** The same lesson exists in both editions under the same id. */
export function lessonInOtherLang(content: Content, lang: Lang, lessonId: string) {
  const other: Lang = lang === 'ar' ? 'fr' : 'ar';
  return lessonById(content, other, lessonId) ? other : null;
}

export function chapterMinutes(chapter: { lessons: { minutes: number }[] }) {
  return chapter.lessons.reduce((s, l) => s + l.minutes, 0);
}

export const bodyFor = (file: LessonFile | null, lang: Lang): LessonBodies | null =>
  file ? file[lang] : null;


/* ---------------- annexes & derived indexes ---------------- */
function useJson<T>(key: string, file: string) {
  const [data, setData] = useState<T | null>((cache[key] as T) ?? null);
  const [status, setStatus] = useState<Status>(data ? 'ready' : 'loading');
  useEffect(() => {
    if (data) return;
    let alive = true;
    get<T>(assetUrl(file))
      .then(j => { cache[key] = j; if (alive) { setData(j); setStatus('ready'); } })
      .catch(() => alive && setStatus('error'));
    return () => { alive = false; };
  }, [data, key, file]);
  return { data, status };
}

export const useExam = () => useJson<ExamFile>('exam', 'content/exam.json');
export const usePractice = () => useJson<PracticeFile>('practice', 'content/practice.json');
export const useMetrics = () => useJson<MetricsFile>('metrics', 'content/metrics.json');
export const useTermIndex = () => useJson<TermIndexFile>('termindex', 'content/termindex.json');

/**
 * The 22 editorial infographics of one edition, with the chapters and lessons
 * that print them (mapping built at build time by scripts/build-extras.mjs).
 */
export function useFigures() {
  const { data, status } = useJson<{ note: Record<Lang, string>; langs: Record<Lang, InfographicItem[]> }>(
    'gallery', 'content/gallery.json');
  return { figures: data?.langs ?? null, status };
}
