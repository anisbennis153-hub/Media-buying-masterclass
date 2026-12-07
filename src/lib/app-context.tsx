import { createContext, useContext, useEffect, useMemo, useState, useCallback, type ReactNode } from 'react';
import type { Lang } from './types';
import { store } from './storage';
import { t, type Dict } from './i18n';
import { useContent } from './content';
import type { Content } from './types';

interface AppState {
  lang: Lang;
  setLang: (l: Lang) => void;
  hasChosenLang: boolean;
  chooseLang: (l: Lang) => void;
  dir: 'rtl' | 'ltr';
  d: Dict;
  theme: 'light' | 'dark';
  setTheme: (t: 'light' | 'dark') => void;
  reading: 'sm' | 'md' | 'lg' | 'xl';
  setReading: (r: 'sm' | 'md' | 'lg' | 'xl') => void;
  focus: boolean;
  setFocus: (f: boolean) => void;
  content: Content | null;
  contentStatus: 'loading' | 'ready' | 'error';
}

const Ctx = createContext<AppState | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => store.getLang() ?? 'ar');
  const [hasChosenLang, setHasChosen] = useState<boolean>(() => store.hasChosenLang());
  const [theme, setThemeState] = useState<'light' | 'dark'>(() => store.getTheme());
  const [reading, setReadingState] = useState<'sm' | 'md' | 'lg' | 'xl'>(() => store.getReading());
  const [focus, setFocus] = useState(false);
  const { content, status } = useContent();

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    store.setLang(l);
    setHasChosen(true);
  }, []);

  const chooseLang = useCallback((l: Lang) => { setLang(l); }, [setLang]);

  const setTheme = useCallback((v: 'light' | 'dark') => { setThemeState(v); store.setTheme(v); }, []);
  const setReading = useCallback((v: 'sm' | 'md' | 'lg' | 'xl') => { setReadingState(v); store.setReading(v); }, []);

  const dir = lang === 'ar' ? 'rtl' : 'ltr';
  const d = useMemo(() => t(lang), [lang]);

  useEffect(() => {
    const html = document.documentElement;
    html.setAttribute('lang', lang);
    html.setAttribute('dir', dir);
    document.title = lang === 'ar'
      ? 'MEDIA BUYING MASTERCLASS — أكاديمية شراء الإعلانات الرقمية'
      : 'MEDIA BUYING MASTERCLASS — Académie de l’achat média digital';
  }, [lang, dir]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    document.querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', theme === 'dark' ? '#0E0E10' : '#FAF7EE');
  }, [theme]);

  useEffect(() => {
    document.documentElement.setAttribute('data-reading', reading);
  }, [reading]);

  const value: AppState = {
    lang, setLang, hasChosenLang, chooseLang, dir, d, theme, setTheme,
    reading, setReading, focus, setFocus,
    content, contentStatus: status,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useApp must be used inside AppProvider');
  return v;
}

/** Progress state for the active language edition. */
export function useProgress() {
  const { lang, content } = useApp();
  const [progress, setProgress] = useState<Record<string, number>>(() => store.getProgress(lang));
  const [bookmarks, setBookmarks] = useState<string[]>(() => store.getBookmarks(lang));
  const [notes, setNotes] = useState<Record<string, string>>(() => store.getNotes(lang));

  useEffect(() => {
    setProgress(store.getProgress(lang));
    setBookmarks(store.getBookmarks(lang));
    setNotes(store.getNotes(lang));
  }, [lang]);

  const toggleDone = useCallback((lessonId: string) => {
    setProgress(prev => {
      const next = { ...prev };
      if (next[lessonId]) delete next[lessonId]; else next[lessonId] = Date.now();
      store.setProgress(lang, next);
      return next;
    });
  }, [lang]);

  const toggleBookmark = useCallback((lessonId: string) => {
    setBookmarks(prev => {
      const next = prev.includes(lessonId) ? prev.filter(x => x !== lessonId) : [...prev, lessonId];
      store.setBookmarks(lang, next);
      return next;
    });
  }, [lang]);

  const saveNote = useCallback((lessonId: string, text: string) => {
    setNotes(prev => {
      const next = { ...prev };
      if (text.trim()) next[lessonId] = text; else delete next[lessonId];
      store.setNotes(lang, next);
      return next;
    });
  }, [lang]);

  const total = content
    ? content[lang].chapters.reduce((s, c) => s + c.lessons.length, 0)
    : 0;
  const doneCount = Object.keys(progress).length;

  return {
    progress, bookmarks, notes, toggleDone, toggleBookmark, saveNote,
    total, doneCount, pct: total ? Math.round((doneCount / total) * 100) : 0,
  };
}
