export type Lang = 'ar' | 'fr';

export type Block =
  | { type: 'p' | 'h3' | 'bullet' | 'numbered' | 'option' | 'question' | 'scenario'
      | 'callout' | 'answer-key' | 'figure' | 'table-caption' | 'divider'
      | 'label' | 'sources' | 'exercise-heading' | 'summary-heading' | 'takeaway-heading'
      | 'sources-label'; text: string; page?: number; figureId?: string;
      /** false when the block is not part of the recorded audiobook */
      voice?: boolean }
  | { type: 'table'; text: string; page?: number; header: string[] | null; rows: string[][]; ncols: number; figureId?: string; voice?: boolean };

export interface Figure { id: string; page: number; file: string; jpg: string; w: number; h: number; kb: number }

/** Lesson payload in the index (metadata only). */
export interface LessonMeta {
  id: string; number: number; kind: Lesson['kind']; title: string;
  words: number; minutes: number;
  /** figures printed in this lesson (already in the index: no extra request) */
  figures?: Figure[];
}

/** Lesson payload fetched on demand for the two editions. */
export interface LessonBodies {
  chapterId: string; blocks: Block[]; figures: Figure[]; orphanFigures: Figure[];
}
export type LessonFile = Record<Lang, LessonBodies>;

export interface Lesson {
  id: string; number: number; kind: 'reading' | 'application' | 'assessment' | 'other';
  title: string; blocks: Block[]; words: number; minutes: number; figures: Figure[];
  /** figures extracted from the lesson but never claimed by an inline figure block */
  orphanFigures?: Figure[];
}

export type LevelKey = 'beginner' | 'intermediate' | 'advanced' | 'annex';

export interface Chapter {
  id: string; number: number; partId: string; title: string; startPage: number;
  lessons: LessonMeta[]; words: number; minutes: number;
  figureCount?: number; figures?: string[];
  /** 1-based part number in reading order */
  partNo?: number;
  /** level printed on the chapter's own card in the book */
  level?: LevelKey;
}

export interface Level { key: LevelKey; from: number; to: number; weeks: [number, number] }

export interface Part { id: string; number: number; title: string; startPage: number }

export interface FrontPage { id: string; title: string; blocks: Block[]; words: number; minutes: number }

export interface Edition {
  parts: Part[]; chapters: Chapter[]; front: FrontPage[]; n_pages: number;
  levels?: Level[];
}

export type Content = Record<Lang, Edition>;

export interface GlossaryTerm {
  n: string; en: string; local: string; def: string; example: string; chapter: string;
}

export interface QuizQuestion {
  n: number; stem: string; options: { label: string; text: string }[];
  answer: string | null; verdict?: string;
}
export interface QuizChapter { chapterId: string; title: string; questions: QuizQuestion[] }

/* ---------- guided programme (12 weeks), derived from the book ---------- */
export interface Skill { } // placeholder, unused
export interface LevelGuide {
  key: LevelKey;
  source: string;
  skills: string[];
  gate: string;
}
export interface WeekPlan {
  n: number;
  /** the book's own sentence for this week, verbatim */
  text: string;
  chapters: number[];
  glossary: [number, number] | null;
  projects: number[];
  workshops: number[];
  finalExam: boolean;
  certification: boolean;
}
export interface LearningGuide {
  note: { derived: boolean; fr: string; ar: string };
  bands: { key: LevelKey; weeks: [number, number]; chapters: [number, number] }[];
  levels: Record<Lang, LevelGuide[]>;
  weeks: Record<Lang, WeekPlan[]>;
  structureSource?: Lang;
}

/* ---------- annex 2: final exam ---------- */
export interface ExamOption { label: string; text: string }
export interface ExamQuestion { n: number; stem: string; options: ExamOption[]; answer: string | null }
export interface ExamLang { source: string; title: string; questions: ExamQuestion[] }
export interface ExamFile {
  note: Record<Lang, string>;
  threshold: number; duration: number; total: number;
  langs: Record<Lang, ExamLang>;
}

/* ---------- annex 3: practice bank ---------- */
export interface PracticeQcm { n: number; chapter: number; stem: string; options: ExamOption[]; answer: string }
export interface PracticeAnalysis { n: number; question: string; answer: string }
export interface PracticeCalc { n: number; topic: string; statement: string; answer: string }
export interface PracticeScenario { n: number; title: string; statement: string; fix: string }
export interface PracticeLab { n: number; chapter: string; task: string }
export interface PracticeSection<T> { source: string; expected: number; partial: boolean; complete: number; items: T[] }
export interface PracticeLang {
  qcm: PracticeSection<PracticeQcm>;
  analysis: PracticeSection<PracticeAnalysis>;
  calc: PracticeSection<PracticeCalc>;
  scenarios: PracticeSection<PracticeScenario>;
  labs: PracticeSection<PracticeLab>;
}
export interface PracticeFile {
  note: Record<Lang, string>;
  langs: Record<Lang, PracticeLang>;
}

/* ---------- annex 4: infographics ---------- */
export interface InfographicItem {
  id: string; page: number; file: string; jpg: string; w: number; h: number; kb: number;
  chapters: { id: string; number: number; title: string }[];
  lessons: { id: string; title: string }[];
}

/* ---------- metrics ---------- */
export interface MetricInput { k: string; label: Record<Lang, string> }
export interface MetricDef {
  key: string;
  label: Record<Lang, string>;
  expr: Record<Lang, string>;
  inputs: MetricInput[];
  unit: string;
  decimals: number;
  read: Record<Lang, string>;
  source: string;
}
export interface MetricsFile { note: Record<Lang, string>; metrics: MetricDef[] }

/* ---------- glossary → text ---------- */
export interface TermChapters { number: number; hits: number }
export interface TermIndexEntry {
  chapters: TermChapters[];
  lessons: { lessonId: string; chapterNumber: number; chapterTitle: string; title: string; hits: number }[];
  total: number;
}
export interface TermIndexFile { note: Record<Lang, string>; fr: Record<string, TermIndexEntry>; ar: Record<string, TermIndexEntry> }
