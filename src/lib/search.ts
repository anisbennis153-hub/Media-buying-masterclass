import type { Content, GlossaryTerm, Lang } from './types';

export interface Hit {
  kind: 'lesson' | 'chapter' | 'term';
  id: string; title: string; context: string; to: string;
}

export const norm = (s: string) =>
  s.toLowerCase()
    .replace(/[\u064B-\u0652]/g, '')
    .replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
    .replace(/[’'`´]/g, "'")
    .replace(/\s+/g, ' ')
    .trim();

type Row = [lessonId: string, chapterId: string, title: string, body: string];

/** Searches the prebuilt index: lesson titles + full lesson text + chapters + glossary. */
export function searchAll(
  query: string, content: Content, glossary: GlossaryTerm[], lang: Lang,
  index: Record<Lang, Row[]> | null, limit = 24,
): { lessons: Hit[]; chapters: Hit[]; terms: Hit[] } {
  const q = norm(query);
  const empty = { lessons: [], chapters: [], terms: [] };
  if (q.length < 2) return empty;
  const ed = content[lang];
  const lessons: Hit[] = [];
  const chapters: Hit[] = [];
  const terms: Hit[] = [];

  const titles = new Map<string, string>();
  for (const c of ed.chapters) for (const l of c.lessons) titles.set(l.id, c.title);

  for (const c of ed.chapters) {
    if (norm(c.title).includes(q)) {
      chapters.push({
        kind: 'chapter', id: c.id, title: c.title,
        context: `${c.lessons.length}`, to: `/${lang}/curriculum#${c.id}`,
      });
    }
  }

  for (const [lessonId, chapterId, title, body] of (index?.[lang] ?? [])) {
    const inTitle = norm(title).includes(q);
    const n = norm(body);
    const at = inTitle ? -1 : n.indexOf(q);
    if (!inTitle && at < 0) continue;
    lessons.push({
      kind: 'lesson', id: lessonId, title,
      context: at >= 0
        ? body.slice(Math.max(0, at - 40), at + 90).trim()
        : titles.get(lessonId) ?? chapterId,
      to: `/${lang}/lesson/${lessonId}`,
    });
    if (lessons.length > limit * 3) break;
  }

  for (const g of glossary) {
    if (norm(g.en).includes(q) || norm(g.local).includes(q) || norm(g.def).includes(q)) {
      terms.push({
        kind: 'term', id: g.en, title: g.en || g.local,
        context: g.local || g.def.slice(0, 90), to: `/${lang}/glossary?q=${encodeURIComponent(g.en)}`,
      });
    }
    if (terms.length > limit) break;
  }

  return { lessons: lessons.slice(0, limit), chapters: chapters.slice(0, limit), terms: terms.slice(0, limit) };
}

/** Highlight helper: returns the match as segments, no innerHTML involved. */
export function mark(text: string, query: string): { t: string; hit: boolean }[] {
  const q = query.trim();
  if (q.length < 2) return [{ t: text, hit: false }];
  const idx = text.toLowerCase().indexOf(q.toLowerCase());
  if (idx < 0) return [{ t: text, hit: false }];
  return [
    { t: text.slice(0, idx), hit: false },
    { t: text.slice(idx, idx + q.length), hit: true },
    { t: text.slice(idx + q.length), hit: false },
  ];
}
